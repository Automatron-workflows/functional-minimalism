import {spawnSync} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {visualFamilies,explorationJob,matchedPlan} from '../src/directions.mjs';
import {remainingDirections} from '../src/core.mjs';
import {trialSeeds} from '../src/experiment.mjs';
const [folder,only]=process.argv.slice(2);
if(!folder)throw Error('Supply a model directory');
const {models}=JSON.parse(await readFile('demo/experiment.json','utf8'));
const out='artifacts/explore-'+Date.now();
await mkdir(out,{recursive:true});
console.log(out);
const jobs=Object.keys(visualFamilies).flatMap(id=>trialSeeds.map(seed=>explorationJob(id,seed)));
const runs=[];
for(const model of models.filter(m=>!only||m.id===only)){
 const file=out+'/'+model.id+'.jsonl';
 const result=spawnSync(process.env.PYTHON??'python3',['scripts/compose-mlx.py',path.resolve(folder,path.basename(model.repository)),file],{
  input:JSON.stringify(jobs),stdio:['pipe','inherit','inherit'],env:{...process.env,HF_HUB_OFFLINE:'1'}
 });
 if(result.status!==0)throw Error('Generation interrupted');
 const replies=(await readFile(file,'utf8')).trim().split('\n').map(line=>JSON.parse(line));
 if(replies.length!==jobs.length)throw Error('Missing output');
 const history={};
 for(const [i,reply] of replies.entries()){
  const {product,mode,seed,fields,user,system}=jobs[i];
  const used=history[product]??=[];
  const layout=remainingDirections(fields.layout,used);
  const plan=matchedPlan(product,reply.raw);
  if(!layout.includes(plan.layout)||reply.user!==user+'\n'+JSON.stringify({...fields,layout}))throw Error('Invalid exploration');
  used.push(plan.layout);
  runs.push({model:model.id,product,mode,seed,system,...reply});
 }
}
if(!runs.length)throw Error('Unknown model');
await writeFile(out+'/explore.json',JSON.stringify(runs,null,2)+'\n');
