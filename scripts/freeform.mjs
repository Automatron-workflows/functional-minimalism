import {spawnSync} from 'node:child_process';
import {freeformMessages,freeformTasks} from '../src/freeform.mjs';
import {readFileSync} from 'node:fs';
import {basename} from 'node:path';
const [folder,out,...passes]=process.argv.slice(2);
if(!folder||!out||!passes.length)throw Error('Pass a model directory, new output file and pass names');
const meta=JSON.parse(readFileSync(folder+'.json','utf8'));
if(!meta.id.endsWith('/'+basename(folder))||!/^[a-f0-9]{40}$/.test(meta.sha))throw Error('Expected pinned checkpoint metadata');
const feedback=process.env.RENDER_REVIEW?JSON.parse(readFileSync(process.env.RENDER_REVIEW,'utf8')):null;
if(feedback&&(passes.length!==1||passes[0]!=='repair'))throw Error('Use a separate repair log');
const jobs=Object.entries(freeformTasks).filter(([task])=>!feedback||Object.hasOwn(feedback,task)).flatMap(([task,{prompt}],i)=>
 (i%2?[...passes].reverse():passes).map(pass=>({
  model:meta.id,revision:meta.sha,task,pass,seed:42,temperature:0.35,maxTokens:2400,repetitionPenalty:Number(process.env.REPETITION_PENALTY||1),findings:feedback?.[task],...freeformMessages(prompt,pass,feedback?.[task])
 })));
const run=spawnSync(process.env.PYTHON??'python3',['scripts/freeform-mlx.py',folder,out],{
 input:JSON.stringify(jobs),stdio:['pipe','inherit','inherit'],env:{...process.env,HF_HUB_OFFLINE:'1'}
});
if(run.status!==0)throw Error('Generation failed');
