import {readFileSync,writeFileSync} from 'node:fs';
import {comparisonGallery,outcomes} from '../src/self-review.mjs';

const models=[],runs=[];
const decisions=process.env.VISUAL_DECISIONS?JSON.parse(readFileSync(process.env.VISUAL_DECISIONS,'utf8')):{};
for(const file of process.argv.slice(2)){
 const rows=JSON.parse(readFileSync(file,'utf8'));
 const {model:repository,revision}=rows[0];
 const name=repository.split('/').at(-1).replace(/-(Instruct-)?(2507-)?4bit$/i,'');
 const label=name.replaceAll('-',' ');
 models.push({id:name.toLowerCase(),label,repository,revision});
 if(rows.some(row=>row.model!==repository||row.revision!==revision))throw Error('Mixed checkpoints');
 for(const row of rows){
  const reason=decisions[repository]?.[row.task];
  if(row.round===5&&reason)row.editorialReason=reason;
  if(row.pass==='repair'&&row.system.includes('Keep exactly these facts visible once:'))row.promptVersion=1;
 }
 runs.push(...rows);
}
if(!models.length||new Set(models.map(model=>model.id)).size!==models.length)throw Error('Supply distinct review files');
const records={createdAt:new Date().toISOString(),models,runs};
for(const task of Object.keys(outcomes)){
 const gallery=comparisonGallery(task,records,{models:[],runs:[]});
 for(const run of gallery.runs)console.log(run.model.label,task,run.recommended,run.comparison);
}
writeFileSync('demo/reviewed.json',JSON.stringify(records,null,2)+'\n');
