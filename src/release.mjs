import {benchmarkSeeds,designTasks,trialBatch} from './benchmark.mjs';
import {findingsFor} from './self-review.mjs';
import {visualDimensions,sameGenerator,validRating,clears} from './judgment.mjs';
export const evaluationTasks=['hotel','project'];
export const pairID=row=>[row.model,row.revision,row.task,row.seed].join(':');

function clearVerdict(row){
 const reviews=row.verdict?.evidence;
 if(!row.raw?.trim()||row.finish!=='stop'||findingsFor(row).length||row.verdict?.decision!=='approve'||
  reviews?.length!==2||new Set(reviews.map(e=>e.slot)).size!==2)return false;
 if(![320,390,1280].every(w=>[row.pixels?.[w],row.openPixels?.[w]].every(hash=>/^[a-f0-9]{64}$/.test(hash))&&row.pixels[w]!==row.openPixels[w]))return false;
 return reviews.every(({reviewer,result,slot})=>{
  const grade=result?.[slot],other=result?.[slot==='A'?'B':'A'];
  if(!reviewer||sameGenerator(reviewer,row.model)||reviewer!==reviews[0].reviewer||
   !['A','B'].includes(slot)||result?.preference!==slot||!clears(grade)||!result.reason?.trim())return false;
  return row.variant===0||validRating(other)&&visualDimensions.every(d=>grade[d]>=other[d])&&visualDimensions.some(d=>grade[d]>other[d]);
 });
}
export function heldOutCandidate(batch){
 if(!evaluationTasks.includes(batch[0]?.task))return;
 return batch.find(r=>r.selected)??batch.find(r=>r.variant>0&&r.verdict?.evidence?.length===2);
}
export function releaseReport(models,batches,ratings=[]){
 const expected=new Set(models.flatMap(model=>Object.keys(designTasks).flatMap(task=>benchmarkSeeds.map(seed=>
  pairID({model:model.repository,revision:model.revision,task,seed})))));
 const measured=new Map(),seen=new Set(),ratedPairs=new Set();
 const byModel=Object.fromEntries(models.map(m=>[m.repository,{trials:0,documents:0,approved:0,retained:0,rescues:0,failed:0,truncated:0}]));
 let repairsImproved=0,repairsUnchanged=0,repairsWorse=0;
 let documents=0,revisions=0,truncated=0,approved=0,unsafe=0,failures=0,unchanged=0,rescued=0,retained=0;
 for(const batch of batches){
  const original=batch.find(r=>r.variant===0),id=pairID(original);
  if(batch.length>7||batch.some((r,i)=>r.variant!==i||i>=4&&r.repair!==i-3)||!expected.has(id)||measured.has(id)||![0,1,2,3].every(n=>batch.filter(r=>r.variant===n&&!r.repair).length===1)||
   batch.some(r=>pairID(r)!==id||['user','temperature','maxTokens','repetitionPenalty'].some(k=>r[k]!==original[k])))throw Error('Invalid matched experiment');
  const request=trialBatch({id:original.model,sha:original.revision},original.seed,[original.task],original.recipe??1);
  if(request.some((job,i)=>Object.entries(job).some(([key,value])=>batch[i][key]!==value))||
   batch.some(r=>!r.raw?.trim()||!r.system?.trim()||!['stop','length'].includes(r.finish)))throw Error('Incomplete trial provenance');
  const selected=batch.filter(r=>r.selected);
  if(selected.length>1)throw Error('Ambiguous decision');
  const winner=selected[0],summary=byModel[original.model];
  summary.trials++;summary.documents+=batch.length;
  for(const row of batch){
   if(row.finish!=='stop')summary.truncated++;
   if(findingsFor(row).length)summary.failed++;
   if(row.repair){
    const prior=batch.find(p=>p.variant<row.variant&&p.pass===row.parent);
    if(!prior||prior.variant===0||row.previousDraft&&row.previousDraft!==prior.raw)throw Error('Unknown repair source');
    const delta=findingsFor(row).length-findingsFor(prior).length;
    if(delta<0)repairsImproved++;else if(delta===0)repairsUnchanged++;else repairsWorse++;
   }
  }
  if(winner){
   const same=winner.raw===original.raw||[320,390,1280].every(w=>winner.pixels?.[w]===original.pixels?.[w]&&winner.openPixels?.[w]===original.openPixels?.[w]);
   if(winner.variant===0||same||!clearVerdict(winner))unsafe++;
   else {approved++;summary.approved++;}
  }
  if(batch.some(r=>r.rescue?.decision==='approve')){rescued++;summary.rescues++;}
  if(!winner&&original.approved){
   if(clearVerdict(original)){retained++;summary.retained++;}else unsafe++;
  }
  documents+=batch.length;
  revisions+=batch.filter(row=>row.repair).length;
  truncated+=batch.filter(row=>row.finish!=='stop').length;
  failures+=batch.filter(row=>findingsFor(row).length).length;
  unchanged+=Number(batch.slice(1).some(row=>[320,390,1280].every(w=>row.pixels?.[w]&&row.pixels[w]===original.pixels?.[w])));
  measured.set(id,{winner,batch});
 }
 let wins=0,losses=0,ties=0,neither=0,agree=0,heldOut=0;
 for(const rating of ratings){
  if(!rating.blind||!rating.human||!rating.rater||!['guided','original','tie','neither'].includes(rating.choice))continue;
  const pair=measured.get(rating.pair),key=JSON.stringify([rating.rater,rating.pair]);
  const row=pair&&heldOutCandidate(pair.batch);
  if(!row||row.pass!==rating.pass||seen.has(key)||!evaluationTasks.includes(row.task)||!row.verdict?.evidence?.length)continue;
  seen.add(key);
  const verdicts=row.verdict.evidence.map(e=>e.result.preference===e.slot?'guided':['tie','neither'].includes(e.result.preference)?e.result.preference:'original');
  if(verdicts.length!==2)continue;
  ratedPairs.add(rating.pair);heldOut++;
  if(verdicts.every(v=>v===rating.choice))agree++;
  if(rating.choice==='guided')wins++;
  else if(rating.choice==='original')losses++;
  else if(rating.choice==='tie')ties++;
  else neither++;
 }
 const preference=wins+losses?wins/(wins+losses):null,agreement=heldOut?agree/heldOut:null;
 const coverage=approved/expected.size;
 const instructions=[...new Set(batches.map(batch=>batch[0].recipe??1))];
 return {status:instructions.length===1&&expected.size>=11*Object.keys(designTasks).length*benchmarkSeeds.length&&measured.size===expected.size&&!unsafe&&coverage>=.7&&
  preference>=.8&&agreement>=.85&&ratedPairs.size>=24&&wins+losses>=24?'eligible':'blocked',
  instructions,expected:expected.size,completed:measured.size,missing:expected.size-measured.size,approved,unsafe,coverage,
  documents,revisions,truncated,retained,rescued,unresolved:measured.size-approved-retained,failedDocuments:failures,unchanged,
  repairFindings:{fewer:repairsImproved,sameCount:repairsUnchanged,more:repairsWorse},byModel,
  human:{heldOut,distinct:ratedPairs.size,wins,losses,ties,neither,preference,agreement}};
}
