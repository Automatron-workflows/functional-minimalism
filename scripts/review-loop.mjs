import {existsSync,readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {renderChecks} from './review-render.mjs';
import {visualRequest,polishRequest,outcomes,repairRequest,findingsFor,selectRevision,compareOriginal} from '../src/self-review.mjs';
import {basename,dirname} from 'node:path';

const read=file=>JSON.parse(readFileSync(file,'utf8'));
const save=(file,value)=>writeFileSync(file,JSON.stringify(value,null,2)+'\n');
const [folder]=process.argv.slice(2);
const runs=[];
const critiques=process.argv.find(arg=>arg.startsWith('--critique='));
const notes=critiques?read(critiques.slice('--critique='.length)):null;
for(const step of ['first','1','2','3','polish',...(notes?['visual']:[])]){
 const file=folder+'.'+step+'.json';
 const feedback=folder+'.feedback'+step+'.json';
 if(step!=='first'){
  const requests=step==='visual'
   ?Object.entries(notes).map(([task,findings])=>visualRequest(runs.find(r=>r.task===task&&r.round===4),findings))
   :Object.keys(outcomes).map(task=>(step==='polish'?polishRequest:repairRequest)(runs.filter(row=>row.task===task))).filter(Boolean);
  if(!requests.length)continue;
  save(feedback,requests);
 }
 if(!existsSync(file)){
  if(process.argv.includes('--inspect'))break;
  execFileSync(process.execPath,['scripts/review-trials.mjs',folder,file,...(step==='first'?[]:[feedback])],{stdio:'inherit'});
 }
 const rows=read(file);
 await renderChecks(rows,dirname(folder)+'/renders');
 for(const row of rows)console.log(basename(folder),row.task,row.pass,row.round??0,findingsFor(row).join(', ')||'pass');
 runs.push(...rows);
 save(folder+'.review.json',runs);
}
for(const task of Object.keys(outcomes)){
 const pair=runs.filter(r=>r.task===task),after=selectRevision(pair);
 console.log(task,after.round??0,compareOriginal(pair.find(r=>r.pass==='before'),after));
}
