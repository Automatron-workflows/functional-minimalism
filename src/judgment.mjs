// The host owns functional evidence and provenance. Reviewers see anonymous pictures.
export const visualDimensions=['clarity','hierarchy','composition','restraint','character','function'];
const explanation=v=>typeof v==='string'&&v.trim().length>=8&&
 !/^(?:make (?:it|this|the design) (?:more )?(?:modern|beautiful|minimal|cleaner)|(?:looks?|feels?) (?:better|nice|great)|(?:good|nice|clean|better) (?:design|layout|typography)|no (?:changes|issues)(?: needed)?)[.! ]*$/i.test(v.trim());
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
export function validRating(r){
 return r&&visualDimensions.every(key=>Number.isInteger(r[key])&&r[key]>=1&&r[key]<=5)&&
  explanation(r.strength)&&explanation(r.observation)&&typeof r.critical==='boolean';
}
export function clears(r){
 return validRating(r)&&!r.critical&&visualDimensions.every(key=>r[key]>=4);
}
// Rank held drafts for inspection. Qualification still requires review in both presentation orders.
export function diagnosticRating(evidence){
 if(evidence?.length!==2)return -1;
 const grades=evidence.map(({slot,result})=>result[slot]);
 if(!grades.every(validRating)||grades.some(grade=>grade.critical))return -1;
 return visualDimensions.reduce((total,key)=>total+Math.min(...grades.map(grade=>grade[key])),0);
}
export function sameGenerator(a,b){
 const name=value=>String(value).trim().toLowerCase().split('/').at(-1).replace(/[-_](4|8)bit$/,'');
 return name(a)===name(b);
}
function usable(entry){return entry?.functional===true&&!entry.defects?.length&&!!entry.candidate;}
function incumbent(entry){return usable(entry)&&entry.approved===true;}

export function judgmentContext({contract,brand='',references=[],preferences=[]}){
 const scoped=item=>contract?.project&&brand&&item?.scope===contract.project&&item.brand===brand;
 const approved=(Array.isArray(references)?references:[]).filter(r=>scoped(r)&&r.approved===true&&r.principle?.trim()&&(!r.screen||r.screen===contract.id))
  .sort((a,b)=>Number(!!b.screen)-Number(!!a.screen)).slice(0,3).map(({principle,image})=>({principle,image}));
 const rules=preferences.filter(p=>scoped(p)&&p.accepted===true&&p.rule?.trim()).map(p=>p.rule);
 return {task:contract?.goal,brand,references:approved,preferences:rules};
}

const explorationPrompts=[
 'Begin with the distinctive form of the object. Let secondary facts support recognition.',
 'Begin with what the person must compare. Give related evidence a common axis and clear reading order.',
 'Begin with the change of state. Make the consequence of the action apparent while preserving the object.'
];

export async function reviewDesign({original,candidate,contract,reviewer,brand='',references=[],preferences=[]}){
 const evidence=[];
 const fallback=(reason,defects=[])=>({
  decision:incumbent(original)?'retain':'hold',reason,evidence,defects,
  strengths:[...new Set(evidence.map(e=>e.result[e.slot].strength))],
  originalStrengths:[...new Set(evidence.map(e=>e.result[e.slot==='A'?'B':'A']?.strength).filter(Boolean))],
  corrections:[...new Set(defects)],
  ...(incumbent(original)?{candidate:original.candidate,source:'original'}:{})
 });
 if(!usable(candidate))return fallback('Functional verification failed',candidate?.defects??[]);
 const guided=pictures(candidate,contract),baseline=original?pictures(original,contract):null;
 if(!guided||(original&&!baseline))return fallback('Missing visual evidence');
 if(baseline&&guided.every((frame,i)=>frame.image===baseline[i].image))return fallback('No visible change');
 if(!reviewer?.id||typeof reviewer.review!=='function'||!candidate.model||
  [candidate.model,original?.model].some(id=>id&&sameGenerator(id,reviewer.id)))return fallback('Independent review unavailable');
 const context=judgmentContext({contract,brand,references,preferences});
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
 if(ratings[0].winner!==ratings[1].winner)return fallback('Order changed the judgment',ratings.map(r=>r.guided.observation));
 if(ratings[0].winner!=='guided'){
  const observations=ratings.map(r=>r.guided.observation);
  const preference=evidence.map(e=>e.result.reason);
  return fallback(ratings[0].winner==='tie'?'No meaningful gain':'Guided design did not win',
   [...new Set([...observations,...preference])]);
 }
 if(baseline&&ratings.some(r=>visualDimensions.some(key=>r.guided[key]<r.baseline[key])))return fallback('A visual dimension regressed',ratings.map(r=>r.guided.observation));
 if(baseline&&ratings.some(r=>!visualDimensions.some(key=>r.guided[key]>r.baseline[key])))return fallback('No measurable visual advantage',ratings.map(r=>r.guided.observation));
 return {decision:'approve',corrections:[],source:'guided',candidate:candidate.candidate,reason:evidence[0].result.reason,
  strengths:ratings.map(r=>r.guided.strength),defects:[],evidence};
}

// Only a separately requested rescue may change generators. Never replace the matched pair.
export async function runJudgment({original,generate,inspect,repair,reviewer,contract,brand,references,preferences,rescue}){
 const history=[];
 let best=original,selected,model;
 for(let direction=0;direction<3;direction++){
  const context=judgmentContext({contract,brand,references,preferences});
  let draft=await generate(direction,{...context,intent:explorationPrompts[direction],
   original:original?.candidate,
   constraints:'Identify a strength of the original to preserve. Preserve explicit brand requirements, essential facts, accessible actions and recovery. Use preferences only where compatible.',
   avoidRepeating:history.filter(h=>h.attempt===0).map(h=>h.entry.candidate)}),previous;
  const attempts=new Set();
  for(let attempt=0;attempt<=3;attempt++){
   if(attempts.has(draft))break;
   attempts.add(draft);
   const entry=await inspect(draft);
   if(!entry.model||model&&entry.model!==model||original?.model&&original.model!==entry.model)throw Error('Generator changed during matched comparison');
   model=entry.model;
   const compare=against=>reviewDesign({original:against,candidate:entry,contract,reviewer,brand,references,preferences});
   let verdict=await compare(original);
   if(verdict.decision==='approve'&&best!==original){
    const againstOriginal=verdict;
    verdict={...await compare(best),againstOriginal};
   }
   history.push({entry,direction,attempt,verdict});
   if(verdict.decision==='approve'){best={...entry,approved:true};selected=verdict;break;}
   if(!repair||attempt===3||!verdict.defects.length)break;
   // Don't continue changing a draft when checks or the weakest visual scores stagnate.
   const cost=verdict.evidence.length?verdict.evidence.reduce((sum,e)=>{
    const score=e.result[e.slot];
    return sum+Number(score.critical)*30+visualDimensions.reduce((n,k)=>n+5-score[k],0);
   },0):100+new Set(verdict.defects).size;
   if(previous!==undefined&&cost>=previous)break;
   previous=cost;
   const next=await repair({...context,draft,defects:verdict.defects,keep:verdict.strengths,
    originalStrengths:verdict.originalStrengths,attempt:attempt+1});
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
