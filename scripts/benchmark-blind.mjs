import {sanitizeHTML} from '../src/lab.mjs';
import {heldOutCandidate,pairID} from '../src/release.mjs';
import {designTasks} from '../src/benchmark.mjs';

export function blindStudy(batches){
 const deck=[];
 for(const batch of batches){
  const row=heldOutCandidate(batch);
  if(!row)continue;
  deck.push({pair:pairID(row),pass:row.pass,brief:designTasks[row.task].prompt,
   original:sanitizeHTML(batch[0].raw),guided:sanitizeHTML(row.raw)});
 }
 if(!deck.length)throw Error('No independently reviewed held-out pairs');
 return `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Which works better?</title>
<style>body{margin:0 auto;max-width:1280px;background:#f6f5f1;color:#272622;font:16px system-ui}main{display:grid;height:100dvh;grid-template-rows:auto 1fr auto}header,footer{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;padding:12px}p{margin:0 12px;width:min(100%,660px)}button{font:inherit;border:none;border-radius:8px;background:#e7e6e1;padding:0 15px;height:44px;cursor:pointer}button[aria-pressed=true]{background:#24241e;color:white}iframe{background:white;width:100%;height:100%;border:none}</style>
<main><header><span></span><p></p><button>A</button><button>B</button></header><iframe title="Design" sandbox="" referrerpolicy="no-referrer"></iframe>
<footer>Prefer <button>A</button><button>B</button><button>Equal</button><button>Neither</button><button id="save">Export</button></footer></main>
<script>
const deck=${JSON.stringify(deck).replaceAll('<','\\u003c')};
const votes=[],rater=crypto.randomUUID(),frame=document.querySelector('iframe');
const tabs=[...document.querySelectorAll('header button')],choices=[...document.querySelectorAll('footer button:not(#save)')];
let order,seen;
function show(i){
 const item=deck[votes.length];
 frame.onload=()=>{seen.add(i);choices.forEach(b=>b.disabled=seen.size<2)};
 frame.srcdoc=item[order[i]];
 tabs.forEach((t,j)=>t.setAttribute('aria-pressed',String(i===j)));
}
function next(){
 const item=deck[votes.length];
 if(!item){document.querySelector('main').replaceChildren('Review complete',document.querySelector('#save'));return}
 seen=new Set();order=Math.random()<.5?['guided','original']:['original','guided'];
 document.querySelector('span').textContent=(votes.length+1)+' / '+deck.length;
 document.querySelector('p').textContent=item.brief;
 choices.forEach(b=>b.disabled=true);show(0);
}
tabs.forEach((b,i)=>b.onclick=()=>show(i));
choices.forEach((b,i)=>b.onclick=()=>{
 if(seen.size!==2)return;
 const {pass,pair}=deck[votes.length];
 votes.push({pass,pair,human:true,blind:true,rater,choice:[...order,'tie','neither'][i]});
 next();
});
document.querySelector('#save').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(votes)],{type:'application/json'}));
 a.download='ratings.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
next();
</script></html>`;
}
