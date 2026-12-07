import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {comparisonGallery,compareOriginal,findingsFor,selectRevision,repairRequest,polishRequest,trialMessages,reviewSizes,outcomes} from '../src/self-review.mjs';
import {sanitizeHTML} from '../src/lab.mjs';

const read=file=>JSON.parse(readFileSync(file,'utf8'));
const records=read('demo/reviewed.json'),archive=read('demo/freeform.json');
const candidate=(round,small=[],wide=[])=>({task:'record',pass:round?'repair':'brief',round,finish:'stop',checks:{320:small,390:[],1280:wide}});

test('a repair cannot trade a narrow failure for a wide one or hide a lost fact',()=>{
 const first=candidate(0,['low contrast','small action']);
 const worse=candidate(1,[],['missing Noma']);
 const better=candidate(2,['small action']);
 assert.equal(selectRevision([worse,first]),first);
 assert.equal(selectRevision([worse,first,better]),better);
 assert.equal(compareOriginal(first,worse),'New issues');
 assert.equal(compareOriginal(first,candidate(1)),'Checks passed');
 assert.equal(compareOriginal(candidate(0),candidate(1)),'Compare by eye');
 assert.throws(()=>findingsFor({checks:{320:[],390:[]}}),/Incomplete/);
 const pixels={320:'a',390:'b',1280:'c'};
 assert.equal(compareOriginal({...first,pixels},{...better,pixels}),'No visible change');
 assert.ok(repairRequest([first]).findings[0].includes('low contrast'));
 assert.equal(repairRequest([first,worse,better,candidate(3,['small action'])]),null);
 assert.equal(repairRequest([candidate(0)]),null);
});

test('fresh trials preserve model identity, neutral input and independent HTML at every pass',()=>{
 assert.equal(records.models.length,3);
 for(const task of Object.keys(outcomes)){
  const {runs}=comparisonGallery(task,records,archive);
  assert.equal(new Set(runs.map(r=>r.model.repository)).size,6);
  for(const run of runs.filter(r=>r.tested)){
   const rows=records.runs.filter(row=>row.model===run.model.repository&&row.task===task);
   const baseline=rows.find(row=>row.pass==='before');
   assert.equal(rows.filter(row=>row.pass==='before').length,1);
   assert.equal(rows.filter(row=>row.pass==='brief').length,1);
   assert.equal(run.conditions.before.html,sanitizeHTML(baseline.raw));
   const visual=rows.find(r=>r.round===5&&r.editorialReason);
   if(visual)assert.deepEqual(findingsFor(visual),[]);
   assert.equal(run.conditions.after.raw,(visual??selectRevision(rows.filter(r=>r.round!==5))).raw);
   for(const row of rows){
    const draft=row.pass==='polish'?rows.find(r=>r.pass!=='before'&&(r.round??0)===row.sourceRound)?.raw:undefined;
    const expected=trialMessages(task,row.pass,row.findings,row.round,row.promptVersion,draft);
    assert.equal(row.user,expected.user);
    assert.equal(row.revision,run.model.revision);
    assert.match(row.revision,/^[0-9a-f]{40}$/);
    assert.equal(row.system,expected.system);
    assert.doesNotMatch(draft?row.system.slice(0,-draft.length):row.system,/<(?:style|summary|main|div|svg|body)\b/i);
    assert.ok(row.raw.trim()&&row.tokens>0&&row.tokens<=row.maxTokens);
    for(const [w] of reviewSizes){
     assert.ok(Array.isArray(row.checks[w]));
     assert.match(row.pixels[w],/^[a-f0-9]{64}$/);
    }
    if(row.pass==='before')continue;
    const selected=comparisonGallery(task,records,archive,run.model.id,String(row.round??'first')).runs.find(r=>r.model.id===run.model.id);
    assert.equal(selected.conditions.after.html,sanitizeHTML(row.raw));
   }
  }
 }
});

test('a focused edit uses only the same model’s existing attempt and stops on success',()=>{
 const draft={...candidate(0,['low contrast']),raw:'unique draft'};
 const baseline={...draft,pass:'before',raw:'baseline'};
 const edit=polishRequest([baseline,draft]);
 assert.equal(edit.draft,draft.raw);
 assert.equal(edit.sourceRound,0);
 assert.equal(polishRequest([baseline,draft,candidate(1)]),null);
 assert.equal(polishRequest([baseline,candidate(0,['missing Noma'])]),null);
});
