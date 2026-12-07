import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compositionScope,validateContract,auditRestraint,reduceSurface} from '../src/core.mjs';
import {scopedRequest,trialRequest,trialSeeds,trialModes,decodePlan,products,subtractPlan} from '../src/experiment.mjs';
import {productHTML,experimentRuns} from '../src/product-views.mjs';

const read=path=>JSON.parse(readFileSync(path,'utf8'));
const records=read('demo/experiment.json');
const plan={required:['time','action'],regions:[
 {id:'intro',serves:['time'],kind:'optional'},
 {id:'clock',serves:['time'],kind:'essential'},
 {id:'start',serves:['action'],kind:'optional'},
 {id:'recovery',serves:['action'],kind:'protected'},
 {id:'teaser',serves:['news'],kind:'optional'}
]};

test('protect recovery and labels, reject extra or missing regions in opted-in states',()=>{
 const contract=read('examples/appliance.screen.json');
 contract.surface.regionsByState={ready:plan};
 validateContract(contract);
 const audit=(regions,state='ready')=>auditRestraint({regions,state},contract).map(f=>f.code);
 assert.deepEqual(audit(['clock','recovery']),[]);
 assert.deepEqual(audit(['intro','clock','clock','extra']),['extra-region','extra-region','extra-region','missing-region']);
 assert.deepEqual(audit(undefined),['missing-region-evidence']);
 assert.deepEqual(audit(undefined,'paused'),[]);
 contract.surface.regionsByState.ready={...plan,required:['missing']};
 assert.throws(()=>validateContract(contract),/Uncovered/);
 assert.throws(()=>reduceSurface([...plan.regions,plan.regions[0]],plan.required));
 assert.deepEqual(reduceSurface(plan.regions.slice(0,3),plan.required).keep,['clock','start']);
 assert.deepEqual(reduceSurface(plan.regions,plan.required).removed.map(r=>r.id),['intro','start','teaser']);
});

test('every model, seed, product and condition has one complete raw reply',()=>{
 assert.equal(records.models.length,3);
 assert.equal(new Set(records.models.map(m=>m.id)).size,3);
 assert.equal(records.runs.length,81);
 for(const model of records.models){
  assert.match(model.revision,/^[a-f0-9]{40}$/);
  for(const product of Object.keys(products))for(const seed of trialSeeds)for(const mode of trialModes){
   const matched=records.runs.filter(r=>r.product===product&&r.model===model.id&&r.seed===seed&&r.mode===mode);
   assert.equal(matched.length,1);
   assert.equal(matched[0].finish,'stop');
   decodePlan(mode,matched[0].raw);
  }
 }
});
test('the free prompt changes guidance only, subtraction preserves composition and is idempotent',()=>{
 const counts={standard:0,free:0};
 for(const product of Object.keys(products)){
  assert.deepEqual(trialRequest(product,'standard').fields,trialRequest(product,'free').fields);
  assert.equal(experimentRuns(product,records,11,'free','data:image/webp;base64,YQ==').runs.length,3);
 }
 for(const {mode,raw} of records.runs){
  if(mode==='controlled')continue;
  const {plan,edits}=subtractPlan(raw);
  if(edits.length)counts[mode]++;
  for(const key of ['order','position','share','align','gap','size'])assert.equal(plan[key],JSON.parse(raw)[key]);
  assert.deepEqual(subtractPlan(JSON.stringify(plan)).edits,[]);
  assert.deepEqual([plan.heading,plan.instructions,plan.subtitle,plan.emphasis],['omit','omit','omit','action']);
  assert.notEqual(plan.border,'card');
 }
 assert.deepEqual(counts,{standard:19,free:13});
});
test('untrusted strings cannot escape the composition vocabulary',()=>{
 const raw=records.runs[0].raw;
 assert.throws(()=>decodePlan('controlled','{"layout":"constructor"}'));
 assert.throws(()=>productHTML('timer','free',raw.replace('left','<script>')));
 assert.throws(()=>productHTML('shop','free',raw,'https://example.org/x'));
 assert.match(productHTML('timer','original',raw),/Choose a duration/);
 assert.doesNotMatch(productHTML('timer','free',raw),/Choose a duration/);
});

test('an optional summary can make a smaller earlier region redundant',()=>{
 const result=reduceSurface([
  {kind:'optional',id:'subtitle',serves:['date']},
  {kind:'optional',id:'choice',serves:['date','cost']}
 ],['date','cost']);
 assert.deepEqual(result.keep,['choice']);
});

test('the provider cannot send back withheld fields or invent a layout decision',()=>{
 const original={size:['small','large'],intro:['show','omit']};
 const scope=compositionScope(original,{intro:['omit']});
 assert.deepEqual(scope.fields,{size:['small','large']});
 original.size.push('huge');
 assert.deepEqual(scope.bind('{"size":"large"}'),{size:'large',intro:'omit'});
 for(const raw of ['{}','null','{"size":"huge"}','{"size":"small","intro":"omit"}','{"size":"small","intro":"show"}']){
  assert.throws(()=>scope.bind(raw));
 }
 assert.throws(()=>compositionScope(original,{madeup:['a']}));
 assert.throws(()=>compositionScope(original,{size:[]}));
 assert.throws(()=>compositionScope(original,{size:['injected']}));
});

test('all 27 independent scoped outputs bind to essentials without post-generation edits',()=>{
 assert.equal(records.scoped.length,27);
 for(const product of Object.keys(products)){
  for(const mode of [...trialModes,'scoped']){
   const {user,system}=mode==='scoped'?scopedRequest(product):trialRequest(product,mode);
   assert.deepEqual(records.prompts.find(p=>p.product===product&&p.mode===mode),{product,mode,user,system});
  }
  for(const seed of trialSeeds)for(const model of records.models){
   const matches=records.scoped.filter(r=>r.product===product&&r.model===model.id&&r.seed===seed);
   assert.equal(matches.length,1);
   const [r]=matches;
   assert.equal(r.mode,'scoped');
   assert.equal(r.finish,'stop');
   const layout=decodePlan(r.mode,r.raw);
   assert.equal(Object.keys(JSON.parse(r.raw)).length,7);
   assert.deepEqual(subtractPlan(JSON.stringify(layout)).edits,[]);
  }
 }
});
