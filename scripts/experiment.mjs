import {spawnSync} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {products,scopedRequest,trialRequest,trialModes,trialSeeds,decodePlan} from '../src/experiment.mjs';
const folder=process.argv[2];
if(!folder)throw Error('Supply a local MLX weights directory');
const source=JSON.parse(await readFile('demo/trials.json','utf8'));
const out='artifacts/experiment-'+Date.now();
await mkdir(out,{recursive:true});
console.log(out);
const jobs=[];
const scoped=process.argv.includes('--scoped');
for(const product of Object.keys(products))for(const [i,seed] of trialSeeds.entries()){
 if(scoped){jobs.push({product,mode:'scoped',seed,...scopedRequest(product)});continue;}
 for(let j=0;j<3;j++){
  const mode=trialModes[(j+i)%3];
  jobs.push({product,mode,seed,...trialRequest(product,mode)});
 }
}
const runs=[];
for(const {model} of source.runs){
 const file=out+'/'+model.id+'.jsonl';
 const result=spawnSync(process.env.PYTHON??'python3',['scripts/compose-mlx.py',path.resolve(folder,path.basename(model.repository)),file],{
  input:JSON.stringify(jobs),stdio:['pipe','inherit','inherit'],env:{...process.env,HF_HUB_OFFLINE:'1'}
 });
 if(result.status!==0)throw Error('Generation interrupted for '+model.label);
 const replies=(await readFile(file,'utf8')).trim().split('\n').map(line=>JSON.parse(line));
 if(replies.length!==jobs.length)throw Error('Missing output');
 for(const [i,reply] of replies.entries()){
  const {product,mode,seed}=jobs[i];
  decodePlan(mode,reply.raw);
  runs.push({model:model.id,product,mode,seed,...reply});
 }
}
await writeFile(out+'/experiment.json',JSON.stringify({schema:'functional-minimalism.experiment/1',createdAt:new Date().toISOString().slice(0,10),
 runtime:'mlx-lm 0.32.2',temperature:0.75,
 prompts:jobs.filter(j=>j.seed===trialSeeds[0]).map(({product,mode,system,user})=>({product,mode,system,user})),
 models:source.runs.map(r=>r.model),runs},null,2)+'\n');
