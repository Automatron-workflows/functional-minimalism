import path from 'node:path';
import {readdir,readFile,stat} from 'node:fs/promises';
import {inspectReact} from './react-node.mjs';
import {validatePack,resolveTokens,invariant} from './core.mjs';

const ignored=new Set(['node_modules','vendor','build','out','dist','coverage','artifacts','target']);
function infer(name,value){
 if(/^var\(--[\w-]+\)$/.test(value))return {value:'{'+value.slice(6,-1)+'}'};
 const type=/^(#|transparent|currentColor)/.test(value)?'color':
   /(?:ms|s)$/.test(value)&&/^\d/.test(value)?'duration':
   /font|family/.test(name)&&!/\d(?:px|rem|em)$/.test(value)&&!Number.isFinite(+value)?'font':
   /^-?\d+(\.\d+)?$/.test(value)&&value!=='0'?'number':'dimension';
 return {type,value:type==='number'?Number(value):value};
}

// Inventory only. Never import or execute project code.
export async function inspectSystem(project){
 const tokens=new Map(),components=new Map(),references=[],issues=[],files=[];
 async function walk(dir){
  const entries=await readdir(path.join(project,dir),{withFileTypes:true});
  for(const entry of entries.sort((a,b)=>a.name.localeCompare(b.name))){
   if(entry.name.startsWith('.')||ignored.has(entry.name)||entry.isSymbolicLink())continue;
   const file=path.posix.join(dir,entry.name);
   if(entry.isDirectory()){await walk(file);continue;}
   if(!entry.isFile()||/\.(test|spec|stories)\.[cm]?[jt]sx?$/i.test(file))continue;
   if(/(^|\/)(design[^/]*|brand[^/]*|styleguide[^/]*)\.md$|^references\/.*\.md$/i.test(file))references.push(file);
   if(!/(\.css|tokens\.json|\.[cm]?[jt]sx?|^package\.json)$/i.test(file))continue;
   const absolute=path.join(project,file);
   if((await stat(absolute)).size>1048576){issues.push(`Skipped large file ${file}`);continue;}
   files.push(file);
   const source=await readFile(absolute,'utf8');
   function add(map,key,value){
    if(!map.has(key))map.set(key,[]);
    map.get(key).push({file,...value});
   }
   if(file.endsWith('.css')){
    for(const [,key,value] of source.replace(/\/\*[\s\S]*?\*\//g,'').matchAll(/--([\w-]+)\s*:\s*([^;{}]+)(?=;|})/g))
     add(tokens,key,infer(key,value.trim()));
   }else if(file.endsWith('tokens.json')){
    try{
     const json=JSON.parse(source);
     for(const [key,t] of Object.entries(json.tokens??json))add(tokens,key,{type:t?.type,value:t?.value});
    }catch{issues.push(`Invalid token map in ${file}`);}
   }else if(!file.endsWith('.json')){
    for(const [,kind,name] of source.matchAll(/^\s*export\s+(?:async\s+)?(function|class|const)\s+([A-Z][a-zA-Z0-9]*)\b/gm)){
     if(kind==='const'&&!/[a-z]/.test(name))continue;
     add(components,name,{});
    }
   }
  }
 }
 await walk('');
 const selected=Object.create(null),sources=Object.create(null);
 for(const [key,rows] of tokens){
  const {type,value}=rows[0];
  if(rows.some(t=>t.type!==type||t.value!==value)){issues.push(`Conflicting token ${key} in ${rows.map(t=>t.file).join(', ')}`);continue;}
  selected[key]={type,value};sources[key]=rows.map(t=>t.file);
 }
 // A.b and a-b would both emit --a-b. Avoid choosing either mapping silently.
 const cssNames=new Map();
 for(const key of Object.keys(selected)){
  const css=key.replaceAll('.','-');
  if(!cssNames.has(css))cssNames.set(css,[]);
  cssNames.get(css).push(key);
 }
 for(const [css,keys] of cssNames)if(keys.length>1){
  issues.push(`Conflicting CSS name --${css} for ${keys.join(', ')} in ${keys.flatMap(key=>sources[key]).join(', ')}`);
  for(const key of keys){delete selected[key];delete sources[key];}
 }
 // Resolve CSS aliases only after seeing all declarations.
 for(let i=0;i<tokens.size;i++){
  let changed=false;
  for(const t of Object.values(selected))if(!t.type&&/^\{.+\}$/.test(t.value)){
   const target=selected[t.value.slice(1,-1)];
   if(target?.type){t.type=target.type;changed=true;}
  }
  if(!changed)break;
 }
 for(const key of Object.keys(selected)){
  const subset=Object.create(null);
  let k=key;
  while(k&&selected[k]&&!subset[k]){
   subset[k]=selected[k];k=String(selected[k].value).match(/^\{(.+)\}$/)?.[1];
   if(!k)break;
  }
  try{resolveTokens(subset);}catch{issues.push(`Unsupported token ${key} in ${sources[key]}`);delete selected[key];delete sources[key];}
 }
 const exports=[];
 for(const [name,rows] of components){
  if(rows.length!==1){issues.push(`Ambiguous export ${name} in ${rows.map(t=>t.file).join(', ')}`);continue;}
  exports.push({name,source:rows[0].file,export:name});
 }
 const react=files.includes('package.json')?(await inspectReact(project)).inventory:null;
 return {references,react,issues,tokenSources:sources,candidates:{tokens:selected,components:exports}};
}

export function proposePack(project,report){
 const {tokens,components}=report.candidates;
 invariant(Object.keys(tokens).length&&components.length,'Need supported tokens and named component exports. Inspect the project and supply missing mappings manually.');
 const id='local-'+path.basename(project).toLowerCase().replace(/[^a-z0-9]+/g,'-');
 return validatePack({schema:'design-harness.pack/1',id,name:path.basename(project)||'Local system',version:'1.0.0',
  source:{kind:'repository',reference:'.',proposal:true,tokenSources:report.tokenSources,references:report.references,
   review:['Check inferred types, component identity, default variants and states before acceptance.',...report.issues]},
  tokens,principles:['Follow the local typography, spacing, components and approved references.'],
  components:components.map(c=>({...c,variants:['default'],states:['ready'],rules:['Check the original export and supported props before use.']}))});
}
