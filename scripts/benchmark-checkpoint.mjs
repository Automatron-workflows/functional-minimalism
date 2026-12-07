import {createHash} from 'node:crypto';
import {createReadStream,readFileSync,readdirSync} from 'node:fs';
import {basename,join} from 'node:path';

export async function checkpoint(folder){
 const manifest=JSON.parse(readFileSync(new URL('../examples/benchmark-models.json',import.meta.url),'utf8'));
 const meta=JSON.parse(readFileSync(folder+'.json','utf8'));
 const pinned=manifest.find(m=>m.repository===meta.id&&m.revision===meta.sha);
 if(!pinned||pinned.repository.split('/').at(-1)!==basename(folder))throw Error('Unknown checkpoint or revision');
 const shards=readdirSync(folder).filter(f=>f.endsWith('.safetensors'));
 if(shards.length!==pinned.weights.length||!shards.length)throw Error('Wrong number of weight files');
 for(const {file,sha256} of pinned.weights){
  const hash=createHash('sha256');
  for await(const chunk of createReadStream(join(folder,file)))hash.update(chunk);
  if(hash.digest('hex')!==sha256)throw Error('Weight checksum failed for '+file);
 }
 return {id:meta.id,sha:meta.sha};
}
