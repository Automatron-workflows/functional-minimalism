import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
import {readJSON} from '../src/node.mjs';
import {parseLayoutChoices,layoutCandidates} from '../src/core.mjs';
import {studies,studyDraft,studySelection} from '../src/studies.mjs';

const [folder,id,onlyProduct]=process.argv.slice(2).filter(arg=>!arg.startsWith('--'));
const models=(await readJSON('demo/trials.json')).runs.map(run=>run.model).filter(model=>!id||model.id===id);
if(!folder||!models.length||(onlyProduct&&!Object.hasOwn(studies,onlyProduct)))throw Error('Supply a local weights folder and optionally one recorded model ID.');
const output=path.join('artifacts','studies-'+Date.now());
await mkdir(output,{recursive:true});
console.log(output);
let failed=false;
for(const model of models){
 const weights=path.resolve(folder,path.basename(model.repository));
 const invoke=(messages,recover=false)=>execFileSync(process.env.PYTHON??'python3',['scripts/infer-mlx.py',weights,...(recover?['--recover']:[])],{
  input:JSON.stringify(messages),encoding:'utf8',timeout:600000,env:{...process.env,HF_HUB_OFFLINE:'1'}
 });
 for(const [product,study] of Object.entries(studies)){
  if(onlyProduct&&product!==onlyProduct)continue;
  const file=path.join(output,model.id+'-'+product+'.json');
  console.log(model.label,product);
  const request=studyDraft(study);
  let draft,retry,incomplete=false;
  for(const mode of ['initial','repetition-penalty','inline']){
   if(mode==='inline')request.system='Build a single small responsive HTML page with visible labels and native controls. Use inline style attributes only. No CSS style blocks, pseudo-elements, scripts, external files or explanation. Return only HTML.';
   try{
    draft=invoke(request,mode!=='initial');
    if(mode!=='initial')retry=mode;
    break;
   }catch(error){
    if(!error.stderr?.includes('Generation did not finish'))throw error;
    await writeFile(file+'.'+mode+'.incomplete',error.stdout);
    console.log('Draft exceeded token limit',mode);
    if(mode==='inline'){
     // Keep the truncated output as evidence. It is never a completed draft.
     draft=error.stdout;
     incomplete=true;
     retry=mode;
    }
   }
  }
  if(!draft){failed=true;continue;}
  await writeFile(file,JSON.stringify({model,product,draft,retry,incomplete},null,2));
  const messages=studySelection(study,draft);
  let choice,rejectedChoice;
  if(incomplete){
   choice=invoke({...messages,layouts:layoutCandidates(study.choices)});
  }else try{
   choice=invoke(messages);
   parseLayoutChoices(choice,study.choices);
  }catch(error){
   if(choice===undefined&&!error.stderr?.includes('Generation did not finish'))throw error;
   rejectedChoice=choice??error.stdout;
   choice=invoke({...messages,layouts:layoutCandidates(study.choices)});
  }
  await writeFile(file,JSON.stringify({model,product,draft,choice,rejectedChoice,retry,incomplete},null,2));
  console.log(choice.slice(0,240));
  parseLayoutChoices(choice,study.choices);
 }
}
if(failed)process.exitCode=1;
