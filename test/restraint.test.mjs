import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {auditSnapshot,composeBrief,reviewSignals,verifyDesign,validateContract,starterRestraint,reductionRule,buildLayoutMessages} from '../src/core.mjs';
import {buildHarnessMessages} from '../src/lab.mjs';
import {buildCompositionMessages} from '../src/atelier.mjs';
import {trialRequest} from '../src/experiment.mjs';

const json=file=>JSON.parse(readFileSync(new URL('../'+file,import.meta.url)));
const pack=json('packs/studio/pack.json');
const contract={...json('examples/project.screen.json'),states:['ready'],restraint:{actions:{ready:['new-task','toggle:*']}}};
const snapshot=()=>({
 schema:'design-harness.snapshot/1',screen:'project',state:'ready',width:390,scrollWidth:390,
 controls:['new-task','toggle:1'].map(id=>({id,name:id,width:44,height:44})),
 components:[],essential:['project','tasks'],primaryActions:1,words:{content:6},
 signals:{object:true,actions:['Save'],lines:[],sections:[],metrics:[],nested:0,peers:1,navigation:0,lead:false}
});

test('all guided composition routes receive the subtraction rule',()=>{
 for(const message of [buildHarnessMessages({prompt:'Task'}),buildCompositionMessages('Pay','<p>Payment</p>'),
  buildLayoutMessages({prompt:'Read',style:'Book',choices:{size:{large:'large',small:'small'}}},'')]){
  assert.ok(message.system.includes(reductionRule));
 }
 for(const mode of ['free','controlled'])assert.ok(trialRequest('timer',mode).user.includes(reductionRule));
 assert.ok(!trialRequest('timer','standard').user.includes(reductionRule));
 assert.ok(composeBrief(pack,contract).includes('toggle:*'));
});

test('a smaller screen still has to contain the object, actions and proof',()=>{
 const audit=s=>auditSnapshot(pack,contract,s);
 assert.equal(audit(snapshot()).status,'pass');
 for(const mutate of [
  s=>s.controls.push({...s.controls[0],id:null}),s=>s.controls[1].id='toggle:',
  s=>s.signals.object=false,s=>s.signals.peers++,s=>s.signals.navigation++,
  s=>s.signals.metrics.push('followers'),s=>s.signals.nested++,s=>s.signals.lead=true,s=>delete s.signals,
  s=>s.primaryActions++,s=>s.signals.sections=['Review task','Review task.']
 ]){
  const s=snapshot();mutate(s);assert.equal(audit(s).status,'fail');
 }
 const legacy={...contract};delete legacy.restraint;
 const s=snapshot();delete s.signals;
 assert.equal(auditSnapshot(pack,legacy,s).status,'pass');
});

test('meaningful qualifications and explicit brand exceptions survive',()=>{
 const s=snapshot().signals;
 for(const line of ['Press Save to notify the owner','Do not press Save','Save €15','Select two dates']){
  assert.deepEqual(reviewSignals({...s,lines:[line]}),[]);
 }
 assert.deepEqual(reviewSignals({...s,lines:['Choose a date','Pick your date','Click Save.','Keep the brief private.']}).map(f=>f.code),
 ['duplicate-instruction','obvious-instruction','visible-brief']);
 const p={...contract.restraint,navigation:1};
 assert.throws(()=>validateContract({...contract,restraint:p}),/exception/);
 const snap=snapshot();snap.signals.navigation++;
 assert.equal(auditSnapshot(pack,{...contract,restraint:{...p,reason:'Switch between project queues'}},snap).status,'pass');
});

test('a failed task never ships and a fresh render is required after every repair',async()=>{
 const widths=[];
 const options={pack,contract,compose:()=>0,repair:({pass})=>pass,
  render:attempt=>({schema:'design-harness.evidence/1',snapshots:contract.viewports.map(width=>({...snapshot(),width,scrollWidth:width,primaryActions:attempt?1:2}))}),
  exercise:(candidate,width)=>{widths.push(width);return candidate>=2||'Return lost the selection';}};
 const result=await verifyDesign(options);
 assert.equal(result.status,'pass');assert.equal(result.candidate,2);
 assert.deepEqual(widths,[390,1440,390,1440,390,1440]);
 assert.equal(result.history[0].audit.status,'fail');
 assert.equal(result.history[1].failures.length,2);
 const blocked=await verifyDesign({...options,exercise:()=>false});
 assert.equal(blocked.status,'blocked');assert.equal(blocked.history.length,4);
 assert.ok(!Object.hasOwn(blocked,'candidate'));
 const incomplete=await verifyDesign({...options,render:()=>({schema:'design-harness.evidence/1',snapshots:[]}),repair:null});
 assert.equal(incomplete.status,'blocked');
});

test('repetition must correspond to a distinct choice, action target or row',()=>{
 const screen={...contract,restraint:{actions:{ready:['new-task','toggle:*']},instances:{}}};
 const s=snapshot();s.controls[0].primary=true;
 const audit=()=>auditSnapshot(pack,screen,s);
 assert.equal(audit().status,'pass');
 s.controls.push({...s.controls[1]});
 assert.ok(audit().findings.some(f=>f.code==='duplicate-control'));
 s.controls[2].id='toggle:2';
 assert.equal(audit().status,'pass');
 screen.restraint={actions:{ready:['new-task','toggle']},instances:{ready:{toggle:'rows'}}};
 s.controls[1].id=s.controls[2].id='toggle';
 assert.ok(audit().findings.some(f=>f.code==='missing-row-identity'));
 s.controls[1].itemId='first';s.controls[2].itemId='second';
 assert.equal(audit().status,'pass');
 screen.restraint.instances.ready.toggle=['Open','Closed'];
 s.controls[1].name='Open';s.controls[2].name='Closed';
 assert.equal(audit().status,'pass');
 s.controls[2].name='Upgrade';
 assert.ok(audit().findings.some(f=>f.code==='unapproved-choice'));
 assert.ok(audit().findings.some(f=>f.code==='missing-choice'));
});

test('a working original wins ties and survives failed redesigns',async()=>{
 const options={pack,contract,original:'original',compose:()=> 'draft',
  render:()=>({schema:'design-harness.evidence/1',snapshots:contract.viewports.map(width=>({...snapshot(),width,scrollWidth:width}))}),
  exercise:()=>true};
 for(const judge of [undefined,()=>({decision:'tie',reason:'Same hierarchy'})]){
  assert.equal((await verifyDesign({...options,judge})).source,'original');
 }
 const result=await verifyDesign({...options,
  judge:({pass})=>pass?{decision:'accept',reason:'Route is easier to scan'}:{decision:'revise',reason:'Flat hierarchy'},
  repair:({review})=>{assert.equal(review.reason,'Flat hierarchy');return 'improved';}});
 assert.equal(result.candidate,'improved');
 assert.equal(result.history.length,3);
 assert.equal((await verifyDesign({...options,exercise:c=>c==='original'})).source,'original');
 const failed=await verifyDesign({...options,exercise:c=>c!=='original',judge:()=>({decision:'keep',reason:'Preferred type'})});
 assert.equal(failed.status,'blocked');
 assert.ok(!Object.hasOwn(failed,'candidate'));
});

test('strict mode cannot ship a functional screen with no visual evidence',async()=>{
 const options={pack,contract,compose:()=> 'draft',exercise:()=>true,visual:{generator:'generator'},
 render:()=>({schema:'design-harness.evidence/1',snapshots:contract.viewports.map(width=>({...snapshot(),width,scrollWidth:width}))})};
 assert.equal((await verifyDesign(options)).status,'blocked');
 assert.equal((await verifyDesign({...options,original:'existing'})).status,'blocked');
 assert.equal((await verifyDesign({...options,original:'existing',visual:{...options.visual,originalApproved:true}})).source,'original');
});
