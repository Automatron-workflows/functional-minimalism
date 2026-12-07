export async function runBrowserTests(){
 const results=[],evidence=[];const api=window.designHarness;
 const click=selector=>{const el=document.querySelector(selector);if(!el)throw new Error(`Missing ${selector}`);el.click();};
 const check=(name,test)=>{try{test();results.push({name,pass:true});}catch(e){results.push({name,pass:false,error:e.message});}};
 const assert=(condition,message)=>{if(!condition)throw new Error(message);};
 check('Screen brief is usable before accepting a decision',()=>{api.changeFlow('invoice');click('[data-shell="brief"]');const brief=document.querySelector('#screen-brief').textContent;assert(brief===api.starterBrief(),'Visible brief differs from harness output');assert(brief.includes('amount')&&brief.includes('destination'),'Payment information missing from brief');assert(document.querySelector('[data-action="copy-screen-brief"]'),'Copy missing');assert(document.querySelector('[data-action="download-screen-brief"]'),'Download missing');click('[data-action="close-dialog"]');});
 check('Plain introductions are compared locally without treating protected content as filler',()=>{
  const fixture=document.createElement('div');
  fixture.innerHTML='<h2>Choose a film</h2><p>Choose your film here.</p><h2>Cancel subscription</h2><p data-copy="consequence">Cancel subscription</p><h2>Save changes</h2><p role="status">Save changes</p><h2>Account balance</h2><p>Choose a film</p><h2>Open orders</h2><p data-copy="content">Open orders</p>';
  document.querySelector('#scene').append(fixture);
  try{
   const findings=api.audit().findings;
   assert(findings.some(f=>f.code==='similar-copy'&&f.message.includes('Choose your film here')),'Missed introduction');
   assert(!findings.some(f=>f.code==='duplicate-copy'&&/Cancel subscription|Save changes|Choose a film|Open orders/.test(f.message)),'Compared protected or unrelated text');
  }finally{fixture.remove();}
 });
 check('A reused action ID cannot authorize a new feature or an invisible replacement',()=>{
  api.changeFlow('invoice');
  const action=document.querySelector('#scene [data-action="review-payment"]');
  const clone=action.cloneNode(true);
  clone.removeAttribute('data-primary');clone.textContent='Compare plans';
  action.after(clone);
  try{
   assert(api.audit().findings.some(f=>f.code==='duplicate-control'),'A reused ID bypassed review');
   clone.remove();
   action.style.opacity='0';
   assert(api.audit().findings.some(f=>f.code==='missing-task-control'),'Invisible action counted as present');
  }finally{clone.remove();action.style.removeProperty('opacity');}
 });
 check('Strict review catches added UI even without feature annotations',()=>{
  api.changeFlow('invoice');
  const fixture=document.createElement('div');
  fixture.innerHTML=`<nav><a href="#other">Analytics</a></nav><aside><strong>84%</strong></aside>
   <div style="border:1px solid red"><section style="border:1px solid red">
    <h2>Choose your size</h2><p>Select a size</p><p>Tap the Save button.</p>
    <button data-primary style="background:red">Save</button><button style="background:red">Share</button>
   </section></div>`;
  document.querySelector('#scene').append(fixture);
  try{
   const codes=api.audit().findings.map(f=>f.code);
   for(const code of ['unplanned-metric','unplanned-control','unplanned-navigation','nested-frame','duplicate-instruction','obvious-instruction','competing-emphasis'])assert(codes.includes(code),'Missed '+code);
  }finally{fixture.remove();}
 });
 check('Film availability is shared without repeated captions',()=>{
  api.changeFlow('discovery');
  assert(document.querySelectorAll('#scene [data-essential="availability"]').length===1,'Expected one shared cinema');
  assert(document.querySelectorAll('#scene .poster').length===3,'Expected all films');
 });
 check('Film preview opens with native modal focus',()=>{api.changeFlow('discovery');click('[data-action="play:still"]');assert(document.querySelector('dialog')?.open,'Preview did not open');assert(document.querySelector('dialog').contains(document.activeElement),'Focus escaped modal');click('[data-action="close-dialog"]');});
 check('Top-layer dialogs escape ancestor clipping but retain internal clipping checks',()=>{click('[data-action="play:still"]');assert(!api.snapshot().controls.find(c=>c.name==='Close dialog').clipped,'Ancestor incorrectly clips native modal');const box=document.createElement('div');box.style.cssText='width:1px;height:1px;overflow:hidden';const control=document.createElement('button');control.textContent='Clipping regression fixture';control.style.cssText='width:44px;height:44px;min-width:44px';box.append(control);document.querySelector('dialog:modal').append(box);assert(api.snapshot().controls.find(c=>c.name==='Clipping regression fixture').clipped,'Internal clipping was ignored');click('[data-action="close-dialog"]');});
 check('Save film toggles and survives rendering',()=>{click('[data-action="save:still"]');assert(document.querySelector('[data-action="save:still"]').getAttribute('aria-pressed')==='true','Save did not persist');click('[data-action="save:still"]');});
 check('Mood filtering changes available films',()=>{click('[data-action="mood"][data-value="adventure"]');assert(document.querySelectorAll('.poster').length===1,'Filter not applied');click('[data-action="mood"][data-value="all"]');});
 check('Successive dialogs return focus to their own opener',()=>{api.changeFlow('invoice');const brief=document.querySelector('[data-shell="brief"]');brief.focus();brief.click();click('[data-action="close-dialog"]');assert(document.activeElement===brief,'Brief did not restore focus');const review=document.querySelector('[data-action="review-payment"]');review.focus();review.click();click('[data-action="close-dialog"]');assert(document.activeElement===review,'Invoice restored focus to a previous dialog opener');});
 check('The paying account stays distinct from the recipient through confirmation',()=>{
  api.changeFlow('invoice');
  for(const state of ['ready','confirmation']){
   if(state==='confirmation')click('[data-action="review-payment"]');
   const root=document.querySelector(state==='ready'?'#scene':'dialog:modal');
   const from=root.querySelector('[data-essential="source"]').innerText;
   const to=root.querySelector('[data-essential="destination"]').innerText;
   assert(from.includes('4421')&&to.includes('North Studio')&&!to.includes('4421'),state+' account mismatch');
  }
  click('[data-action="close-dialog"]');
 });
 check('Invoice cannot complete without a confirmation step',()=>{api.changeFlow('invoice');click('[data-action="review-payment"]');assert(api.state.state==='confirmation','Missing confirmation state');assert(document.querySelector('dialog').textContent.includes('€1,210.00'),'Missing amount');click('[data-action="close-dialog"]');assert(api.state.state==='ready','Cancel changed invoice');click('[data-action="review-payment"]');click('[data-action="confirm-payment"]');assert(api.state.state==='success','Simulation did not complete');assert(document.querySelector('#scene').textContent.includes('No money moved'),'Missing fixture disclosure');});
 check('Task can be completed and reopened',()=>{api.changeFlow('project');const input=document.querySelector('[data-task="2"]');input.click();assert(document.querySelector('[data-task="2"]').checked,'Task not complete');document.querySelector('[data-task="2"]').click();assert(!document.querySelector('[data-task="2"]').checked,'Task not reopened');});
 check('Empty task is rejected; entered text is escaped',()=>{click('[data-action="new-task"]');click('[data-action="add-task"]');assert(document.querySelector('#task-error').textContent.length>0,'Missing validation');document.querySelector('[name="taskName"]').value='<img src=x onerror=alert(1)> test';click('[data-action="add-task"]');assert(!document.querySelector('.tasks img'),'Unsafe task interpolation');assert(document.querySelector('.tasks').textContent.includes('<img'),'Task not added');});
 check('Task status filter keeps only completed items',()=>{click('[data-action="task-filter"][data-value="done"]');assert([...document.querySelectorAll('[data-task]')].every(el=>el.checked),'Incomplete task in completed list');click('[data-action="task-filter"][data-value="all"]');});
 check('The workshop distinguishes an introduction from the object',()=>{
  for(const flow of ['discovery','invoice','project']){
   api.changeFlow(flow);
   click('[data-mode="before"]');
   assert(api.audit().findings.some(f=>f.code==='intro-before-object'),flow+' missed introduction');
   click('[data-mode="after"]');
   assert(!api.audit().findings.some(f=>f.code==='intro-before-object'),flow+' flagged object-first result');
  }
 });
 check('Repeated facts stay separate from feedback and required facts',()=>{
  const fixture=document.createElement('div');
  fixture.innerHTML='<span data-fact="reference">0042</span><span data-fact="reference">0042</span><span data-fact="reference" hidden>0042</span><p data-copy="feedback" role="status"><button>Recovery fixture</button></p>';
  document.querySelector('#scene').append(fixture);
  try{
   const snapshot=api.snapshot();
   assert(snapshot.otherFacts.filter(x=>x==='reference').length===2,'Visible fact count');
   assert(!snapshot.essential.includes('reference'),'Optional fact counted as essential');
   assert(!snapshot.copy.some(i=>i.text==='Recovery fixture'),'Feedback counted as scaffolding');
   assert(api.audit().findings.some(f=>f.code==='repeated-fact'),'No duplicate warning');
  }finally{fixture.remove();}
 });
 check('Before and after retain all essential task information',()=>{for(const flow of ['discovery','invoice','project']){api.changeFlow(flow);for(const mode of ['before','after']){click(`[data-mode="${mode}"]`);const snapshot=api.snapshot();assert(api.contracts[flow].essential.every(x=>snapshot.essential.includes(x)),`${flow}/${mode} loses essential information`);}}});
 for(const flow of ['discovery','invoice','project']){api.changeFlow(flow);click('[data-mode="after"]');for(const state of api.contracts[flow].states){api.setState(state);const snapshot=api.snapshot(),audit=api.audit();evidence.push(snapshot);check(`${flow}/${state} has no blocking DOM findings`,()=>assert(audit.status==='pass',JSON.stringify(audit.findings)));}}
 api.changeFlow('discovery');
 return {schema:'design-harness.browser-tests/1',width:innerWidth,passed:results.filter(x=>x.pass).length,failed:results.filter(x=>!x.pass).length,results,evidence};
}
