import {pilotReference,suppliedImageHTML} from '../src/design-references.mjs';
import {readPilotMedia} from './pilot-media.mjs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import {sanitizeHTML} from '../src/lab.mjs';
import {freeformChecks,reviewFreeform} from '../src/freeform.mjs';
import {designSignals,freeformSnapshot} from '../src/browser.mjs';
import {reviewSignals} from '../src/core.mjs';
import {reviewSizes,outcomes} from '../src/self-review.mjs';

// Run in the browser's isolated evaluation context. Generated scripts stay disabled.
function inspectType(){
 const problems=new Set(),sizes=[];
 const luminance=rgb=>{
  const parts=rgb.match(/[\d.]+/g);
  if(!rgb.startsWith('rgb(')||!parts)return null;
  return parts.reduce((y,v,i)=>{
   const n=v/255;
   return y+[.2126,.7152,.0722][i]*(n<=.04045?n/12.92:((n+.055)/1.055)**2.4);
  },0);
 };
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 while(walker.nextNode()){
  const node=walker.currentNode,el=node.parentElement;
  if(!node.textContent.trim()||!el.checkVisibility({opacityProperty:true,visibilityProperty:true})||el.closest('style,script,svg,template'))continue;
  const range=document.createRange();range.selectNodeContents(node);
  const rect=range.getBoundingClientRect();
  if(!rect.height)continue;
  if(rect.left< -1||rect.right>innerWidth+1||rect.top+scrollY< -1)problems.add('clipped text');
  for(let parent=el;parent&&parent!==document.body;parent=parent.parentElement){
   const css=getComputedStyle(parent),box=parent.getBoundingClientRect();
   // An offscreen line can be scrolled into view. A clipped line cannot.
   const limited=v=>v==='hidden'||v==='clip';
   if(limited(css.overflowY)&&(rect.top<box.top-2||rect.bottom>box.bottom+2)||
      limited(css.overflowX)&&(rect.left<box.left-2||rect.right>box.right+2)){
    problems.add(el.closest('summary')?'clipped action label':'clipped text');
   }
  }
  const style=getComputedStyle(el),size=parseFloat(style.fontSize);
  sizes.push(size);
  if(size<12)problems.add('tiny type');
  let bg=1;
  for(let parent=el;parent;parent=parent.parentElement){
   const s=getComputedStyle(parent);
   if(s.backgroundImage!=='none'){bg=null;break;}
   if(s.backgroundColor==='rgba(0, 0, 0, 0)')continue;
   bg=luminance(s.backgroundColor);break;
  }
  const fg=luminance(style.color);
  if(bg!==null&&fg!==null&&(Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)<(size>=24||size>=18.66&&+style.fontWeight>=700?3:4.5))problems.add('low contrast');
 }
 if(sizes.length>1&&Math.max(...sizes)<1.2*Math.min(...sizes))problems.add('flat type hierarchy');
 return [...problems];
}

function hasArtwork(){
 return [...document.body.querySelectorAll('*')].some(el=>{
  if(el.closest('details')||!el.checkVisibility({opacityProperty:true,visibilityProperty:true}))return false;
  const {width,height}=el.getBoundingClientRect(),s=getComputedStyle(el);
  if(Math.min(width,height)<96)return false;
  return el.matches('svg,img,canvas')||s.backgroundImage!=='none'||
   (!el.innerText?.trim()&&(s.backgroundColor!=='rgba(0, 0, 0, 0)'||parseFloat(s.borderWidth)>0));
 });
}

// Keep measurements from the failed viewport so a revision can target the actual element.
function describeLayout(result){
 const identify=el=>el.id?'#'+el.id:el.localName+[...el.classList].slice(0,2).map(c=>'.'+c).join('');
 const notes=[];
 const control=document.querySelector('details > summary');
 if(control){
  const rect=control.getBoundingClientRect();
  notes.push(identify(control)+' "'+control.innerText.trim()+'" measures '+Math.round(rect.width)+' × '+Math.round(rect.height)+' CSS pixels.');
 }else notes.push('No details > summary in the rendered document.');
 const visible=[...document.querySelectorAll('body *')].filter(el=>el.checkVisibility({opacityProperty:true,visibilityProperty:true}));
 const outside=visible.filter(el=>el.children.length===0&&!el.closest('details')&&el.textContent.trim()===result);
 if(outside.length)notes.push('Result already printed outside details in '+outside.map(identify).slice(0,3).join(', ')+'. Remove that duplicate.');
 const overflowing=visible.filter(el=>el.getBoundingClientRect().right>innerWidth+1).slice(0,3);
 for(const el of overflowing){
  const css=getComputedStyle(el);
  notes.push(identify(el)+' ends at x='+Math.round(el.getBoundingClientRect().right)+'px. box-sizing='+css.boxSizing+', min-width='+css.minWidth+', padding='+css.padding+'.');
 }
 return notes.join(' ');
}

// A sandboxed frame can update its DOM before Chrome has painted it into the parent.
function painted(page){
 return page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
}

async function exercise(frame,result,onOpen){
 const control=frame.locator('details > summary');
 const visible=()=>frame.evaluate(text=>document.body.innerText.toLowerCase().includes(text.toLowerCase()),result);
 if(await control.count()!==1||!await control.isVisible())return ['missing reversible action'];
 if(await visible())return ['result already visible'];
 await control.press('Enter',{timeout:1500});
 if(!await visible())return ['missing action result'];
 const issues=await frame.evaluate(inspectType);
 if(onOpen)issues.push(...await onOpen());
 await control.press('Enter',{timeout:1500});
 if(await visible())issues.push('result does not close');
 else if(onOpen){
  const reached=async open=>{
   for(let i=0;i<20;i++){
    if(await visible()===open&&await control.evaluate(el=>el.parentElement.open)===open)return true;
    await new Promise(done=>setTimeout(done,50));
   }
   return false;
  };
  try{
   await painted(frame.page());
   await control.tap({timeout:1500});
   if(!await reached(true))issues.push('touch did not reveal result');
   else{
    await painted(frame.page());
    await control.tap({timeout:1500});
    if(!await reached(false))issues.push('touch did not close result');
   }
  }catch{issues.push('touch action unreachable');}
 }
 return issues;
}

export async function launchReviewBrowser(){
 const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
 return chromium.launch({channel:'chrome',timeout:90000});
}
export async function renderChecks(runs,dir,specs,sharedBrowser){
 const browser=sharedBrowser??await launchReviewBrowser();
 const media=runs.some(r=>r.recipe>=4)?await readPilotMedia():{};
 let page;
 try{
  await mkdir(dir,{recursive:true});
  for(const [width,height] of reviewSizes){
   // Chromium touch targeting can retain the old viewport after a resize.
   // Start each device at its actual dimensions, including its scroll boundaries.
   for(const row of runs){
    // Keep an earlier trial's tap targeting, focus and scroll out of the next trial.
    await page?.close();
    page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:!!specs});
    await page.route('**/*',route=>route.abort());
    await page.route('https://audit.invalid/',route=>route.fulfill({contentType:'text/html',body:'<body></body>'}));
    await page.goto('https://audit.invalid/');
    const {raw,task,finish}=row;
    const spec=specs?.[task];
    const checks=spec?{facts:spec.facts,action:new RegExp(spec.action,'i')}:freeformChecks[task];
    const src=suppliedImageHTML(sanitizeHTML(raw),task,row.recipe,media).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;');
    await page.setContent(`<style>body{margin:0}iframe{display:block;width:100%;height:100vh;border:none}</style><iframe sandbox="" srcdoc="${src}"></iframe>`);
    const frame=await (await page.locator('iframe').elementHandle()).contentFrame();
    await frame.waitForLoadState('load');
    await painted(page);
    const snapshot=await frame.evaluate(`(${freeformSnapshot.toString()})(document)`);
    const signals=await frame.evaluate(`(${designSignals.toString()})(document.body,el=>el.checkVisibility({opacityProperty:true,visibilityProperty:true}))`);
    const issues=[...reviewFreeform(snapshot,checks),...reviewSignals(signals).map(f=>f.code),...await frame.evaluate(inspectType)];
    if(await frame.evaluate(()=>[...document.querySelectorAll('footer')].some(el=>el.checkVisibility()&&el.innerText.trim()&&!el.querySelector('details'))))issues.push('review extra footer');
    if((spec?spec.art:task!=='rail')&&!await frame.evaluate(hasArtwork))issues.push('weak artwork');
    if(row.recipe>=4){
     const asset=pilotReference(task)?.asset;
     if(asset){
      const loaded=await frame.evaluate(url=>[...document.images].some(img=>{
       const bounds=img.getBoundingClientRect();
       return img.currentSrc===url&&img.complete&&img.naturalWidth>0&&img.checkVisibility({opacityProperty:true,visibilityProperty:true})&&Math.min(bounds.width,bounds.height)>=48;
      }),media[asset]);
      if(!loaded)issues.push('missing supplied product image');
     }
    }
    if(finish!=='stop')issues.push('token limit');
    if(row.recipe>=4)(row.layout??={})[width]=await frame.evaluate(describeLayout,spec.result);
    const png=await page.screenshot({animations:'disabled'});
    const file=captureName(row,width);
    await writeFile(dir+'/'+file+'.png',png);
    (row.pixels??={})[width]=createHash('sha256').update(png).digest('hex');
    const onOpen=spec?async()=>{
     const opened=await frame.evaluate(`(${freeformSnapshot.toString()})(document)`);
     await painted(page);
     let image=await page.screenshot({animations:'disabled'});
     if(image.equals(png)){
      await painted(page);
      image=await page.screenshot({animations:'disabled'});
     }
     await writeFile(dir+'/'+file+'-open.png',image);
     (row.openPixels??={})[width]=createHash('sha256').update(image).digest('hex');
     (row.frames??=[]).push({width,state:'ready',image:'data:image/png;base64,'+png.toString('base64')},
      {width,state:'open',image:'data:image/png;base64,'+image.toString('base64')});
     const defects=reviewFreeform(opened,checks);
     if(image.equals(png))defects.push('no visible response');
     return defects;
    }:null;
    issues.push(...await exercise(frame,spec?.result??outcomes[task],onOpen));
    if(spec&&!row.frames?.some(f=>f.width===width)){
     const failed=await page.screenshot({animations:'disabled'});
     if(row.recipe>=4){
      await writeFile(dir+'/'+file+'-open.png',failed);
      (row.openPixels??={})[width]=createHash('sha256').update(failed).digest('hex');
     }
     (row.frames??=[]).push({width,state:'ready',image:'data:image/png;base64,'+png.toString('base64')},
      {width,state:'open',image:'data:image/png;base64,'+failed.toString('base64')});
    }
    const findings=[...new Set(issues)];
    if(row.recipe>=4){
     const advisory=new Set(['flat type hierarchy','review extra footer','weak artwork']);
     (row.observations??={})[width]=findings.filter(issue=>advisory.has(issue));
     (row.checks??={})[width]=findings.filter(issue=>!advisory.has(issue));
    }else (row.checks??={})[width]=findings;
   }
  }
 }finally{if(sharedBrowser)await page?.close();else await browser.close();}
}

export function captureName({model,task,pass,round},width){
 return [model.split('/').at(-1).replace(/[^a-z0-9.-]/gi,'_'),task,pass+(round??''),width].join('-');
}
