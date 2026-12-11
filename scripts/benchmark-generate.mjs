import {generationImageFiles} from '../src/design-references.mjs';
import {checkpoint} from './benchmark-checkpoint.mjs';
import {openSync,closeSync,readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {basename,join} from 'node:path';
import {benchmarkSeeds,designTasks,trialBatch} from '../src/benchmark.mjs';

const [folder,dir,subset,seeds]=process.argv.slice(2);
const meta=await checkpoint(folder);
const tasks=subset?subset.split(','):Object.keys(designTasks);
const output=join(dir,basename(folder),meta.sha);
mkdirSync(output,{recursive:true});
for(const seed of seeds?seeds.split(',').map(Number):benchmarkSeeds){
 for(let i=0;i<tasks.length;i+=2){
  const jobs=trialBatch(meta,seed,tasks.slice(i,i+2));
  const pending=jobs.filter(job=>!existsSync(join(output,job.task+'-'+seed+'.json')));
  if(!pending.length)continue;
  const batch=join(output,'batch-'+seed+'-'+pending.map(j=>j.task).join('-')+'.json');
  if(!existsSync(batch)){
   const input=batch+'.requests';
   writeFileSync(input,JSON.stringify(pending));
   const fd=openSync(input,'r');
   let run;
   try{run=spawnSync(process.env.PYTHON??'python3',['scripts/review-mlx.py',folder,batch,JSON.stringify(pending.map(j=>j.recipe>=4?generationImageFiles(j.task,j.variant):[]))],{stdio:[fd,'inherit','inherit'],env:{...process.env,HF_HUB_OFFLINE:'1'}});}finally{closeSync(fd);}
   if(run.status!==0)throw run.error??Error('Model generation failed');
  }
  const rows=JSON.parse(readFileSync(batch));
  if(rows.length!==pending.length||rows.some((r,j)=>Object.entries(pending[j]).some(([k,v])=>r[k]!==v)))throw Error('Batch mismatch');
  for(const task of new Set(pending.map(row=>row.task)))writeFileSync(join(output,task+'-'+seed+'.json'),JSON.stringify(rows.filter(r=>r.task===task)),{flag:'wx'});
 }
}
