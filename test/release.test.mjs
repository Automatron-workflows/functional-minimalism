import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,rm,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {promisify} from 'node:util';
import {execFile} from 'node:child_process';
import {readJSON} from '../src/node.mjs';
import {auditSnapshot,composeBrief,designProcess,validateContract} from '../src/core.mjs';
import {buildHarnessMessages,presetContext} from '../src/lab.mjs';
import {proposePack,inspectSystem} from '../src/discovery.mjs';

const load=file=>readJSON(new URL('../'+file,import.meta.url));
const studio=await load('packs/studio/pack.json'),atelier=await load('packs/atelier/pack.json');
const invoice=await load('examples/invoice.screen.json');
const cli=async(...args)=>JSON.parse((await promisify(execFile)(process.execPath,['bin/functional-minimalism.mjs',...args])).stdout);

test('inspect, review, explicitly accept and verify an existing system without installing Studio',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'fm-system-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const file=name=>path.join(dir,name);
 await writeFile(file('theme.css'),':root{--ink: #134;--accent: var(--ink);--space: 8px;--font-body: Georgia;--tone: #aaa;--unknown: calc(4px * 2)} .dark{--tone:#000}');
 await writeFile(file('tokens.json'),JSON.stringify({radius:{type:'dimension',value:'12px'}}));
 await writeFile(file('Control.tsx'),'export function Control() {return <button/>}');
 await writeFile(file('BRAND.md'),'Local reference');
 await writeFile(file('package.json'),'{"dependencies":{"react":"19","@mui/material":"7"}}');
 await symlink(file('Control.tsx'),file('Ignore.tsx'));
 const report=await cli('inspect','--project',dir);
 assert.equal(report.react.detected[0].id,'mui');
 assert.equal(report.candidates.tokens.accent.value,'{ink}');
 assert.equal(report.candidates.tokens['font-body'].type,'font');
 assert.equal(report.candidates.tokens.radius.value,'12px');
 assert.deepEqual(report.references,['BRAND.md']);
 assert.ok(report.issues.some(i=>i.includes('Conflicting token tone')));
 assert.ok(report.issues.some(i=>i.includes('Unsupported token unknown')));
 const out=file('proposal.json');
 await cli('propose-pack','--project',dir,'--out',out);
 await assert.rejects(cli('init',dir,'--pack',out),/--accept/);
 await assert.rejects(readFile(file('.design-harness/config.json')),/ENOENT/);
 await cli('init',dir,'--pack',out,'--accept');
 const installed=await readJSON(file('.design-harness/pack.json'));
 assert.equal(installed.source.accepted,true);
 assert.deepEqual(installed.components.map(c=>c.source),['Control.tsx']);
 assert.equal((await cli('check','--project',dir)).status,'pass');
 await assert.rejects(readFile(file('src/design-system/components.mjs')),/ENOENT/);
});
test('missing mappings never fall back to reference components',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'fm-empty-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const report=await inspectSystem(dir);
 assert.throws(()=>proposePack(dir,report),/Need supported tokens/);
});
for(const [pack,screen] of [[studio,'invoice'],[atelier,'invoice'],[studio,'project'],[studio,'appliance'],[studio,'discovery']]){
 test(`portable brief preserves identity and task · ${pack.id} / ${screen}`,async()=>{
  const contract=await load(`examples/${screen}.screen.json`);
  for(const compact of [true,false]){
   const brief=composeBrief(pack,contract,undefined,{compact});
   for(const term of [designProcess,pack.id,contract.goal,contract.primaryAction,...contract.essential,...contract.states,...pack.principles])assert.ok(brief.includes(term),term);
   if(screen!=='invoice')assert.doesNotMatch(brief,/North Studio|payment review|invoice document/i);
  }
 });
}
test('copy review distinguishes repeated meanings, allowed facts and missing consequences',()=>{
 const contract={...invoice,information:[{id:'amount',priority:'primary',placement:'document and confirmation',purpose:'verify charge',repeat:true}]};
 assert.match(composeBrief(atelier,contract,undefined,{compact:true}),/verify charge/);
 assert.throws(()=>validateContract({...contract,information:[{}]}),/Invalid information/);
 const snapshot={schema:'design-harness.snapshot/1',screen:'invoice',state:'ready',width:390,scrollWidth:390,primaryActions:1,essential:[...invoice.essential,'amount','supplier'],components:[],controls:[],words:{explanation:65},copy:[
  {role:'heading',text:'Review payment'},{role:'heading',text:' REVIEW payment! '},
  {role:'explanation',text:'Review your payment before continuing.'},{role:'control',text:'Review payment'},
  {role:'control',text:'Edit'},{role:'control',text:'Edit'}]};
 const result=auditSnapshot(atelier,contract,snapshot);
 assert.equal(result.status,'pass');
 for(const code of ['explanation-budget','duplicate-copy','redundant-heading','similar-copy','repeated-fact'])assert.ok(result.findings.some(f=>f.code===code),code);
 assert.equal(result.findings.filter(f=>f.code==='repeated-fact').length,1);
 assert.ok(!result.findings.some(f=>f.message.includes('Edit')));
 assert.equal(auditSnapshot(atelier,contract,{...snapshot,state:'confirmation',essential:['amount']}).status,'fail');
});
test('unrelated prompts cannot inherit the invoice layout or gallery',async()=>{
 const preset=(await load('demo/presets.json')).presets[0],gallery=await load('gallery/templates.json');
 const compose=prompt=>buildHarnessMessages({prompt,brief:designProcess,...presetContext(prompt,preset,gallery)}).system;
 assert.match(compose(preset.prompt),/Approved component gallery/);
 for(const prompt of ['Choose a film','Start a timer',preset.prompt+' Change the layout'])assert.doesNotMatch(compose(prompt),/Atelier|invoice|summary rail|gallery/i);
});

test('portable briefs carry a visible outcome, pattern order and resolved brand tokens',()=>{
 const pack=structuredClone(atelier);
 pack.tokens=Object.fromEntries([...Array.from({length:16},(_,i)=>['extra'+i,{type:'color',value:'#111'}]),...Object.entries(pack.tokens)]);
 pack.tokens['space.audit']={type:'dimension',value:'17px'};
 pack.tokens['brand.primary']={type:'color',value:'{extra1}'};
 for(const compact of [true,false]){
  const prompt=composeBrief(pack,invoice,undefined,{compact});
  assert.ok(prompt.includes(invoice.outcome));
  for(const step of pack.patterns[0].structure)assert.ok(prompt.includes(step));
  assert.match(prompt,/space\.[\w.-]+=[\d.]+(px|rem)/);
  assert.ok(!prompt.includes('={'));
 }
 assert.throws(()=>validateContract({...invoice,outcome:' '}),/visible outcome/);
 const legacy=structuredClone(invoice);delete legacy.outcome;
 assert.match(composeBrief(pack,legacy),/Define a visible success state/);
});
test('exact heading matches outrank similar phrases, optional facts cannot supply required ones',()=>{
 const snapshot={schema:'design-harness.snapshot/1',screen:'invoice',state:'ready',width:390,scrollWidth:390,primaryActions:1,essential:invoice.essential.filter(x=>x!=='amount'),otherFacts:['amount','source','source'],introBeforeObject:true,components:[],controls:[],words:{},copy:[
  {role:'heading',text:'Review your payment'},{role:'heading',text:'Payment review'},
  {role:'heading',text:'Payment review.'},{role:'control',text:'Review payment'}]};
 const report=auditSnapshot(atelier,invoice,snapshot);
 for(const code of ['intro-before-object','similar-copy','redundant-heading','repeated-fact','missing-information'])assert.ok(report.findings.some(f=>f.code===code),code);
 assert.equal(report.status,'fail');
});

test('discovery separates component candidates from constants, stories and token collisions',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'fm-identity-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 await writeFile(path.join(dir,'tokens.json'),JSON.stringify({'color.ink':{type:'color',value:'#eee'}}));
 await writeFile(path.join(dir,'style.css'),':root{--color-ink:#111;--alias:var(--color-ink);--gap:8px}');
 await writeFile(path.join(dir,'Button.tsx'),'export const PROVIDERS = {};\nexport const Button = () => <button/>;');
 await writeFile(path.join(dir,'Button.stories.tsx'),'export const Button = () => <button/>;');
 const report=await inspectSystem(dir);
 assert.deepEqual(Object.keys(report.candidates.tokens),['gap']);
 assert.deepEqual(report.candidates.components.map(c=>c.name),['Button']);
 assert.ok(report.issues.some(issue=>issue.includes('--color-ink')));
 assert.ok(report.issues.some(issue=>issue.includes('alias')));
});
test('the review-only preset separates the paying account from the recipient',async()=>{
 const preset=(await load('demo/presets.json')).presets[0];
 const preview=await load('demo/'+preset.contract);
 const brief=composeBrief(atelier,preview,undefined,{compact:true});
 assert.match(brief,/No payment is made or scheduled/);
 assert.deepEqual(preview.states,['ready']);
 assert.ok(!brief.includes(invoice.outcome));
 const fixture=await load('demo/fixtures/invoice.json');
 const matches=(id,value)=>new RegExp(preset.facts.find(f=>f.id===id).pattern,'i').test(value);
 assert.ok(matches('source',fixture.payFrom));
 assert.ok(matches('destination',fixture.destination));
 assert.ok(!matches('destination',fixture.payFrom));
 assert.ok(!matches('source',fixture.destination));
});
