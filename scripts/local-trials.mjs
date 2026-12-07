// Run the three prompts against local MLX weights. Never overwrite shipped recordings.
import {execFile} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {readJSON} from '../src/node.mjs';
import {composeBrief,reductionRule} from '../src/core.mjs';
import {buildBaselineMessages,buildHarnessMessages,contentOnlyHTML,presetContext,sanitizeHTML} from '../src/lab.mjs';
import {buildCompositionMessages,renderAtelier} from '../src/atelier.mjs';

const folder=process.argv[2];
if(!folder)throw Error('Supply the directory containing the local MLX model folders.');
const manifest=await readJSON('demo/trials.json');
const preset=(await readJSON('demo/presets.json')).presets[0];
const long=process.argv.includes('--long')?await readJSON('demo/fixtures/long-invoice-trial.json'):null;
const fixture=long?.fixture??await readJSON(path.join('demo',preset.fixture));
const prompt=long?.prompt??preset.prompt;
const pack=await readJSON('packs/atelier/pack.json');
const contract=await readJSON(path.join('demo',preset.contract));
preset.referenceHTML=await readFile(path.join('demo',preset.reference),'utf8');
const request=prompt+'\n\nUse this fictional data exactly. Do not invent or change facts:\n```json\n'+JSON.stringify(fixture,null,2)+'\n```';
const output=path.join('artifacts','mlx-'+Date.now());
await mkdir(output,{recursive:true});

for(const {model} of manifest.runs){
  const directory=path.resolve(folder,path.basename(model.repository));
  const run=async (pass,messages)=>{
    console.log(model.label,pass);
    const reply=await new Promise((resolve,reject)=>{
      const child=execFile(process.env.PYTHON??'python3',['scripts/infer-mlx.py',directory],{
        env:{...process.env,HF_HUB_OFFLINE:'1'},timeout:600000
      },(err,stdout)=>err?reject(err):resolve(stdout));
      child.stdin.end(JSON.stringify(messages));
    });
    await writeFile(path.join(output,model.id+'-'+pass+'.txt'),reply);
    return reply;
  };
  const draft=await run('draft',buildBaselineMessages(request));
  const revision=long?undefined:await run('revision',buildHarnessMessages({
    prompt:request,beforeHTML:contentOnlyHTML(sanitizeHTML(draft)),
    // Preserve the original 5 December freeform comparison prompt.
    brief:composeBrief(pack,contract,undefined,{compact:true}).replace(reductionRule+'\n',''),guidance:preset.guidance,
    ...presetContext(preset.prompt,preset),outline:true
  }));
  const choice=await run('choice',buildCompositionMessages(prompt,draft));
  renderAtelier(choice,fixture,preset.referenceHTML);
  await writeFile(path.join(output,model.id+'.json'),JSON.stringify({model,draft,revision,choice},null,2));
}
console.log('Results saved in',output);
