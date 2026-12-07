// Read-only DOM instrumentation. Names here are a heuristic, not the full ARIA algorithm.
export function collectSnapshot(root, {screen,state='ready'}={}) {
  const doc=root.ownerDocument, win=doc.defaultView;
  const modal=doc.querySelector('dialog:modal');
  const visible=el=>{
    if(modal && !modal.contains(el))return false;
    if(el.closest('[hidden],[inert],[aria-hidden="true"]'))return false;
    const r=el.getBoundingClientRect(); const style=win.getComputedStyle(el);
    if(!r.width||!r.height||style.visibility==='hidden'||style.display==='none')return false;
    // A native radio or checkbox may be painted by its visible label.
    if(style.opacity==='0'&&el.matches('input[type="radio"],input[type="checkbox"]'))return [...el.labels].some(visible);
    for(let node=el;node;node=node.parentElement)if(win.getComputedStyle(node).opacity==='0')return false;
    return true;
  };
  const name=el=>{
    const labelled=el.getAttribute('aria-labelledby');
    if(labelled)return labelled.split(/\s+/).map(id=>doc.getElementById(id)?.textContent??'').join(' ').trim();
    return (el.getAttribute('aria-label')||[...(el.labels??[])].map(l=>l.textContent).join(' ')||el.textContent||el.getAttribute('alt')||'').trim();
  };
  const controls=[...root.querySelectorAll('button,summary,a[href],input:not([type="hidden"]),select,textarea,[role="button"],[role="link"],[role="switch"],[role="checkbox"],[role="tab"],[role="menuitem"],[role="radio"],[role="slider"],[contenteditable="true"]')].filter(visible).map(el=>{
    const r=el.getBoundingClientRect(); let clipped=r.left<0 || r.right>win.innerWidth+1;
    for(let parent=el.parentElement;parent&&parent!==doc.body;parent=parent.parentElement) {
      const ps=win.getComputedStyle(parent),pr=parent.getBoundingClientRect();
      if(['hidden','clip'].includes(ps.overflowX) && (r.left<pr.left-1 || r.right>pr.right+1))clipped=true;
      if(['hidden','clip'].includes(ps.overflowY) && (r.top<pr.top-1 || r.bottom>pr.bottom+1))clipped=true;
      // Native modal dialogs live in the top layer. Their DOM ancestors cannot
      // clip them; containers inside the dialog still can.
      if(parent.matches(':modal'))break;
    }
    return {tag:el.tagName.toLowerCase(),id:el.dataset.control??el.dataset.action??el.getAttribute("name")??null,name:name(el),primary:el.hasAttribute("data-primary"),itemId:el.closest("[data-item-id]")?.dataset.itemId??null,width:r.width,height:r.height,clipped};
  });
  const words={content:0,control:0,explanation:0,consequence:0,feedback:0,unclassified:0};
  const walker=doc.createTreeWalker(root,win.NodeFilter.SHOW_TEXT);
  while(walker.nextNode()) {
    const node=walker.currentNode,el=node.parentElement;
    if(!el || !visible(el) || el.closest('script,style,svg'))continue;
    const role=el.closest('[data-copy]')?.dataset.copy??'unclassified';
    words[Object.hasOwn(words,role)?role:'unclassified']+=(node.textContent.trim().match(/\S+/g)||[]).length;
  }
  const facts=[...root.querySelectorAll('[data-essential],[data-fact]')].filter(visible);
  const ids=value=>value?.trim().split(/\s+/).filter(Boolean)??[];
  const essential=facts.flatMap(el=>ids(el.dataset.essential));
  const otherFacts=facts.flatMap(el=>ids(el.dataset.fact).filter(id=>!ids(el.dataset.essential).includes(id)));
  const objectElement=[...root.querySelectorAll('[data-object]')].find(visible);
  const copy=[];
  // Standalone instructions can also leak into bare spans or generic divs.
  for(const el of root.querySelectorAll('span,div')){
    if(el.childElementCount||el.closest('[data-copy],[data-essential],[data-fact],[aria-live],[role],button,a,article p')||!visible(el))continue;
    const text=el.innerText.trim();
    if(/^(work privately|select only features|compose the reading order|keep the brief private|never print its headings)/i.test(text))copy.push({role:'explanation',text});
  }
  let introBeforeObject=false;
  const headings='h1,h2,h3,h4,h5,h6,[role="heading"]';
  for(const el of root.querySelectorAll(headings+',p:not([role]),[data-copy="explanation"],button,summary,[role="button"],a[href],input[type="submit"]')){
    if(!visible(el)||el.closest('[data-copy="consequence"],[data-copy="feedback"],[role="alert"],[role="status"]'))continue;
    // Compare ordinary lead-in text only with the heading immediately above it.
    // Never infer an explanation budget from unclassified product content.
    if(el.matches('p:not([role])')&&el.dataset.copy!=='explanation'){
      const heading=el.previousElementSibling;
      if(!heading?.matches(headings)||!visible(heading)||el.closest('[data-copy],[data-essential],[data-fact],[aria-live]')||
         el.querySelector('button,a,input,[data-copy],[data-essential],[data-fact],[role],[aria-live]'))continue;
      const text=el.innerText.trim();
      if(text&&text.length<=240&&copy.at(-1)?.role==='heading'&&copy.at(-1).text===heading.innerText.trim()){
        copy.push({role:'lead',text});
      }
      continue;
    }
    const role=el.matches('button,summary,[role="button"],a[href],input')?'control':el.matches('h1,h2,h3,h4,h5,h6,[role="heading"]')?'heading':'explanation';
    const text=(el.matches('input')?el.value:el.innerText??el.textContent).trim();
    if(!text)continue;
    if(role==='explanation'&&objectElement&&el.getBoundingClientRect().bottom<=objectElement.getBoundingClientRect().top)introBeforeObject=true;
    copy.push({role,text,protected:!!el.closest('[data-copy="content"],[data-essential],[data-fact]'),id:el.dataset.fact??el.dataset.essential});
  }
  // Compare only independent, text-led sections. A repeated row, picture,
  // confirmation, or value-bearing form may have the same visible wording.
  const regions='section,article,aside,[role="region"],[data-feature]';
  const exempt='li,tr,[role="listitem"],[role="row"],[data-copy="content"],[data-copy="feedback"],[data-copy="consequence"],[data-essential],[data-fact],[aria-live],[role="status"],[role="alert"]';
  const sections=[];
  for(const el of root.querySelectorAll(regions)){
    if(!visible(el)||el.closest(exempt)||el.querySelector(regions+','+exempt+',img,svg,video,canvas,input,select,textarea,table,ul,ol'))continue;
    const heading=el.querySelector(headings);
    if(!heading||!visible(heading))continue;
    const content=el.innerText.trim();
    if(content&&content!==heading.innerText.trim())sections.push(content);
  }
  return {schema:'design-harness.snapshot/1',screen,state,width:win.innerWidth,scrollWidth:doc.documentElement.scrollWidth,
    signals:designSignals(root,visible),
    copy,sections,essential,otherFacts,introBeforeObject,
    regions:[root,...root.querySelectorAll('[data-region]')].filter(el=>el.hasAttribute('data-region')&&visible(el)).map(el=>el.dataset.region),
    features:[...new Set([root,...root.querySelectorAll('[data-feature]')].filter(el=>el.hasAttribute('data-feature')&&visible(el)).map(el=>el.dataset.feature))],
    primaryActions:[...root.querySelectorAll('[data-primary]')].filter(visible).length,
    components:[...root.querySelectorAll('[data-component]')].filter(visible).map(el=>({name:el.dataset.component,variant:el.dataset.variant??'default'})),controls,words};
}

// Shared by rendered capture and the inert HTML preview check. This reads the
// DOM, never executes model code or rewrites the user's document.
export function designSignals(root, visible, rendered=true){
 const doc=root.ownerDocument;
 const nodes=selector=>[...root.querySelectorAll(selector)].filter(visible);
 const clean=el=>(rendered?el.innerText:el.textContent)?.replace(/\s+/g,' ').trim()||'';
 const protectedBy='[data-essential],[data-fact],[data-copy="content"],[data-copy="consequence"],[data-copy="feedback"],[aria-live],[role="alert"],[role="status"],li,tr,blockquote,figcaption';
 const control='button,summary,a[href],[role="button"],input[type="submit"]';
 const title='h1,h2,h3,h4,h5,h6,[role="heading"]';
 const buttons=nodes(control);
 const actions=buttons.map(el=>clean(el)||el.value).filter(Boolean);
 const lines=[],sections=[],metrics=[];
 const obj=nodes('[data-object]')[0];
 let lead=false;
 for(const el of nodes(title+',p,small,span,div,[data-copy="explanation"]')){
  if(el.closest(control+',label,legend,'+protectedBy)||el.querySelector(control+','+protectedBy+',input,select,textarea'))continue;
  if(el.matches('div,span')&&el.childElementCount&&!el.matches('[data-copy="explanation"],[role="heading"]'))continue;
  const value=clean(el);
  if(!value||value.length>280)continue;
  lines.push(value);
  if(rendered&&obj&&el.matches('p,[data-copy="explanation"]')&&el.getBoundingClientRect().bottom<=obj.getBoundingClientRect().top)lead=true;
 }
 for(const el of nodes('section,aside,article,[role="region"]')){
  if(el.closest(protectedBy)||el.querySelector(protectedBy+',section,article,aside,img,svg,video,canvas,input,select,textarea,ul,ol,table'))continue;
  if(el.querySelector(title)&&clean(el))sections.push(clean(el));
 }
 for(const el of nodes('meter,[role="meter"],[data-stat],aside strong,aside output,aside b')){
  if(!el.matches('meter,[role="meter"],[data-stat]')&&!/\d/.test(clean(el)))continue;
  const owner=el.closest('[data-essential],[data-fact]');
  metrics.push(owner?.dataset.essential||owner?.dataset.fact||'');
 }
 let nested=0,peers=0;
 // Compare peers to the declared primary, excluding repeated items and
 // choices. A visually identical secondary button competes even if unmarked.
 if(rendered){
  const style=el=>doc.defaultView.getComputedStyle(el);
  const signature=el=>{
   const s=style(el);
   return [s.backgroundColor,s.color,s.fontWeight,s.fontSize,s.borderRadius].join('|');
  };
  for(const primary of buttons.filter(el=>el.hasAttribute('data-primary'))){
   if(primary.closest('li,tr,[role="group"],[role="listitem"]')||style(primary).backgroundColor==='rgba(0, 0, 0, 0)')continue;
   peers=Math.max(peers,buttons.filter(el=>el.parentElement===primary.parentElement&&signature(el)===signature(primary)).length);
  }
 }
 if(rendered){
  const panels=new Set();
  for(const el of nodes('article,section,aside,div,fieldset,form')){
   if(el.closest('li,tr,dialog,[role="dialog"]'))continue;
   // Empty CSS shapes can be layers of an illustration, not nested UI panels.
   if(!clean(el)&&!el.querySelector('button,input,select,textarea,summary,img,svg,canvas,[role]'))continue;
   const s=doc.defaultView.getComputedStyle(el);
   const border=['Top','Bottom','Left','Right'].every(side=>parseFloat(s['border'+side+'Width'])>0&&s['border'+side+'Color']!=='rgba(0, 0, 0, 0)');
   if(!border&&s.boxShadow==='none')continue;
   if(panels.has(el.parentElement)&&el.parentElement.children.length===1)nested++;
   panels.add(el);
  }
 }
 return {object:!!obj,actions,lines,sections,metrics,nested,peers,lead,navigation:nodes('nav,[role="navigation"]').length};
}

// Inspect generated documents inside the browser, never by trusting model claims.
export function freeformSnapshot(doc){
 const win=doc.defaultView,body=doc.body;
 const visible=el=>el.checkVisibility({opacityProperty:true,visibilityProperty:true});
 const controls=[...body.querySelectorAll('button,a[href],summary,[role=button],input[type=submit]')]
  .filter(visible).map(el=>{
   const {width,height,top}=el.getBoundingClientRect();
   return {label:el.innerText||el.getAttribute('aria-label')||el.value||'',width,height,top};
  });
 const walker=doc.createTreeWalker(body,win.NodeFilter.SHOW_TEXT);
 const boxes=[];
 let overlap=false,occluded=false,node;
 while((node=walker.nextNode())){
  const el=node.parentElement;
  if(!node.textContent.trim()||!visible(el)||el.closest('style,script,svg,template'))continue;
  const range=doc.createRange();
  range.selectNodeContents(node);
  for(const rect of range.getClientRects()){
   if(rect.width<3||rect.height<3)continue;
   const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
   if(x>=0&&y>=0&&x<win.innerWidth&&y<win.innerHeight){
    const top=doc.elementFromPoint(x,y);
    if(top&&!el.contains(top)&&!top.contains(el))occluded=true;
   }
   if(boxes.some(b=>Math.min(rect.right,b.right)-Math.max(rect.left,b.left)>4&&
    Math.min(rect.bottom,b.bottom)-Math.max(rect.top,b.top)>.35*Math.min(rect.height,b.height)))overlap=true;
   boxes.push(rect);
  }
 }
 return {text:body.innerText.trim(),controls,overlap,occluded,
  overflow:doc.documentElement.scrollWidth>win.innerWidth+1,
  placeholder:[...doc.images].some(i=>!i.naturalWidth)};
}
