import {mountProduct} from '../src/product-views.mjs';

export function setupPreference(getPair){
 const dialog=document.querySelector('#preference'),frame=dialog.querySelector('iframe');
 const form=dialog.querySelector('form'),button=form.querySelector('[type=submit]'),output=form.querySelector('output');
 const undo=form.querySelector('#undo-vote'),fields=form.querySelector('#criteria');
 const switches=[...dialog.querySelectorAll('.all-switch button')];
 const criteria=['Clarity','Hierarchy','Brand fit','Visual appeal'];
 fields.innerHTML=criteria.map((name,i)=>`<label>${name}<select required name="${i}"><option value="">Choose</option><option>A</option><option>B</option><option>Equal</option></select></label>`).join('');
 let pair,order,seen,key,previous;
 function show(i){
  switches.forEach((el,n)=>el.setAttribute('aria-pressed',String(n===i)));
  frame.srcdoc=pair[order[i]];
  frame.title='Design '+(i?'B':'A');
 }
 function ready(){button.disabled=seen.size!==2||!form.checkValidity();}
 frame.addEventListener('load',()=>{
  if(!dialog.open||!frame.hasAttribute('srcdoc'))return;
  if(pair.untrusted){seen.add(frame.title);ready();return;}
  if(!frame.contentDocument?.querySelector('main'))return;
  mountProduct(frame.contentDocument);
  frame.contentDocument.addEventListener('keydown',event=>{if(event.key==='Escape')dialog.close();});
  seen.add(frame.title);ready();
 });
 switches.forEach((el,i)=>el.onclick=()=>show(i));
 fields.onchange=ready;
 function reset(){
  form.reset();fields.hidden=button.hidden=false;undo.hidden=output.hidden=true;ready();
 }
 document.querySelector('#blind').onclick=()=>{
  pair=getPair();
  frame.setAttribute('sandbox',pair.untrusted?'':'allow-same-origin');
  key=(pair.mode?'fm.vote.paired.'+pair.mode+'.':'fm.vote.scoped.v2.')+[pair.product,pair.model,pair.seed].join('.');
  order=crypto.getRandomValues(new Uint8Array(1))[0]%2?['standard','free']:['free','standard'];
  seen=new Set();reset();dialog.showModal();show(0);
 };
 form.onsubmit=event=>{
  event.preventDefault();
  if(button.disabled||button.hidden)return;
  const votes=Object.fromEntries(criteria.map((name,i)=>{
   const value=fields.querySelectorAll('select')[i].value;
   return [name,value==='Equal'?'equal':order[value==='A'?0:1]];
  }));
  let saved=false;
  try{
   previous=localStorage.getItem(key);
   localStorage.setItem(key,JSON.stringify({votes,order,at:new Date().toISOString()}));
   saved=true;
  }catch{}
  fields.hidden=button.hidden=true;output.hidden=false;undo.hidden=!saved;
  const label=side=>pair.mode?(side==='standard'?'without harness':'with harness'):side;
  output.textContent=`A · ${label(order[0])}     B · ${label(order[1])}     ${saved?'Saved on this device.':'Storage unavailable. Choice not saved.'}`;
 };
 undo.onclick=()=>{
  try{if(previous===null)localStorage.removeItem(key);else localStorage.setItem(key,previous);}
  catch{output.textContent='Could not undo. Try again.';return;}
  dialog.close();
 };
 dialog.onclose=()=>{frame.removeAttribute('srcdoc');document.querySelector('#blind').focus();};
}
