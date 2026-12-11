// Attach only to the exact recording whose HTML and frames were inspected.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {reviewDesign} from '../src/judgment.mjs';
import {comparisonGallery,findingsFor} from '../src/self-review.mjs';

const [task,id,root='artifacts/recording-review']=process.argv.slice(2);
const read=file=>JSON.parse(readFileSync(file,'utf8'));
const sha=value=>createHash('sha256').update(value).digest('hex');
const data=read('demo/reviewed.json');
const recordings=comparisonGallery(task,data,read('demo/freeform.json'),id);
const {before,after}=recordings.runs.find(run=>run.model.id===id&&run.tested).conditions;
const dir=join(root,id,task);
const {entries,contract}=read(join(dir,'inputs.json'));
const {evidence,result}=read(join(dir,'verdict.json'));
for(const [i,row] of [before,after].entries()){
 const entry=entries[i],proof=evidence[i];
 if(entry.model!==row.model||entry.candidate!==row.raw||sha(row.raw)!==proof.digest||
    entry.frames.length!==proof.screens.length||entry.frames.some((frame,j)=>{
     const screen=proof.screens[j];
     return frame.width!==screen.width||frame.state!==screen.state||sha(frame.image)!==screen.hash;
    }))throw Error('Recording or screen changed');
}
if(result.evidence.length!==2||findingsFor(after).length||entries[1].defects.length)throw Error('Incomplete review');
let cursor=0;
const reviewer={id:result.evidence[0].reviewer,review(){
 const item=result.evidence[cursor++];
 if(item.reviewer!==reviewer.id||item.slot!==(cursor===1?'B':'A'))throw Error('Unmatched reviewer order');
 return item.result;
}};
const {candidate,...verified}=await reviewDesign({contract,original:entries[0],candidate:entries[1],reviewer,brand:task});
if(verified.decision!==result.decision||verified.evidence.length!==2)throw Error('Judgment could not be reproduced');
const target=data.runs.find(r=>['model','revision','seed','pass','round','task','raw'].every(k=>r[k]===after[k]));
// A later interaction audit can veto a visual win. It cannot promote a rejected design.
const latest=process.argv[5]?read(join(process.argv[5],id,task,'inputs.json')):null;
if(latest&&latest.entries.some((entry,i)=>entry.candidate!==entries[i].candidate||entry.model!==entries[i].model))throw Error('Unmatched interaction evidence');
const functionalDefects=latest?.entries[1].defects??entries[1].defects;
target.independent={evidence,verdict:verified,functionalDefects};
writeFileSync('demo/reviewed.json',JSON.stringify(data,null,2)+'\n');
