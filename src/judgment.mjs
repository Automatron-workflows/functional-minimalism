// The host owns functional evidence and provenance. Reviewers see anonymous pictures.
export const visualDimensions=['clarity','hierarchy','composition','restraint','character','function'];
const explanation=v=>typeof v==='string'&&v.trim().length>=8;
const frameKey=frame=>JSON.stringify([frame.width,frame.state]);
function pictures(entry,contract){
 const frames=entry?.frames;
 if(!Array.isArray(frames)||!contract?.states?.length||!contract.viewports?.length)return null;
 const required=contract.viewports.flatMap(width=>contract.states.map(state=>frameKey({width,state})));
 const byKey=new Map(frames.map(f=>[frameKey(f),f]));
 if(frames.length!==required.length||!required.every(k=>/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(byKey.get(k)?.image)))return null;
 return required.map(key=>{
  const {width,state,image}=byKey.get(key);
  return {width,state,image};
 });
}
function validRating(r){
 return r&&visualDimensions.every(key=>Number.isInteger(r[key])&&r[key]>=1&&r[key]<=5)&&
  explanation(r.strength)&&explanation(r.observation)&&typeof r.critical==='boolean';
}
function clears(r){
 return validRating(r)&&!r.critical&&visualDimensions.every(key=>r[key]>=4);
}
export function sameGenerator(a,b){
 const name=value=>String(value).trim().toLowerCase().split('/').at(-1).replace(/[-_](4|8)bit$/,'');
 return name(a)===name(b);
}
function usable(entry){return entry?.functional===true&&!!entry?.candidate;}
function incumbent(entry){return usable(entry)&&entry.approved===true;}

export async function reviewDesign({original,candidate,contract,reviewer,brand='',references=[],preferences=[]}){
 const evidence=[];
 const fallback=(reason,defects=[])=>({
  decision:incumbent(original)?'retain':'hold',reason,evidence,defects,
  ...(incumbent(original)?{candidate:original.candidate,source:'original'}:{})
 });
 if(!usable(candidate))return fallback('Functional verification failed',candidate?.defects??[]);
 const guided=pictures(candidate,contract),baseline=original?pictures(original,contract):null;
 if(!guided||(original&&!baseline))return fallback('Missing visual evidence');
 if(baseline&&guided.every((frame,i)=>frame.image===baseline[i].image))return fallback('No visible change');
 if(!reviewer?.id||typeof reviewer.review!=='function'||!candidate.model||
  [candidate.model,original?.model].some(id=>id&&sameGenerator(id,reviewer.id)))return fallback('Independent review unavailable');
 const approved=references.filter(ref=>ref.approved===true&&ref.scope===contract.project&&ref.brand===brand)
  .slice(0,3).map(({principle,image})=>({principle,image}));
 const context={task:contract.goal,brand,references:approved,preferences:preferences.filter(p=>p.scope===contract.project&&p.brand===brand&&p.accepted===true).map(p=>p.rule)};
 const ratings=[];
 for(const slot of ['B','A']){
  const other=slot==='B'?'A':'B';
  const screens={[slot]:guided,...(baseline?{[other]:baseline}:{})};
  let result;
  try{result=await reviewer.review({...context,screens:Object.fromEntries(Object.entries(screens).sort(([a],[b])=>a.localeCompare(b)))});}
  catch{return fallback('Visual review unavailable');}
  if(!validRating(result?.[slot])||(baseline&&!validRating(result?.[other]))||
   !['A','B','tie','neither'].includes(result.preference)||!explanation(result.reason))return fallback('Incomplete visual judgment');
  evidence.push({reviewer:reviewer.id,slot,result});
  ratings.push({guided:result[slot],baseline:result[other],winner:result.preference===slot?'guided':result.preference===other?'original':result.preference});
 }
 const defects=ratings.filter(r=>!clears(r.guided)).map(r=>r.guided.observation);
 if(defects.length)return fallback('Below the visual standard',[...new Set(defects)]);
 if(ratings[0].winner!==ratings[1].winner)return fallback('Order changed the judgment');
 if(ratings[0].winner!=='guided')return fallback(ratings[0].winner==='tie'?'No meaningful gain':'Guided design did not win');
 if(baseline&&ratings.some(r=>visualDimensions.some(key=>r.guided[key]<r.baseline[key])))return fallback('A visual dimension regressed',ratings.map(r=>r.guided.observation));
 return {decision:'approve',source:'guided',candidate:candidate.candidate,reason:evidence[0].result.reason,
  strengths:ratings.map(r=>r.guided.strength),defects:[],evidence};
}

// Only a separately requested rescue may change generators. Never replace the matched pair.
export async function runJudgment({original,generate,inspect,repair,reviewer,contract,brand,references,preferences,rescue}){
 const history=[];
 let best=original,selected,model;
 for(let direction=0;direction<3;direction++){
  let draft=await generate(direction);
  for(let attempt=0;attempt<=3;attempt++){
   const entry=await inspect(draft);
   if(!entry.model||model&&entry.model!==model||original?.model&&original.model!==entry.model)throw Error('Generator changed during matched comparison');
   model=entry.model;
   const verdict=await reviewDesign({original:best,candidate:entry,contract,reviewer,brand,references,preferences});
   history.push({entry,direction,attempt,verdict});
   if(verdict.decision==='approve'){best={...entry,approved:true};selected=verdict;break;}
   if(!repair||attempt===3||!verdict.defects.length)break;
   const next=await repair({draft,defects:verdict.defects,keep:verdict.evidence.map(e=>e.result[e.slot].strength),attempt:attempt+1});
   if(next===draft)break;
   draft=next;
  }
 }
 const result=selected??(incumbent(original)?{decision:'retain',candidate:original.candidate,source:'original'}:{decision:'hold'});
 if(result.decision==='hold'&&rescue){
  const alternative=await inspect(await rescue({history}));
  if(!alternative.model||sameGenerator(alternative.model,model))throw Error('Rescue must identify another generator');
  result.rescue={model:alternative.model,entry:alternative,verdict:await reviewDesign({original,candidate:alternative,contract,reviewer,brand,references,preferences})};
 }
 return {...result,history};
}
