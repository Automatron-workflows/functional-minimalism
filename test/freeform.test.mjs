import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {freeformTasks,freeformRuns,freeformMessages,freeformContracts,freeformChecks,reviewFreeform} from '../src/freeform.mjs';
import {freeformBrief,freeformRepair} from '../src/core.mjs';
import {buildBaselineMessages,sanitizeHTML} from '../src/lab.mjs';

const records=JSON.parse(readFileSync('demo/freeform.json','utf8'));
test('independent raw HTML comparisons share the task, checkpoint and sampling settings',()=>{
 assert.equal(records.models.length,4);
 assert.equal(new Set(records.models.map(m=>m.repository)).size,4);
 assert.equal(records.runs.filter(r=>r.pass==='before').length,12);
 assert.equal(records.runs.filter(r=>r.pass==='brief').length,12);
 for(const row of records.runs){
  const {prompt}=freeformTasks[row.task];
  const messages=freeformMessages(prompt,row.pass,row.findings);
  assert.deepEqual({system:row.system,user:row.user},messages);
  assert.equal(row.user,prompt);
  assert.match(row.revision,/^[0-9a-f]{40}$/);
  assert.ok(records.models.some(m=>m.repository===row.model&&m.revision===row.revision));
  assert.ok(row.raw&&row.tokens>0&&['length','stop'].includes(row.finish));
  assert.equal(row.seed,42);
  assert.equal(row.temperature,0.35);
  assert.equal(row.maxTokens,2400);
  assert.doesNotMatch(row.system,/<(?:style|main|div|svg)\b|\.css\b|return exactly one json/i);
 }
 for(const [task,{prompt}] of Object.entries(freeformTasks)){
  const {runs}=freeformRuns(task,records);
  const first=freeformRuns(task,records,'first');
  for(const [i,{conditions}] of runs.entries()){
   const before=conditions.before,after=first.runs[i].conditions.after;
   assert.equal(before.system,buildBaselineMessages(prompt).system);
   assert.equal(after.system,before.system+'\n'+freeformBrief(freeformContracts[task],{archived:true}));
   assert.ok(['repair','brief'].includes(conditions.after.pass));
   for(const side of Object.values(conditions)){
    assert.equal(side.html,sanitizeHTML(side.raw));
    assert.equal(side.repetitionPenalty??1,before.repetitionPenalty??1);
    assert.match(side.html,/Content-Security-Policy/);
    assert.doesNotMatch(side.html,/<script\b/i);
   }
  }
 }
});

test('brief generator preserves exact facts without a renderer',()=>{
 const args=['bin/functional-minimalism.mjs','freeform','examples/freeform.json'];
 assert.equal(execFileSync(process.execPath,args,{encoding:'utf8'}).trim(),freeformBrief(freeformContracts.record));
 assert.throws(()=>freeformBrief({facts:[],character:'bold',action:'Buy'}));
 assert.throws(()=>freeformRepair('brief',[]));
 const changed=structuredClone(records);
 changed.runs.find(r=>r.task==='record'&&r.pass==='brief').seed++;
 assert.throws(()=>freeformRuns('record',changed),/Unmatched/);
});

test('the rendered review flags missing facts, wrong actions and colliding text',()=>{
 const s={text:'Zürich Milan 18 May 08:33 11:50 Coach 4 Seat 26',controls:[{label:'Open code',width:110,height:44}]};
 assert.deepEqual(reviewFreeform(s,freeformChecks.rail),[]);
 const defects=reviewFreeform({...s,overlap:true,text:s.text.replace('26','126'),controls:[{label:'Buy ticket'}]},freeformChecks.rail);
 assert.deepEqual(defects,['missing 26','missing action','overlapping text']);
});

test('review keeps all original versions and avoids revisions that dropped facts',()=>{
 const player=(width,pass='auto')=>freeformRuns('record',records,pass,width).runs.find(r=>r.model.id==='qwen3-4b').conditions;
 assert.equal(player(1280).after.round,2);
 assert.equal(player(320).after.round,1);
 assert.equal(player(320,'2').after.raw,player(1280).after.raw);
 assert.equal(player(1280,'first').after.pass,'brief');
 assert.equal(player(320).before.raw,player(1280).before.raw);
 const ticket=freeformRuns('rail',records).runs.find(r=>r.model.id==='qwen3-4b').conditions;
 assert.equal(ticket.after.pass,'brief');
 assert.ok(ticket.repair.issues.includes('missing May'));
 assert.ok(records.runs.every(r=>[320,390,1280].every(width=>Array.isArray(r.checks[width]))));
});
