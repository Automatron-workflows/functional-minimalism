import {referenceStudies,selectedStudies} from '../src/reference-studies.mjs';

const studyStorage='fm.studies.v3';
function acceptedStudies(){
 try{const items=JSON.parse(localStorage.getItem(studyStorage));return Array.isArray(items)?items:[];}catch{return [];}
}
export function referencePrinciples(brand){
 return [...new Set(selectedStudies(brand,'demo',acceptedStudies()).map(s=>s.principle))];
}
export function setupStudies(brand){
 const dialog=document.querySelector('#library'),category=dialog.querySelector('select');
 const index=dialog.querySelector('output'),panel=dialog.querySelector('article');
 const toggle=dialog.querySelector('#use-study'),open=document.querySelector('#open-library');
 let group=[],position=0;
 for(const item of referenceStudies.filter(s=>s.id.endsWith('-1')))category.add(new Option(item.category,item.brand));
 if(referenceStudies.some(s=>s.brand===brand))category.value=brand;
 function paint(){
  const s=group[position];
  index.textContent=(position+1)+' / '+group.length;
  panel.dataset.domain=s.brand;
  for(const name of ['ink','accent','paper'])panel.style.setProperty('--'+name,s[name]);
  panel.style.setProperty('--angle',(position*29+24)+'deg');
  for(const name of ['object','fact','action','principle','counterexample'])dialog.querySelector('[data-field='+name+']').textContent=s[name];
  dialog.querySelector('[data-field=detail]').textContent=s.typography+'. '+s.relationship;
  const selected=selectedStudies(s.brand,'demo',acceptedStudies()).some(item=>item.id===s.id);
  toggle.setAttribute('aria-pressed',String(selected));toggle.textContent=selected?'Remove reference':'Use as reference';
 }
 function reset(){group=referenceStudies.filter(s=>s.brand===category.value);position=0;paint();}
 category.onchange=reset;
 open.onclick=()=>{document.querySelector('#about').close();reset();dialog.showModal();};
 dialog.onclose=()=>document.querySelector('[data-open="about"]').focus();
 dialog.querySelector('#prev-study').onclick=()=>{position=(position+group.length-1)%group.length;paint();};
 dialog.querySelector('#next-study').onclick=()=>{position=(position+1)%group.length;paint();};
 toggle.onclick=()=>{
  const s=group[position];
  const choices=acceptedStudies().filter(c=>c.id!==s.id);
  if(toggle.getAttribute('aria-pressed')==='false')choices.push({id:s.id,scope:'demo',brand:s.brand,accepted:true,at:new Date().toISOString()});
  try{localStorage.setItem(studyStorage,JSON.stringify(choices));paint();}catch{toggle.textContent='Storage unavailable';}
 };
}
