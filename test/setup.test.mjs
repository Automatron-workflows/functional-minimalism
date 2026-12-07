import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile,readFile,access} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {setupProject,doctor,readScreen,initialize,remember,brief} from '../src/node.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
test('setup produces a usable brief with matching project memory scope',async()=>{const temp=await mkdtemp(path.join(os.tmpdir(),'functional-minimalism-'));const project=path.join(temp,'film-app');try{const setup=await setupProject(project,root,{template:'discovery'});assert.equal(setup.projectId,'film-app');const screen=await readScreen(project);assert.equal(screen.project,'film-app');assert.equal(screen.id,'discovery');await remember(project,{target:'film-app',scope:'project',rule:'Artwork first.',reason:'User accepted this.',accept:true});assert.match(await brief(project,screen),/Artwork first/);assert.equal((await doctor(project)).status,'pass');assert.match(await readFile(setup.brief,'utf8'),/Preview selected film/);}finally{await rm(temp,{recursive:true,force:true});}});
test('doctor detects removed host instructions without claiming agent loading',async()=>{const temp=await mkdtemp(path.join(os.tmpdir(),'functional-minimalism-'));try{await setupProject(temp,root);await writeFile(path.join(temp,'CLAUDE.md'),'Other instructions');const report=await doctor(temp);assert.equal(report.status,'fail');assert.equal(report.agentLoadedInstructions,'not-observable');}finally{await rm(temp,{recursive:true,force:true});}});
test('malformed instruction markers fail before reference files are created',async()=>{const temp=await mkdtemp(path.join(os.tmpdir(),'functional-minimalism-'));try{await writeFile(path.join(temp,'AGENTS.md'),'<!-- design-harness:start -->');await assert.rejects(()=>initialize(temp,path.join(root,'packs/studio/pack.json'),root),/Malformed/);await assert.rejects(()=>access(path.join(temp,'src/design-system/components.mjs')));}finally{await rm(temp,{recursive:true,force:true});}});
test('unknown setup template fails without installing project context',async()=>{const temp=await mkdtemp(path.join(os.tmpdir(),'functional-minimalism-'));try{await assert.rejects(()=>setupProject(temp,root,{template:'unknown'}),/Template/);await assert.rejects(()=>access(path.join(temp,'.design-harness')));}finally{await rm(temp,{recursive:true,force:true});}});

test('doctor reports incomplete markers and missing philosophy context',async()=>{const temp=await mkdtemp(path.join(os.tmpdir(),'functional-minimalism-'));try{await setupProject(temp,root);await writeFile(path.join(temp,'CLAUDE.md'),'<!-- design-harness:start -->\n.design-harness/WORKFLOW.md');await rm(path.join(temp,'.design-harness/references/functional-minimalism.md'));const report=await doctor(temp);assert.equal(report.status,'fail');assert.ok(report.findings.some(f=>f.code==='missing-instructions'));assert.ok(report.findings.some(f=>f.code==='missing-workflow'));}finally{await rm(temp,{recursive:true,force:true});}});

test('refresh follows accepted decisions, preserves edits and restores missing starters',async t=>{
  const project=await mkdtemp(path.join(os.tmpdir(),'refresh-'));
  t.after(()=>rm(project,{recursive:true,force:true}));
  const {brief:file,projectId:target}=await setupProject(project,root);
  const {execFileSync}=await import('node:child_process');
  const refresh=()=>JSON.parse(execFileSync(process.execPath,[path.join(root,'bin/functional-minimalism.mjs'),'refresh','--project',project],{encoding:'utf8',stdio:'pipe'}));
  const codes=async()=>(await doctor(project)).findings.map(f=>f.code);
  const decision={scope:'project',target,reason:'Test preference',rule:'Show only the due date.'};
  await remember(project,{...decision,accept:false});
  assert.deepEqual(await codes(),[]);
  await remember(project,{...decision,accept:true,rule:'Keep overdue tasks visible.'});
  assert.deepEqual(await codes(),['stale-starter']);
  assert.equal(refresh().updated,true);
  assert.equal(refresh().updated,false);
  const current=await readFile(file,'utf8');
  assert.match(current,/Keep overdue tasks visible/);
  assert.doesNotMatch(current,/Show only the due date/);
  await writeFile(file,'Human edit');
  assert.deepEqual(await codes(),['untracked-starter']);
  assert.throws(refresh,/edited or predates tracking/);
  assert.equal(await readFile(file,'utf8'),'Human edit');
  await rm(file);
  assert.deepEqual(await codes(),['missing-starter']);
  assert.equal(refresh().updated,true);
  assert.equal(await readFile(file,'utf8'),current);
  assert.deepEqual(await codes(),[]);
});

test('setup installs portable rendered checks for either client',async()=>{
 const project=await mkdtemp(path.join(os.tmpdir(),'fm-portable-'));
 try{
  await setupProject(project,root,{template:'invoice'});
  const contract=await readScreen(project);
  const {verifyDesign,starterRestraint}=await import(path.join(project,'.design-harness/src/core.mjs'));
  const {collectSnapshot}=await import(path.join(project,'.design-harness/src/browser.mjs'));
  assert.equal(typeof verifyDesign,'function');
  assert.equal(typeof collectSnapshot,'function');
  assert.deepEqual(contract.restraint,starterRestraint('invoice'));
  for(const name of ['CLAUDE.md','AGENTS.md'])assert.match(await readFile(path.join(project,name),'utf8'),/Withhold unresolved designs/);
 }finally{await rm(project,{recursive:true,force:true});}
});
