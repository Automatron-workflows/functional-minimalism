import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {renderChecks} from './review-render.mjs';
import {reviewDesign} from '../src/judgment.mjs';
import {visionReviewer} from '../src/vision.mjs';
import {designTasks,trialBatch,benchmarkSeeds} from '../src/benchmark.mjs';
import {reviewSizes,findingsFor} from '../src/self-review.mjs';

const root=process.argv[2]??'artifacts/v3';
const read=file=>JSON.parse(readFileSync(file,'utf8'));
const reviewer=process.env.VISION_ENDPOINT?visionReviewer({endpoint:process.env.VISION_ENDPOINT,model:process.env.VISION_MODEL,key:process.env.VISION_KEY,shareScreenshots:process.argv.includes('--share-screenshots')}):null;
const gallery={createdAt:new Date().toISOString(),models:[],runs:[]};
for(const model of read('examples/benchmark-models.json')){
 for(const seed of benchmarkSeeds)for(const [task,spec] of Object.entries(designTasks)){
  const base=join(root,model.repository.split('/')[1],model.revision,task+'-'+seed);
  if(!existsSync(base+'.json'))continue;
  const rows=read(base+'.json').sort((a,b)=>a.variant-b.variant);
  const expected=trialBatch({id:model.repository,sha:model.revision},seed,[task]);
  if(rows.length!==4||rows.some((r,i)=>Object.entries(expected[i]).some(([k,v])=>v!==r[k])||!r.raw))throw Error('Unmatched pair '+base);
  for(let i=1;i<=3;i++){
   const path=base+'.repair'+i+'.json';
   if(!existsSync(path))continue;
   const r=read(path),source=expected[r.direction];
   if(!source||!r.direction||!r.raw||!rows.some(p=>p.pass===r.parent&&p.variant>0)||r.repair!==i||
    rows.length!==r.variant||r.variant!==3+i||r.pass!=='repair'+i||!r.system.startsWith(source.system)||
    Object.keys(source).some(k=>!['system','variant','pass'].includes(k)&&r[k]!==source[k]))throw Error('Unmatched revision');
   rows.push(r);
  }
  const file=base+'.review.json';
  if(!existsSync(file)||read(file).length!==rows.length||process.argv.includes('--refresh')||reviewer){
   await renderChecks(rows,join(dirname(base),'renders-'+seed),designTasks);
   const entry=row=>({candidate:row.raw,model:row.model,frames:row.frames,functional:findingsFor(row).length===0,defects:findingsFor(row)});
   const contract={goal:spec.prompt,viewports:reviewSizes.map(([width])=>width),states:['ready','open'],project:'demo'};
   const original=entry(rows[0]);
   let best=original;
   for(const row of rows.slice(1)){
    const review=against=>reviewDesign({original:against,candidate:entry(row),contract,brand:task,reviewer});
    const result=await review(original);
    const {candidate,...verdict}=result;
    row.verdict=verdict;
    if(verdict.decision==='approve'){
     if(best!==original){
      const {candidate:ignored,...comparison}=await review(best);
      row.comparison=comparison;
      if(comparison.decision!=='approve')continue;
     }
     best={...entry(row),approved:true};
    }
   }
   for(const row of rows){delete row.frames;row.selected=best.approved===true&&row.raw===best.candidate&&row.variant!==0;}
   writeFileSync(file,JSON.stringify(rows,null,2)+'\n');
  }
  const reviewed=read(file);
  if(reviewed.length!==rows.length||reviewed.some((r,i)=>Object.entries(rows[i]).some(([k,v])=>typeof v!=='object'&&r[k]!==v)))throw Error('Stale render evidence');
  console.log(model.label,task,seed,reviewed.map(r=>findingsFor(r).length),reviewed.some(r=>r.selected)?'approved':'hold');
  if(seed===benchmarkSeeds[0]&&['record','rail','eclipse'].includes(task)){
   if(!gallery.models.includes(model))gallery.models.push(model);
   gallery.runs.push(...reviewed);
  }
 }
}
if(process.argv.includes('--gallery')){
 for(const model of gallery.models)if(gallery.runs.filter(r=>r.model===model.repository&&!r.repair).length!==12)throw Error('Incomplete gallery');
 writeFileSync('demo/explorations.json',JSON.stringify(gallery,null,2)+'\n');
}
