import {spawnSync} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {pairedIds,matchedRequest,matchedPlan} from '../src/directions.mjs';
import {trialSeeds} from '../src/experiment.mjs';

const folder=process.argv[2];
if(!folder)throw Error('Supply a weights directory');
const read=async name=>JSON.parse(await readFile('demo/'+name+'.json','utf8'));
const {models}=await read('experiment');
const invoice=(await read('presets')).presets[0].prompt;
const out='artifacts/paired-'+Date.now();
await mkdir(out,{recursive:true});
console.log(out);
const jobs=[],runs=[];
for(const product of pairedIds)for(const [i,seed] of trialSeeds.entries()){
 for(const mode of (i%2?['after','before']:['before','after'])){
  jobs.push({product,seed,mode,...matchedRequest(product,seed,mode,invoice)});
 }
}
for(const model of models){
 const file=out+'/'+model.id+'.jsonl';
 const result=spawnSync(process.env.PYTHON??'python3',['scripts/compose-mlx.py',path.resolve(folder,path.basename(model.repository)),file],{
  input:JSON.stringify(jobs),stdio:['pipe','inherit','inherit'],env:{...process.env,HF_HUB_OFFLINE:'1'}
 });
 if(result.status!==0)throw Error('Interrupted generation for '+model.label);
 const replies=(await readFile(file,'utf8')).trim().split('\n').map(line=>JSON.parse(line));
 if(replies.length!==jobs.length)throw Error('Missing output');
 for(const [i,reply] of replies.entries()){
  const {product,mode,seed}=jobs[i];
  matchedPlan(product,reply.raw);
  runs.push({model:model.id,product,mode,seed,...reply});
 }
}
await writeFile(out+'/pairs.json',JSON.stringify({schema:'functional-minimalism.pairs/1',createdAt:new Date().toISOString().slice(0,10),
 runtime:'mlx-lm 0.32.2',temperature:0.75,models,prompts:jobs,runs},null,2)+'\n');
