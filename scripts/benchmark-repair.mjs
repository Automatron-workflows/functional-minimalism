import {generationImageFiles} from '../src/design-references.mjs';
import {checkpoint} from './benchmark-checkpoint.mjs';
import {openSync,closeSync,readFileSync,writeFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {join,basename} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {repairJob,designTasks,benchmarkSeeds} from '../src/benchmark.mjs';

const [folder,root='artifacts/v3',subset,seedArg='42']=process.argv.slice(2);
const read=file=>JSON.parse(readFileSync(file,'utf8'));
const meta=await checkpoint(folder),seed=Number(seedArg);
if(!benchmarkSeeds.includes(seed))throw Error('Unmatched checkpoint or seed');
const base=task=>join(root,basename(folder),meta.sha,task+'-'+seed);
const tasks=subset?subset.split(','):Object.keys(designTasks);
const run=(script,args,stdin='ignore')=>{
 const result=spawnSync(script,args,{stdio:[stdin,'inherit','inherit'],env:{...process.env,HF_HUB_OFFLINE:'1'}});
 if(result.status!==0)throw result.error??Error('Review stopped');
};
for(let i=0;i<=3;i++){
 run(process.execPath,['scripts/benchmark-review.mjs',root,...process.argv.slice(6).filter(a=>a==='--share-screenshots')]);
 const jobs=tasks.filter(t=>Object.hasOwn(designTasks,t)&&existsSync(base(t)+'.review.json')).map(t=>repairJob(read(base(t)+'.review.json'))).filter(Boolean);
 if(!jobs.length||i===3)break;
 for(let index=0;index<jobs.length;index+=3){
  const pending=jobs.slice(index,index+3);
  const dir=mkdtempSync(join(tmpdir(),'fm-repair-')),file=join(dir,'replies.json');
  try{
   const input=join(dir,'requests.json');
   writeFileSync(input,JSON.stringify(pending));
   const fd=openSync(input,'r');
   try{run(process.env.PYTHON??'python3',['scripts/review-mlx.py',folder,file,JSON.stringify(pending.map(j=>j.recipe>=4?generationImageFiles(j.task,j.variant):[]))],fd);}
   finally{closeSync(fd);}
   const rows=read(file);
   if(rows.length!==pending.length||rows.some((r,j)=>!r.raw||Object.entries(pending[j]).some(([k,v])=>r[k]!==v)))throw Error('Unmatched repair');
   for(const row of rows)writeFileSync(base(row.task)+'.'+row.pass+'.json',JSON.stringify(row),{flag:'wx'});
  }finally{rmSync(dir,{recursive:true,force:true});}
 }
}
