import {matchedPlan} from './directions.mjs';
import {products} from './experiment.mjs';
import {studies} from './studies.mjs';
import {productHTML,productReference} from './product-views.mjs';
import {renderStudy} from './study-views.mjs';
import {renderAtelier} from './atelier.mjs';

export function renderPair(id,raw,{asset,fixture,reference}){
 matchedPlan(id,raw);
 if(Object.hasOwn(products,id))return productHTML(id,'paired',raw,asset);
 return id==='invoice'?renderAtelier(raw,fixture,reference):renderStudy(id,raw);
}

export function pairedRuns(id,records,seed,mode,context){
 const product=products[id],study=product?{...product,prompt:product.goal}:studies[id]??{label:'Invoice',brand:'Atelier',prompt:context.prompt};
 const condition=mode==='explore'&&product?'explore':'after';
 const referenceHTML=product?productReference(id,context.asset):id==='invoice'?context.reference:renderStudy(id,JSON.stringify(study.reference));
 const runs=records.models.map(model=>{
  function sample(mode){
   const row=(mode==='explore'?records.explore:records.runs).find(r=>r.product===id&&r.mode===mode&&r.model===model.id&&r.seed===seed);
   if(!row||row.finish!=='stop')throw Error('Incomplete paired recording');
   const prompt=mode==='explore'?row:records.prompts.find(p=>p.product===id&&p.seed===seed&&p.mode===mode);
   return {html:renderPair(id,row.raw,context),raw:row.raw,system:prompt.system,user:prompt.user};
  }
  const before=sample('before'),after=sample(condition);
  return {model,seed,mode:condition,brand:study.brand,createdAt:records.createdAt,composed:true,paired:true,
   interactive:!!product,same:before.html===after.html,conditions:{before,after}};
 });
 return {index:{models:records.models},runs,local:true,experiment:true,paired:true,study,referenceHTML,records,context};
}
