// Optional release check. Use the host's Playwright installation and Chrome.
import {createRequire} from 'node:module';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {productHTML,productReference,productData,mountProduct} from '../src/product-views.mjs';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const {runs,scoped}=JSON.parse(await readFile('demo/experiment.json','utf8'));
const paired=process.argv.includes('--pairs');
const records=paired?JSON.parse(await readFile('demo/pairs.json','utf8')):null;
const samples=paired?[...records.runs,...records.explore].filter(r=>Object.hasOwn(productData,r.product))
 .map(({product,raw,seed,model,mode})=>({product,raw,seed,model,condition:mode,mode:'paired'})):[...runs,...scoped,...runs.filter(r=>r.mode==='free').map(r=>({...r,mode:'original'})),
 ...Object.keys(productData).map(product=>({product,mode:'reference'}))];
const photos={};
for(const [id,file] of [['shop','alder'],['stay','havn']])photos[id]='data:image/webp;base64,'+(await readFile('demo/assets/'+file+'.webp')).toString('base64');
const browser=await chromium.launch({channel:'chrome',timeout:90000});
const report=[];
try{
 const page=await browser.newPage({reducedMotion:'reduce'});
 await page.setContent(`<style>body{margin:0}iframe{border:0;width:100%;height:100vh}</style><iframe sandbox="allow-same-origin"></iframe>
 <script>const productData=${JSON.stringify(productData)};${mountProduct.toString()}</script>`);
 const press=key=>page.keyboard.press(key);
 for(const width of [320,390,760,761,1024,1440]){
  await page.setViewportSize({width,height:width===320?430:width===390?560:width===1440?760:610});
  for(const {product,raw,mode,seed,model,condition} of samples){
   const html=mode==='reference'?productReference(product,photos[product]):productHTML(product,mode,raw,photos[product]);
   const result={product,mode,model,seed,width,condition};
   try{
    await page.evaluate(html=>new Promise(resolve=>{
     const f=document.querySelector('iframe');
     f.onload=()=>{
      const doc=f.contentDocument;
      mountProduct(doc);
      doc.querySelector('input:checked,[data-minus]').focus();
      resolve();
     };
     f.srcdoc=html;
    }),html);
    const state=()=>page.evaluate(()=>{
     const d=document.querySelector('iframe').contentDocument;
     return [d.querySelector('output').value,d.activeElement.textContent.trim(),d.querySelector('.primary').textContent];
    });
    if(product==='timer'){
     await press('Space');assert.equal((await state())[0],'04:00');
     await press('Tab');await press('Space');assert.equal((await state())[0],'05:00');
     await press('Tab');await press('Enter');assert.equal((await state())[2],'Pause');
     await press('Space');assert.equal((await state())[2],'Resume');
     await press('Enter');await press('Tab');await press('Enter');
     assert.deepEqual(await state(),['05:00','Reset','Start']);
    }else{
     await press('ArrowRight');await press('Tab');
     assert.equal((await state())[0],productData[product].prices[1]);
     await press('Enter');assert.equal((await state())[1],'Back');
     await press('Enter');assert.equal((await state())[1],productData[product].action);
     assert.equal((await state())[0],productData[product].prices[1]);
    }
   }catch(error){result.error=error.message.slice(0,220);}
   report.push(result);
  }
  console.log(width,report.length,'checked',report.filter(r=>r.error).length,'failed');
 }
}finally{
 await browser.close();
 await mkdir('artifacts',{recursive:true});
 await writeFile(paired?'artifacts/paired-keyboard.json':'artifacts/keyboard.json',JSON.stringify(report,null,2)+'\n');
}
const failures=report.filter(r=>r.error);
if(failures.length){console.table(failures.slice(0,3));process.exitCode=1;}
