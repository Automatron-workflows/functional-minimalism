// Read-only DOM instrumentation. Names here are a heuristic, not the full ARIA algorithm.
export function collectSnapshot(root, {screen,state='ready'}={}) {
  const doc=root.ownerDocument, win=doc.defaultView;
  const modal=doc.querySelector('dialog:modal');
  const visible=el=>{
    if(modal && !modal.contains(el))return false;
    if(el.closest('[hidden],[inert],[aria-hidden="true"]'))return false;
    const r=el.getBoundingClientRect(); const style=win.getComputedStyle(el);
    return !!(r.width&&r.height) && style.visibility!=='hidden' && style.display!=='none';
  };
  const name=el=>{
    const labelled=el.getAttribute('aria-labelledby');
    if(labelled)return labelled.split(/\s+/).map(id=>doc.getElementById(id)?.textContent??'').join(' ').trim();
    return (el.getAttribute('aria-label')||[...(el.labels??[])].map(l=>l.textContent).join(' ')||el.textContent||el.getAttribute('alt')||'').trim();
  };
  const controls=[...root.querySelectorAll('button,summary,a[href],input:not([type="hidden"]),select,textarea,[role="button"]')].filter(visible).map(el=>{
    const r=el.getBoundingClientRect(); let clipped=r.left<0 || r.right>win.innerWidth+1;
    for(let parent=el.parentElement;parent&&parent!==doc.body;parent=parent.parentElement) {
      const ps=win.getComputedStyle(parent),pr=parent.getBoundingClientRect();
      if(['hidden','clip'].includes(ps.overflowX) && (r.left<pr.left-1 || r.right>pr.right+1))clipped=true;
      if(['hidden','clip'].includes(ps.overflowY) && (r.top<pr.top-1 || r.bottom>pr.bottom+1))clipped=true;
      // Native modal dialogs live in the top layer. Their DOM ancestors cannot
      // clip them; containers inside the dialog still can.
      if(parent.matches(':modal'))break;
    }
    return {tag:el.tagName.toLowerCase(),id:el.dataset.control??el.dataset.action??null,name:name(el),width:r.width,height:r.height,clipped};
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
    copy,sections,essential,otherFacts,introBeforeObject,
    regions:[root,...root.querySelectorAll('[data-region]')].filter(el=>el.hasAttribute('data-region')&&visible(el)).map(el=>el.dataset.region),
    features:[...new Set([root,...root.querySelectorAll('[data-feature]')].filter(el=>el.hasAttribute('data-feature')&&visible(el)).map(el=>el.dataset.feature))],
    primaryActions:[...root.querySelectorAll('[data-primary]')].filter(visible).length,
    components:[...root.querySelectorAll('[data-component]')].filter(visible).map(el=>({name:el.dataset.component,variant:el.dataset.variant??'default'})),controls,words};
}
