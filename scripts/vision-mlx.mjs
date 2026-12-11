import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {checkpoint} from './benchmark-checkpoint.mjs';
import {visionReviewer} from '../src/vision.mjs';
import {validRating} from '../src/judgment.mjs';

function infer(folder,body){
 const dir=mkdtempSync(join(tmpdir(),'fm-vision-'));
 try{
  const input=join(dir,'images.json'),output=join(dir,'response.txt');
  writeFileSync(input,body);
  const result=spawnSync(process.env.PYTHON??'python3',['scripts/vision-mlx.py',folder,input,output],{
   timeout:300000,stdio:'inherit',env:{...process.env,HF_HUB_OFFLINE:'1',TRANSFORMERS_OFFLINE:'1'}
  });
  if(result.status!==0)throw result.error??Error('Local reviewer unavailable');
  return readFileSync(output,'utf8');
 }finally{rmSync(dir,{recursive:true,force:true});}
}

// Reuse a complete reply only for the same weights, prompt, references and rendered pixels.
export async function localReviewer(folder,onReply=()=>{},cacheDir){
 const {id:model,sha}=await checkpoint(folder);
 const version=createHash('sha256').update(sha).update(readFileSync(new URL('./vision-mlx.py',import.meta.url))).digest('hex');
 if(cacheDir)mkdirSync(cacheDir,{recursive:true});
 return {id:model,async review(input){
  let raw,cache,hit=false;
  const adapter=visionReviewer({model,endpoint:'http://localhost',request:async(_,options)=>{
   const key=createHash('sha256').update(version).update(options.body).digest('hex');
   cache=cacheDir&&join(cacheDir,key+'.json');
   hit=cache&&existsSync(cache);
   raw=hit?readFileSync(cache,'utf8'):infer(folder,options.body);
   onReply(raw);
   return {ok:true,json:async()=>({model,choices:[{message:{content:raw}}]})};
  }});
  let complete=false;
  try{
   const result=await adapter.review(input);
   complete=Object.keys(input.screens).every(slot=>validRating(result[slot]))&&
    ['A','B','tie','neither'].includes(result.preference)&&typeof result.reason==='string'&&result.reason.trim().length>=8;
   return result;
  }finally{
   if(cache&&raw&&!hit)writeFileSync(complete?cache:cache+'.incomplete-'+Date.now(),raw);
  }
 }};
}
