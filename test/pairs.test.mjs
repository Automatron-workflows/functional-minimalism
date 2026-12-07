import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {remainingDirections,reductionRule,visualJudgment} from '../src/core.mjs';
import {pairedIds,matchedRequest,matchedPlan,explorationJob,visualFamilies} from '../src/directions.mjs';
import {trialSeeds} from '../src/experiment.mjs';
import {pairedRuns,renderPair} from '../src/pairs.mjs';

const read=name=>readFileSync('demo/'+name,'utf8');
const records=JSON.parse(read('pairs.json'));
const context={asset:'data:image/webp;base64,YQ==',fixture:JSON.parse(read('fixtures/invoice.json')),
 reference:read('fixtures/atelier.html'),prompt:JSON.parse(read('presets.json')).presets[0].prompt};

test('63 independent comparisons use the same vocabulary, renderer, product and sampling seed',()=>{
 assert.equal(records.runs.length,126);
 assert.equal(records.prompts.length,42);
 assert.equal(new Set(records.models.map(m=>m.id)).size,3);
 let ties=0;
 for(const product of pairedIds)for(const seed of trialSeeds){
  const {runs}=pairedRuns(product,records,seed,'prompt',context);
  for(const mode of ['before','after']){
   const request=matchedRequest(product,seed,mode,context.prompt);
   assert.deepEqual(records.prompts.find(p=>p.product===product&&p.mode===mode&&p.seed===seed),{product,seed,mode,...request});
   for(const run of runs){
    const sample=records.runs.find(r=>r.model===run.model.id&&r.product===product&&r.mode===mode&&r.seed===seed);
    const side=run.conditions[mode];
    assert.equal(side.raw,sample.raw);
    assert.equal(side.html,renderPair(product,sample.raw,context));
    assert.equal(side.user,request.user);
    assert.equal(side.system,request.system);
   }
  }
  for(const {conditions:{before,after},same} of runs){
   assert.equal(before.system,after.system);
   assert.ok(after.user.startsWith(before.user+'\n'+reductionRule));
   assert.ok(!before.user.includes(visualJudgment)&&after.user.endsWith(visualJudgment));
   assert.equal(same,before.html===after.html);
   if(same)ties++;
  }
 }
 assert.equal(ties,44);
});

test('27 exploration replies stay in their own product and model history',()=>{
 assert.equal(records.explore.length,27);
 let ties=0;
 for(const product of Object.keys(visualFamilies))for(const model of records.models){
  const history=[];
  for(const seed of trialSeeds){
   const job=explorationJob(product,seed);
   const layout=remainingDirections(job.fields.layout,history);
   const run=pairedRuns(product,records,seed,'explore',context).runs.find(r=>r.model.id===model.id);
   const {after}=run.conditions;
   assert.equal(after.system,job.system);
   assert.equal(after.user,job.user+'\n'+JSON.stringify({...job.fields,layout}));
   const plan=matchedPlan(product,after.raw);
   assert.ok(layout.includes(plan.layout));
   history.push(plan.layout);
   if(run.same)ties++;
  }
 }
 assert.equal(ties,2);
});

test('unknown elements, stale histories and missing samples fail closed',()=>{
 assert.deepEqual(remainingDirections(['left'],['left']),[]);
 assert.throws(()=>remainingDirections(['left'],['other']));
 assert.throws(()=>remainingDirections(['left'],['left','left']));
 const row=records.explore[0];
 assert.throws(()=>renderPair(row.product,JSON.stringify({...JSON.parse(row.raw),badge:'Best'}),context));
 assert.throws(()=>pairedRuns(row.product,{...records,explore:[]},row.seed,'explore',context));
});
