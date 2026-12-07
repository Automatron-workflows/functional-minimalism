import {benchmarkSeeds,designTasks} from './benchmark.mjs';
import {findingsFor} from './self-review.mjs';
import {visualDimensions,sameGenerator} from './judgment.mjs';
export const evaluationTasks=['hotel','project'];
export const pairID=row=>[row.model,row.revision,row.task,row.seed].join(':');

function clearVerdict(row){
 const reviews=row.verdict?.evidence;
 return row.finish==='stop'&&!findingsFor(row).length&&row.verdict?.decision==='approve'&&
  reviews?.length===2&&new Set(reviews.map(e=>e.slot)).size===2&&reviews.every(({reviewer,result,slot})=>
   reviewer&&!sameGenerator(reviewer,row.model)&&reviewer===reviews[0].reviewer&&['A','B'].includes(slot)&&result.preference===slot&&result[slot].critical===false&&
   visualDimensions.every(d=>[4,5].includes(result[slot][d])&&result[slot][d]>=result[slot==='A'?'B':'A'][d]));
}
export function heldOutCandidate(batch){
 if(!evaluationTasks.includes(batch[0]?.task))return;
 return batch.find(r=>r.selected)??batch.find(r=>r.variant>0&&r.verdict?.evidence?.length===2);
}
export function releaseReport(models,batches,ratings=[]){
 const expected=new Set(models.flatMap(model=>Object.keys(designTasks).flatMap(task=>benchmarkSeeds.map(seed=>
  pairID({model:model.repository,revision:model.revision,task,seed})))));
 const measured=new Map(),seen=new Set(),ratedPairs=new Set();
 let approved=0,unsafe=0,failures=0,unchanged=0,rescued=0,retained=0;
 for(const batch of batches){
  const original=batch.find(r=>r.variant===0),id=pairID(original);
  if(batch.length>7||batch.some((r,i)=>r.variant!==i||i>=4&&r.repair!==i-3)||!expected.has(id)||measured.has(id)||![0,1,2,3].every(n=>batch.filter(r=>r.variant===n&&!r.repair).length===1)||
   batch.some(r=>pairID(r)!==id||['user','temperature','maxTokens','repetitionPenalty'].some(k=>r[k]!==original[k])))throw Error('Invalid matched experiment');
  const selected=batch.filter(r=>r.selected);
  if(selected.length>1)throw Error('Ambiguous decision');
  const winner=selected[0];
  if(winner){
   if(winner.variant===0||!clearVerdict(winner))unsafe++;
   else approved++;
  }
  if(batch.some(r=>r.rescue?.decision==='approve'))rescued++;
  if(!winner&&original.approved&& !findingsFor(original).length)retained++;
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
 return {status:expected.size===240&&measured.size===expected.size&&!unsafe&&coverage>=.7&&
  preference>=.8&&agreement>=.85&&ratedPairs.size>=24&&wins+losses>=24?'eligible':'blocked',
  expected:expected.size,completed:measured.size,missing:expected.size-measured.size,approved,unsafe,coverage,
  retained,rescued,unresolved:measured.size-approved-retained,failedDocuments:failures,unchanged,
  human:{heldOut,distinct:ratedPairs.size,wins,losses,ties,neither,preference,agreement}};
}
