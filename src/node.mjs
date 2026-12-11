import { readFile, writeFile, mkdir, lstat, realpath, cp } from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { starterRestraint, validatePack, validateMemory, validateContract, invariant, composeBrief, tokensToCSS, checkCSS } from './core.mjs';
import {composeReactContext} from './react.mjs';
import {loadReactConnection,reactConnection} from './react-node.mjs';

export const readJSON = async file => JSON.parse(await readFile(file,'utf8'));
export const canonical = value => Array.isArray(value)?'['+value.map(canonical).join(',')+']':value&&typeof value==='object'?'{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}':JSON.stringify(value);
export const digest = value => createHash('sha256').update(canonical(value)).digest('hex');

export async function writeNew(file, content) {
  await mkdir(path.dirname(file),{recursive:true});
  await writeFile(file,content,{flag:'wx'});
}
export async function regularFile(file) {
  const stat=await lstat(file).catch(error=>{if(error.code==='ENOENT')return null;throw error;});
  invariant(!stat || stat.isFile(), `Refusing non-regular file: ${file}`);
  return stat;
}
export async function safeDestination(root, relative) {
  const absolute=path.resolve(root,relative),base=path.resolve(root);
  invariant(absolute.startsWith(base+path.sep),'Destination is outside project');
  let cursor=base;
  for(const part of path.relative(base,absolute).split(path.sep)){
    cursor=path.join(cursor,part);const info=await lstat(cursor).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
    invariant(!info||!info.isSymbolicLink(),`Refusing symlink in destination: ${cursor}`);
  }
  return absolute;
}
const markerStart='<!-- design-harness:start -->';
const markerEnd='<!-- design-harness:end -->';
const validMarkers=content=>{const starts=content.split(markerStart).length-1,ends=content.split(markerEnd).length-1;return starts===0&&ends===0||starts===1&&ends===1&&content.indexOf(markerStart)<content.indexOf(markerEnd);};
export async function appendInstructions(file, block) {
  const exists=await regularFile(file);
  const previous=exists?await readFile(file,'utf8'):'';
  if(previous.includes(markerStart)||previous.includes(markerEnd)) {
    invariant(validMarkers(previous),`Malformed harness block: ${file}`);
    return false; // Never silently overwrite user-edited instructions.
  }
  await writeFile(file,previous+(previous.endsWith('\n')?'':'\n')+`\n${markerStart}\n${block.trim()}\n${markerEnd}\n`,{flag:exists?'w':'wx'});
  return true;
}

export async function verifySources(pack, root) {
  validatePack(pack); const findings=[]; const base=await realpath(root);
  for(const c of pack.components) {
    const target=path.resolve(root,c.source);
    const resolved=await realpath(target).catch(()=>null);
    if(!resolved || (resolved!==base && !resolved.startsWith(base+path.sep))) { findings.push({severity:'error',code:'component-source',message:`${c.name}: source missing or outside project: ${c.source}`}); continue; }
    const source=await readFile(resolved,'utf8');
    const escaped=c.export.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    if(!new RegExp(`export\\s+(?:async\\s+)?(?:function|class|const|let)\\s+${escaped}\\b|export\\s*\\{[^}]*\\b${escaped}\\b`).test(source)) findings.push({severity:'warning',code:'unverified-export',message:`${c.name}: export ${c.export} was not recognized; check manually`});
  }
  return findings;
}

export async function initialize(project, packPath, bundleRoot, client='both', accept=false) {
  invariant(['both','codex','claude'].includes(client),'Client must be codex, claude, or both');
  await mkdir(project,{recursive:true});
  const directory=path.join(project,'.design-harness');
  try { await lstat(directory); throw new Error('Project is already initialized; existing files were preserved'); } catch(error) {if(error.code!=='ENOENT')throw error;}
  const original=validatePack(await readJSON(packPath));
  if(original.source.proposal){
    invariant(accept,'Review the proposed mappings, then run init with --accept');
    const findings=await verifySources(original,project);
    invariant(!findings.length,findings.map(f=>f.message).join(' '));
  }
  const pack=structuredClone(original);
  if(pack.source.proposal){delete pack.source.proposal;pack.source.accepted=true;}
  const isBundled=path.resolve(packPath)===path.resolve(bundleRoot,'packs/studio/pack.json');
  const componentTarget=path.join(project,'src/design-system/components.mjs');
  const tokensTarget=path.join(project,'src/design-system/tokens.css');
  const stylesTarget=path.join(project,'src/design-system/components.css');
  const assetsTarget=path.join(project,'src/design-system/assets');
  // Preflight every user-owned destination before writing anything.
  for(const name of client==='both'?['AGENTS.md','CLAUDE.md']:[client==='codex'?'AGENTS.md':'CLAUDE.md']) {
    const file=path.join(project,name),exists=await regularFile(file);
    if(exists){const content=await readFile(file,'utf8');invariant(validMarkers(content),`Malformed harness block: ${file}`);}
  }
  for(const file of isBundled?[componentTarget,tokensTarget,stylesTarget,assetsTarget]:[]) {
    await safeDestination(project,path.relative(project,file));
    const existing=await lstat(file).catch(e=>{if(e.code==='ENOENT')return null;throw e;});invariant(!existing,`Will not overwrite ${file}`);
  }
  if(isBundled) {
    pack.components.forEach(c=>{c.source='src/design-system/components.mjs';});
    await writeNew(componentTarget,await readFile(path.join(bundleRoot,'demo/components.mjs'),'utf8'));
    await writeNew(tokensTarget,tokensToCSS(pack));
    await writeNew(stylesTarget,await readFile(path.join(bundleRoot,'demo/styles.css'),'utf8'));
    await cp(path.join(bundleRoot,'demo/assets'),assetsTarget,{recursive:true,errorOnExist:true,force:false});
  }
  const config={schema:'design-harness.project/1',pack:'pack.json',packDigest:digest(pack),sourcePackDigest:digest(original),client};
  await writeNew(path.join(directory,'pack.json'),JSON.stringify(pack,null,2)+'\n');
  await writeNew(path.join(directory,'config.json'),JSON.stringify(config,null,2)+'\n');
  await writeNew(path.join(directory,'memory.json'),JSON.stringify({schema:'design-harness.memory/1',decisions:[]},null,2)+'\n');
  await writeNew(path.join(directory,'WORKFLOW.md'),await readFile(path.join(bundleRoot,'adapters/WORKFLOW.md'),'utf8'));
  await writeNew(path.join(directory,'DESIGN_RULES.md'),await readFile(path.join(bundleRoot,'DESIGN_RULES.md'),'utf8'));
  await writeNew(path.join(directory,'references/hardwire.md'),await readFile(path.join(bundleRoot,'references/hardwire.md'),'utf8'));
  await writeNew(path.join(directory,'references/functional-minimalism.md'),await readFile(path.join(bundleRoot,'references/functional-minimalism.md'),'utf8'));
  await writeNew(path.join(directory,'references/object-first.md'),await readFile(path.join(bundleRoot,'references/object-first.md'),'utf8'));
  await cp(path.join(bundleRoot,'references/pilot'),path.join(directory,'references/pilot'),{recursive:true,errorOnExist:true,force:false});
  for(const module of ['core.mjs','browser.mjs','judgment.mjs','vision.mjs','design-references.mjs'])await writeNew(path.join(directory,'src',module),await readFile(path.join(bundleRoot,'src',module),'utf8'));
  const block='For UI design and implementation, read `.design-harness/WORKFLOW.md`, the pinned `.design-harness/pack.json`, and accepted decisions in `.design-harness/memory.json`. Start from a screen contract. Use minimum reading, maximum clarity. Run the rendered review in the workflow before delivery. Withhold unresolved designs. Preserve current user instructions and project-specific visual identity.';
  for(const name of client==='both'?['AGENTS.md','CLAUDE.md']:[client==='codex'?'AGENTS.md':'CLAUDE.md']) await appendInstructions(path.join(project,name),block);
  return {project:path.resolve(project),pack:pack.id,digest:config.packDigest,client};
}

export async function loadProject(project) {
  const base=path.join(project,'.design-harness');
  const config=await readJSON(path.join(base,'config.json'));
  invariant(config.schema==='design-harness.project/1' && config.pack==='pack.json','Unsupported project configuration');
  const pack=validatePack(await readJSON(path.join(base,config.pack)));
  invariant(digest(pack)===config.packDigest,'Design pack drift: review changes and explicitly run pin before continuing');
  const memory=validateMemory(await readJSON(path.join(base,'memory.json')));
  return {config,pack,memory,base};
}

export async function remember(project, decision) {
  const {memory,base}=await loadProject(project);
  const record={id:randomUUID(),scope:decision.scope??'project',target:decision.target,status:decision.accept?'accepted':'proposed',rule:decision.rule,reason:decision.reason,createdAt:new Date().toISOString(),...(decision.supersedes?{supersedes:decision.supersedes}:{})};
  const next={...memory,decisions:[...memory.decisions,record]}; validateMemory(next);
  await regularFile(path.join(base,'memory.json'));
  await writeFile(path.join(base,'memory.json'),JSON.stringify(next,null,2)+'\n'); return record;
}

export async function connectReact(project,ui){
  await loadProject(project);
  const connection=await reactConnection(project,ui);
  const target=await safeDestination(project,'.design-harness/react.json');
  await writeNew(target,JSON.stringify(connection,null,2)+'\n');
  return {written:target,ui:connection.ui,inventory:connection.inventory,verification:'declared-context-only',next:'Regenerate your brief. Inspect installed APIs, typecheck and render in the consuming application.'};
}
export async function brief(project, contract, options={}) {const {pack,memory}=await loadProject(project);const connection=await loadReactConnection(project);return composeBrief(pack,contract,memory,options)+(connection?'\n'+composeReactContext(connection):'');}
export async function checkProject(project, cssFiles=[]) {
  const {pack}=await loadProject(project);
  const findings=await verifySources(pack,project);
  try{await loadReactConnection(project);}catch(error){findings.push({severity:'error',code:'react-connection',message:error.message});}
  for(const file of cssFiles) findings.push(...checkCSS(pack,await readFile(file,'utf8'),file));
  return {status:findings.some(x=>x.severity==='error')?'fail':'pass',findings,renderedVerification:'not-run'};
}

export async function setupProject(project, bundleRoot, {template='project',client='both',packPath}={}) {
  invariant(['discovery','invoice','project'].includes(template),'Template must be discovery, invoice, or project');
  const source=packPath??path.join(bundleRoot,'packs/studio/pack.json');
  const original=validatePack(await readJSON(source));
  const id=path.basename(path.resolve(project)).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^[^a-z]+|-+$/g,'')||'my-app';
  const contract=validateContract({...await readJSON(path.join(bundleRoot,`examples/${template}.screen.json`)),project:id,restraint:starterRestraint(template)});
  composeBrief(original,contract); // Verify template compatibility before touching the project.
  const result=await initialize(project,source,bundleRoot,client);
  const screenPath=path.join(project,'.design-harness/screens',`${template}.json`);
  await writeNew(screenPath,JSON.stringify(contract,null,2)+'\n');
  const output=await brief(project,contract,{compact:true});
  const briefPath=path.join(project,'.design-harness/START_HERE.md');
  await writeNew(briefPath,output);
  const configPath=path.join(project,'.design-harness/config.json');
  const config=await readJSON(configPath);config.starterDigest=digest(output);config.projectId=id;config.defaultScreen=`screens/${template}.json`;
  await writeFile(configPath,JSON.stringify(config,null,2)+'\n');
  return {...result,projectId:id,screen:screenPath,brief:briefPath,next:'Open this project in your coding agent and ask it to build from .design-harness/START_HERE.md. Then render and review the result.'};
}

export async function readScreen(project, requested) {
  const {base,config}=await loadProject(project);
  if(requested && (requested.includes('/')||requested.endsWith('.json')))return validateContract(await readJSON(path.resolve(requested)));
  const relative=requested?`screens/${requested}.json`:config.defaultScreen;
  invariant(typeof relative==='string'&&/^screens\/[a-z][a-z0-9.-]*\.json$/.test(relative),'Run setup or supply an explicit screen.json path');
  return validateContract(await readJSON(path.join(base,relative)));
}

async function inspectStarter(project,config) {
  const file=await safeDestination(project,'.design-harness/START_HERE.md');
  const output=await brief(project,await readScreen(project),{compact:true});
  const saved=await regularFile(file)?await readFile(file,'utf8'):null;
  const status=saved===null?'missing':saved===output?'current':
    digest(saved)===config.starterDigest?'stale':'untracked';
  return {file,output,status};
}

export async function refreshStarter(project) {
  const {config}=await loadProject(project);
  invariant(config.defaultScreen,'Refresh requires a screen selected by setup');
  const configPath=await safeDestination(project,'.design-harness/config.json');
  await regularFile(configPath);
  const {file,output,status}=await inspectStarter(project,config);
  invariant(status!=='untracked','START_HERE.md was edited or predates tracking. Move it aside before refresh, or use brief --compact --out new.md to compare.');
  if(status==='missing')await writeNew(file,output);
  if(status==='stale')await writeFile(file,output);
  if(config.starterDigest!==digest(output)){
    config.starterDigest=digest(output);
    await writeFile(configPath,JSON.stringify(config,null,2)+'\n');
  }
  return {brief:file,updated:status!=='current'};
}

export async function doctor(project) {
  const {config,pack,base}=await loadProject(project);
  const result=await checkProject(project);
  const instructionFiles=config.client==='both'?['AGENTS.md','CLAUDE.md']:[config.client==='claude'?'CLAUDE.md':'AGENTS.md'];
  for(const file of instructionFiles){const content=await readFile(path.join(project,file),'utf8').catch(()=> '');if(!content.includes(markerStart)||!validMarkers(content)||!content.includes('.design-harness/WORKFLOW.md'))result.findings.push({severity:'error',code:'missing-instructions',message:`${file} is missing its workflow instructions`});}
  for(const file of ['WORKFLOW.md','DESIGN_RULES.md','references/functional-minimalism.md']){if(!await regularFile(path.join(base,file)))result.findings.push({severity:'error',code:'missing-workflow',message:`Missing workflow context: ${file}`});}
  if(config.defaultScreen){
    try{
      const contract=await readScreen(project);
      composeBrief(pack,contract);
      if(!result.findings.some(f=>f.code==='react-connection')){
        const {status}=await inspectStarter(project,config);
        if(status==='missing')result.findings.push({severity:'error',code:'missing-starter',message:'Run refresh to restore START_HERE.md.'});
        if(status==='stale')result.findings.push({severity:'warning',code:'stale-starter',message:'Run refresh to update START_HERE.md before building.'});
        if(status==='untracked')result.findings.push({severity:'warning',code:'untracked-starter',message:'START_HERE.md differs from the current brief. Compare with brief --compact before replacing it.'});
      }
    }catch(error){result.findings.push({severity:'error',code:'invalid-screen',message:error.message});}
  }
  else result.findings.push({severity:'warning',code:'no-screen',message:'No first-screen contract is selected. Use setup on a new project or add a contract.'});
  result.status=result.findings.some(f=>f.severity==='error')?'fail':'pass';
  return {...result,pack:`${pack.id}@${pack.version}`,client:config.client,instructionFiles,projectId:config.projectId??null,agentLoadedInstructions:'not-observable',renderedVerification:'not-run'};
}
