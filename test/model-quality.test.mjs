import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {draftFindings,buildHarnessMessages,contentOnlyHTML,presetContext} from '../src/lab.mjs';

const read=file=>readFile(new URL('../'+file,import.meta.url),'utf8');
const json=async file=>JSON.parse(await read(file));
const preset=(await json('demo/presets.json')).presets[0];
preset.referenceHTML=await read('demo/'+preset.reference);
const gallery=await json('gallery/templates.json');
const index=await json('demo/runs/index.json');

test('a single reference preserves fixture data without leaking the solution into model context',async()=>{
  const fixture=await json('demo/fixtures/invoice.json');
  assert.deepEqual(draftFindings(preset.referenceHTML,preset),[]);
  const text=contentOnlyHTML(preset.referenceHTML).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
  for(const value of [fixture.supplier.name,fixture.supplier.address,fixture.supplier.email,fixture.supplier.vat,...Object.values(fixture.customer),fixture.payFrom,fixture.destination,fixture.consequence,fixture.issued,fixture.due,fixture.subtotal,fixture.total,...fixture.lineItems.flatMap(item=>[item.description,item.amount])]){
    assert.ok(text.includes(value),value);
  }
  const context=presetContext(preset.prompt,preset,gallery);
  const {system,user}=buildHarnessMessages({prompt:preset.prompt,beforeHTML:'<h1>Original draft</h1>',...context});
  assert.match(system,/Atelier design reference/);
  assert.doesNotMatch(system,/<article>|<summary>|Payments console|Original draft|Quiet status pill/);
  assert.match(user,/Original draft/);
  assert.deepEqual(presetContext('Film library',preset,gallery),{});
});

for(const row of index.runs){
  test(`${row.modelLabel} recording exposes concrete evidence for the next pass`,async()=>{
    const run=await json('demo/runs/'+row.id+'.json');
    const beforeHTML=contentOnlyHTML(run.conditions.after.html);
    const findings=draftFindings(beforeHTML,preset);
    assert.ok(findings.some(f=>f.id==='due'&&f.count===2));
    const {system}=buildHarnessMessages({prompt:preset.prompt,beforeHTML,...presetContext(preset.prompt,preset,gallery)});
    assert.match(system,/20 November 2026 occurs 2 times/);
    if(row.model==='beam-free')assert.match(system,/€1,210.00 occurs 3 times/);
    if(row.model==='claude-haiku-5-5')assert.match(system,/invoice number occurs 4 times/);
    if(row.model==='longcat-2.5-free')assert.match(system,/simulation note occurs 2 times/);
    if(row.model==='qwen3.8-flash')assert.match(system,/Restore customer address/);
  });
}
