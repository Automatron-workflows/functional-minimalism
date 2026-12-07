import {spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {checkpoint} from './benchmark-checkpoint.mjs';
import {visionReviewer} from '../src/vision.mjs';

// Use the same anonymous multimodal request as the connected adapter, without a server.
export async function localReviewer(folder,onReply=()=>{}){
 const {id:model}=await checkpoint(folder);
 return visionReviewer({model,endpoint:'http://localhost',request:async(_,options)=>{
  const dir=mkdtempSync(join(tmpdir(),'fm-vision-'));
  const input=join(dir,'images.json'),output=join(dir,'response.txt');
  try{
   writeFileSync(input,options.body);
   const result=spawnSync(process.env.PYTHON??'python3',['scripts/vision-mlx.py',folder,input,output],{
    timeout:300000,stdio:'inherit',env:{...process.env,HF_HUB_OFFLINE:'1',TRANSFORMERS_OFFLINE:'1'}
   });
   if(result.status!==0)throw result.error??Error('Local reviewer unavailable');
   const content=readFileSync(output,'utf8');
   onReply(content);
   return {ok:true,json:async()=>({model,choices:[{message:{content}}]})};
  }finally{rmSync(dir,{recursive:true,force:true});}
 }});
}
