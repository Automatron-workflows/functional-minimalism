import {parseLayoutChoices} from '../src/core.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildCompositionMessages,parseComposition,renderAtelier,materializeTrials,atelierChoices} from '../src/atelier.mjs';
import {draftFindings,presetContext} from '../src/lab.mjs';

const read=path=>readFile(new URL('../demo/'+path,import.meta.url),'utf8');
const trials=JSON.parse(await read('trials.json'));
const preset=JSON.parse(await read('presets.json')).presets[0];
const fixture=JSON.parse(await read(preset.fixture));
const reference=await read(preset.reference);
const plan=parseComposition(trials.runs[0].choice);

test('the three local checkpoints retain both raw responses and exact composition choices',()=>{
  assert.equal(new Set(trials.runs.map(r=>r.model.repository)).size,3);
  const {runs}=materializeTrials(trials,fixture,reference);
  for(const [i,run] of runs.entries()){
    const raw=trials.runs[i];
    assert.match(raw.model.revision,/^[a-f0-9]{40}$/);
    assert.notEqual(raw.draft,raw.revision);
    for(const side of ['before','html']){
      assert.match(run.conditions[side].html,/Content-Security-Policy/);
      assert.doesNotMatch(run.conditions[side].html,/<script\b/i);
    }
    assert.equal(run.conditions.after.html,renderAtelier(raw.choice,fixture,reference));
    assert.deepEqual(draftFindings(run.conditions.after.html,preset),[]);
  }
});

test('unknown, missing, extra and non-string fields cannot fall back to a default screen',()=>{
  for(const bad of [{},{...plan,layout:'<script>'},{...plan,layout:'constructor'},{...plan,layout:['spread']},{...plan,markup:'<h1>hello</h1>'},null]){
    assert.throws(()=>parseComposition(JSON.stringify(bad)));
  }
  assert.throws(()=>parseComposition('Here is your design'));
  assert.deepEqual(parseComposition('```json\n'+JSON.stringify(plan)+'\n```'),plan);
});

test('fixture strings are inert and never become attributes or styles',()=>{
  const bad={...fixture,destination:'</dd><script>alert(1)</script>'};
  const html=renderAtelier(JSON.stringify(plan),bad,reference);
  assert.doesNotMatch(html,/<script>/i);
  assert.match(html,/&lt;script&gt;/);
});

test('each choice changes the corresponding component while all facts and controls survive',()=>{
  const original=renderAtelier(JSON.stringify(plan),fixture,reference);
  for(const [key,values] of Object.entries(atelierChoices)){
    const other=Object.keys(values).find(value=>value!==plan[key]);
    const html=renderAtelier(JSON.stringify({...plan,[key]:other}),fixture,reference);
    assert.notEqual(html,original,key);
    for(const value of [fixture.payFrom,fixture.destination,fixture.due,fixture.consequence,fixture.supplier.email,fixture.customer.address,'Review payment']){
      assert.equal(html.split(value).length,2,value);
    }
  }
});
test('design choices receive the draft without CSS, and remain scoped to the preset',()=>{
  const {system,user}=buildCompositionMessages(preset.prompt,'<style>button{opacity:0}</style><p>Draft</p>');
  assert.match(user,/Draft/);
  assert.doesNotMatch(user,/opacity/);
  assert.doesNotMatch(system,/Draft/);
  assert.deepEqual(presetContext('A new project',preset),{});
});

test('a second complete alternative is validated before taking the first',()=>{
  const first=JSON.stringify(plan);
  assert.deepEqual(parseComposition(first+'\n\n'+JSON.stringify({...plan,heading:'invoice'})),plan);
  for(const extra of ['{}','commentary',first+'\n'+first]){
    assert.throws(()=>parseComposition(first+'\n'+extra));
  }
});

test('all three long invoice trials retain the new facts without leaking the original example',async()=>{
  const long=JSON.parse(await read('fixtures/long-invoice-trial.json'));
  assert.deepEqual(long.runs.map(r=>r.model),trials.runs.map(r=>r.model));
  for(const {choice,draft} of long.runs){
    assert.ok(draft.trim());
    const html=renderAtelier(choice,long.fixture,reference);
    assert.equal(html.split(long.fixture.total).length,3);
    assert.equal(html.split(long.fixture.due).length,2);
    assert.ok(html.includes(long.fixture.destination));
    assert.ok(!html.includes(fixture.supplier.name));
  }
});

test('another brand can constrain its own components without inheriting Atelier',()=>{
  const options={navigation:{tabs:'peer views',rail:'many destinations'}};
  assert.deepEqual(parseLayoutChoices('{"navigation":"tabs"}',options),{navigation:'tabs'});
  assert.throws(()=>parseLayoutChoices('{"navigation":"spread"}',options));
  assert.throws(()=>parseLayoutChoices('{"navigation":"rail","copy":"Menu"}',options));
});
