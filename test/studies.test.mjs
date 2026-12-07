import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseLayoutChoices,buildLayoutMessages,validatePack} from '../src/core.mjs';
import {studies,studyPack,studyDraft,studySelection} from '../src/studies.mjs';
import {recordedStudy,renderStudy} from '../src/study-views.mjs';

const json=async path=>JSON.parse(await readFile(new URL('../'+path,import.meta.url),'utf8'));
const recordings=await json('demo/studies.json');
const models=(await json('demo/trials.json')).runs.map(r=>r.model);
test('every product has the same three recorded checkpoints and unedited stage inputs',()=>{
 assert.equal(recordings.runs.length,9);
 for(const id of Object.keys(studies)){
  const raw=recordings.runs.filter(r=>r.product===id);
  assert.deepEqual(raw.map(r=>r.model),models);
  const {runs}=recordedStudy(id,recordings);
  for(const [i,run] of runs.entries()){
   assert.ok(raw[i].draft.trim());
   assert.match(run.conditions.before.html,/Content-Security-Policy/);
   assert.doesNotMatch(run.conditions.before.html,/<script\b/i);
   assert.equal(run.conditions.after.html,renderStudy(id,raw[i].choice));
   assert.doesNotMatch(run.conditions.after.html,/Atelier|North Studio|invoice|<script\b/i);
  }
 }
});

for(const [id,study] of Object.entries(studies)){
 test(id+' uses its own pack, constrained choices and reversible states',async()=>{
  const pack=studyPack(id);
  assert.deepEqual(validatePack(await json('packs/'+pack.id+'/pack.json')),pack);
  assert.ok(pack.components[0].states.length>1);
  const html=renderStudy(id,JSON.stringify(study.reference));
  assert.ok(html.includes('--accent: '+pack.tokens.accent.value));
  for(const [key,variants] of Object.entries(pack.choices)){
   const alternate=Object.keys(variants).find(v=>v!==study.reference[key]);
   assert.notEqual(renderStudy(id,JSON.stringify({...study.reference,[key]:alternate})),html);
   assert.throws(()=>renderStudy(id,JSON.stringify({...study.reference,[key]:'<script>bad</script>'})));
  }
  const draft=studyDraft(study);
  assert.ok(draft.user.includes(study.style));
  const selection=studySelection(study,'<style>body{color:purple}</style><p>Initial</p><script>alert(12)</script>');
  assert.doesNotMatch(selection.user,/color:purple|alert\(12\)|invoice/i);
  assert.match(selection.user,/Initial/);
  assert.doesNotMatch(selection.system,/Initial/);
 });
}
test('consumer systems can provide a different number of keys and options',()=>{
 const options={prompt:'Choose a session',style:'Cinema',choices:{grid:{day:'day view',week:'week view',list:'chronological'}}};
 assert.match(buildLayoutMessages(options,'').system,/week view/);
 assert.deepEqual(parseLayoutChoices('{"grid":"week"}',options.choices),{grid:'week'});
 assert.throws(()=>buildLayoutMessages({...options,choices:{}},''));
 assert.throws(()=>buildLayoutMessages({...options,choices:{grid:{'fake value':'invalid'}}},''));
 assert.throws(()=>renderStudy('constructor','{}'));
});

test('constrained decoding only offers complete plans from the current product',async()=>{
 const {layoutCandidates}=await import('../src/core.mjs');
 for(const [id,study] of Object.entries(studies)){
  const plans=layoutCandidates(study.choices);
  assert.equal(new Set(plans).size,8);
  for(const reply of plans)assert.doesNotThrow(()=>renderStudy(id,reply));
  for(const run of recordings.runs.filter(run=>run.product===id)){
   if(run.rejectedChoice)assert.throws(()=>parseLayoutChoices(run.rejectedChoice,study.choices));
   if(run.rejectedChoice||run.selectionRetry)assert.ok(plans.includes(run.choice));
  }
 }
 assert.throws(()=>layoutCandidates({}));
 assert.throws(()=>layoutCandidates(Object.fromEntries(Array.from({length:7},(_,i)=>['key'+i,{a:'one',b:'two'}]))));
});

test('planning labels and duplicate sections fail review while legitimate content stays intact',async()=>{
 const {auditSnapshot,composeBrief}=await import('../src/core.mjs');
 const pack=await json('packs/studio/pack.json');
 const contract=await json('examples/invoice.screen.json');
 const base={schema:'design-harness.snapshot/1',screen:contract.id,state:'ready',width:390,scrollWidth:390,primaryActions:1,essential:contract.essential,components:[],controls:[],words:{}};
 const labels=['Object','Decision facts','Action'].map(text=>({text,role:'heading'}));
 const result=auditSnapshot(pack,contract,{...base,copy:labels,sections:['Review\nCheck the total','Review  Check the total']});
 assert.equal(result.status,'fail');
 assert.deepEqual(result.findings.filter(f=>f.severity==='error').map(f=>f.code),['visible-brief','duplicate-section']);
 const safe=auditSnapshot(pack,contract,{...base,copy:[...labels.map(item=>({...item,protected:true})),{role:'heading',text:'Action'}],sections:['Price €1.00','Price €100']});
 assert.equal(safe.status,'pass');
 const study=studyPack('light');
 const brief=composeBrief(study,{...contract,pattern:undefined,components:['FormaView']},undefined,{compact:true});
 assert.match(brief,/smallest usable version/);
 assert.match(brief,/spun metal/);
 assert.match(brief,/terracotta lacquer/);
});
