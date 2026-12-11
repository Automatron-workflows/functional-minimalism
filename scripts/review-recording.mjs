import {localReviewer} from './vision-mlx.mjs';
// Inspect an earlier recording independently. Never promote it into benchmark data.
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {comparisonGallery,findingsFor,reviewSizes} from '../src/self-review.mjs';
import {designTasks} from '../src/benchmark.mjs';
import {reviewDesign} from '../src/judgment.mjs';
import {visionReviewer} from '../src/vision.mjs';
import {renderChecks} from './review-render.mjs';

const [task='eclipse',id='qwen3-4b',root='artifacts/recording-review']=process.argv.slice(2);
const read=name=>JSON.parse(readFileSync('demo/'+name+'.json'));
const run=comparisonGallery(task,read('reviewed'),read('freeform'),id).runs.find(r=>r.model.id===id);
if(!run)throw Error('Unknown recording');
const {before,after}=run.conditions;
if(['user','model','seed','revision','temperature','maxTokens','repetitionPenalty'].some(k=>before[k]!==after[k]))throw Error('Unmatched recording');
const dir=join(root,id,task);
mkdirSync(dir,{recursive:true});
const rows=[before,after].map(({checks,pixels,...row})=>row);
await renderChecks(rows,dir,designTasks);
const entries=rows.map(r=>({candidate:r.raw,model:r.model,frames:r.frames,functional:!findingsFor(r).length,defects:findingsFor(r)}));
const contract={goal:designTasks[task].prompt,viewports:reviewSizes.map(([width])=>width),states:['ready','open'],project:'demo'};
const evidence=entries.map(({frames,candidate,model,defects})=>({model,defects,digest:createHash('sha256').update(candidate).digest('hex'),
 screens:frames.map(({width,state,image})=>({width,state,hash:createHash('sha256').update(image).digest('hex')}))}));
writeFileSync(join(dir,'inputs.json'),JSON.stringify({contract,entries,task}));
console.log(task,entries.map(e=>e.defects));
if(process.env.VISION_MLX||process.env.VISION_ENDPOINT){
 const replies=[];
 const reviewer=process.env.VISION_MLX?await localReviewer(process.env.VISION_MLX,raw=>{
  replies.push(raw);
  writeFileSync(join(dir,'replies.json'),JSON.stringify(replies,null,2));
 }):visionReviewer({endpoint:process.env.VISION_ENDPOINT,model:process.env.VISION_MODEL,key:process.env.VISION_KEY,shareScreenshots:process.argv.includes('--share-screenshots')});
 const {candidate,...result}=await reviewDesign({contract,original:entries[0],candidate:entries[1],brand:task,reviewer});
 writeFileSync(join(dir,'verdict.json'),JSON.stringify({evidence,result},null,2));
 console.log(result.decision,result.reason);
}
