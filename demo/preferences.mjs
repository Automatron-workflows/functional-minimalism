import {referencePrinciples} from './studies.mjs';
import {mountProduct} from '../src/product-views.mjs';
import {preferenceOptions,preferenceRules} from '../src/preferences.mjs';

const preferenceKey='fm.visual-preferences.v3';
export function localChoices(){
 try{const data=JSON.parse(localStorage.getItem(preferenceKey));return Array.isArray(data)?data:[];}catch{return [];}
}
export function applyPreferences(messages,brand){
 const rules=[...referencePrinciples(brand).map(rule=>({rule})),...preferenceRules(localChoices(),brand)];
 if(!rules.length)return messages;
 return {...messages,system:messages.system+'\nUser preferences for this product. Follow only when compatible with the brand, task and accessibility.\n'+rules.map(p=>p.rule).join('\n')};
}
export function setupPreference(getPair,deck=[]){
 const dialog=document.querySelector('#preference'),frame=dialog.querySelector('iframe');
 const form=dialog.querySelector('form'),output=form.querySelector('output');
 const undo=form.querySelector('#undo-vote'),fields=form.querySelector('#criteria');
 const switches=[...dialog.querySelectorAll('.all-switch button')];
 const detail=form.querySelector('#vote-reason'),next=form.querySelector('#next-vote');
 const calibrate=document.querySelector('#calibrate'),progress=dialog.querySelector('#vote-progress');
 const history=document.querySelector('#votes'),download=document.querySelector('#export-votes');
 const identify=p=>[p.product,p.model,p.revision,p.mode,p.seed].join('/');
 const options=Object.values(preferenceOptions).flat();
 detail.replaceChildren(new Option('Optional preference',''),...options.map(v=>new Option(v,v)));
 fields.replaceChildren(...['A','B','Equal','Neither'].map(value=>{
  const b=document.createElement('button');b.type='submit';b.value=value;b.textContent=value;b.className='quiet';return b;
 }));
 let pair,order,seen,id,previous,sequence=false,returnFocus;
 function save(rows){
  try{localStorage.setItem(preferenceKey,JSON.stringify(rows));return true;}catch{return false;}
 }
 function unrated(){
  const ids=new Set(localChoices().map(v=>v.id));
  return deck.filter(p=>!ids.has(identify(p)));
 }
 function refresh(){
  calibrate.hidden=!deck.length;
  if(!deck.length)return;
  const count=deck.length-unrated().length;
  calibrate.textContent=count===deck.length?'Calibration complete':'Calibrate · '+count+' / '+deck.length;
  calibrate.disabled=count===deck.length;
  history.replaceChildren();
  const rows=localChoices();
  download.hidden=!rows.length;
  for(const row of rows.reverse()){
   const el=document.createElement('p'),remove=document.createElement('button');
   el.textContent=[row.brand,row.model,({free:'After',standard:'Before',equal:'Equal',neither:'Neither'})[row.choice],row.rule].filter(Boolean).join(' · ')+' ';
   remove.textContent='Remove';remove.type='button';remove.className='quiet';
   remove.onclick=()=>{save(localChoices().filter(v=>v.id!==row.id));refresh();};
   el.append(remove);history.append(el);
  }
 }
 download.onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(localChoices(),null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.download='design-preferences.json';a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 function show(i){
  switches.forEach((el,n)=>{
   el.setAttribute('aria-pressed',String(n===i));
   el.disabled=seen.size===0&&n!==i;
  });
  frame.title='Design '+(i?'B':'A');
  frame.srcdoc=pair[order[i]];
 }
 frame.addEventListener('load',()=>{
  if(!dialog.open||!frame.hasAttribute('srcdoc'))return;
  if(!pair.untrusted&&frame.contentDocument?.querySelector('main'))mountProduct(frame.contentDocument);
  seen.add(frame.title);
  for(const tab of switches)tab.disabled=false;
  for(const button of fields.children)button.disabled=seen.size!==2;
 });
 switches.forEach((el,i)=>el.onclick=()=>show(i));
 function start(item,training){
  pair=item;sequence=training;id=identify(pair);seen=new Set();
  order=crypto.getRandomValues(new Uint8Array(1))[0]%2?['standard','free']:['free','standard'];
  frame.setAttribute('sandbox',pair.untrusted?'':'allow-same-origin');
  progress.textContent=training?(deck.length-unrated().length+1)+' / '+deck.length:'';
  fields.hidden=false;output.hidden=undo.hidden=next.hidden=detail.hidden=true;
  detail.value='';for(const button of fields.children)button.disabled=true;
  if(!dialog.open)dialog.showModal();show(0);
 }
 const blind=document.querySelector('#blind');
 blind.onclick=()=>{returnFocus=blind;start(getPair(),false);};
 calibrate.onclick=()=>{
  const item=unrated()[0];if(!item)return;
  document.querySelector('#about').close();returnFocus=document.querySelector('[data-open="about"]');start(item,true);
 };
 form.onsubmit=event=>{
  event.preventDefault();
  if(!event.submitter||fields.hidden||seen.size!==2)return;
  const value=event.submitter.value;
  const choice=['A','B'].includes(value)?order[value==='A'?0:1]:value.toLowerCase();
  const rows=localChoices();previous=rows.find(r=>r.id===id);
  const vote={id,scope:'demo',brand:pair.product,model:pair.model,seed:pair.seed,revision:pair.revision,choice,order,at:new Date().toISOString(),accepted:false};
  const ok=save([...rows.filter(r=>r.id!==id),vote]);
  fields.hidden=true;output.hidden=false;undo.hidden=!ok;
  detail.hidden=!ok||!order.includes(choice)||!pair.untrusted;
  detail.onchange=()=>{
   const updated={...vote,rule:detail.value,accepted:!!detail.value};
   if(!save([...localChoices().filter(r=>r.id!==id),updated]))output.textContent='Could not save preference.';
   refresh();
  };
  output.textContent=ok?'A · '+(order[0]==='free'?'After':'Before')+'     B · '+(order[1]==='free'?'After':'Before'):'Storage unavailable. Choice not saved.';
  next.hidden=!sequence||!ok||!unrated().length;
  refresh();
 };
 next.onclick=()=>start(unrated()[0],true);
 undo.onclick=()=>{
  const rows=localChoices().filter(r=>r.id!==id);
  if(!save(previous?[...rows,previous]:rows)){output.textContent='Could not undo.';return;}
  refresh();dialog.close();
 };
 dialog.onclose=()=>{frame.removeAttribute('srcdoc');returnFocus?.focus();};
 refresh();
}
