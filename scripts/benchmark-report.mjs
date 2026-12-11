import {blindStudy} from './benchmark-blind.mjs';
import {writeFileSync} from 'node:fs';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {designTasks,benchmarkSeeds} from '../src/benchmark.mjs';
import {pairID,releaseReport} from '../src/release.mjs';

const read=file=>JSON.parse(readFileSync(file,'utf8'));
const models=read('examples/benchmark-models.json');
const [root='artifacts/v3',ratings]=process.argv.slice(2).filter(arg=>!arg.startsWith('--'));
const batches=[];
const gallery=existsSync(root)&&statSync(root).isFile();
if(gallery){
 const pairs=new Map();
 for(const row of read(root).runs){
  const id=pairID(row);
  if(!pairs.has(id))pairs.set(id,[]);
  pairs.get(id).push(row);
 }
 batches.push(...pairs.values());
}else for(const model of models)for(const task of Object.keys(designTasks))for(const seed of benchmarkSeeds){
 const path=join(root,model.repository.split('/')[1],model.revision,task+'-'+seed+'.review.json');
 if(existsSync(path))batches.push(read(path));
}
const report=releaseReport(models,batches,ratings?read(ratings):[]);
console.log(JSON.stringify(report,null,2));
if(process.argv.includes('--require-pass')&&report.status!=='eligible')process.exitCode=1;
if(process.argv.includes('--blind'))writeFileSync(join(gallery?dirname(root):root,'blind.html'),blindStudy(batches));
