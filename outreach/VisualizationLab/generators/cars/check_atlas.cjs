/* node check_atlas.cjs
   Tests data integrity, ordinal ranges, and the complete saved edge sets.
   No external packages. Node 18 or newer. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.argv[2]||path.resolve(__dirname,'../../games/cars');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const lib=read('cars.js'),engine=read('car-engine.js');
function section(a,b){const x=lib.indexOf(a),y=lib.indexOf(b,x+1);assert(x>=0&&y>x);return lib.slice(x,y)}
const {Engine,Positions,AtlasCodec}=Function(engine+'\n'+section('const Positions=','const Distances=')+'\n'+section('const AtlasCodec=','const CarAtlas=')+'\nreturn {Engine,Positions,AtlasCodec}')();
const meta=AtlasCodec.validate(JSON.parse(read('plansze/manifest.json')));
function data(p){
  const buf=fs.readFileSync(path.join(root,'plansze',p.file));AtlasCodec.verify(buf,p);
  return buf
}
let weighted=0,total=0,vertices=0,stored=0,compressed=0,seen={};
const records=new Map();
for(const p of meta.parts){
 const b=data(p);
 if(p.n<6)continue;
 const counts=new Float64Array(p.m-2);
 let at=12,rank=0;
 function variable(){
   let x=0,r=1,c;
   do{assert(at<b.length&&r<=2**35);c=b[at++];x+=(c&127)*r;r*=128}while(c>=128);
   return x
 }
 for(let i=0;i<p.reps;i++){
   const k=variable();if(!k)throw Error('Zero delta');
   rank+=k;
   if(!i)assert(rank>(seen[p.m]||0));
   for(let j=0;j<counts.length;j++)counts[j]+=variable()+1;
   if(p.m>=40)records.set(rank,p.m);
 }
 seen[p.m]=rank;
 assert(rank<=29873484757);assert.equal(at,b.length);assert.deepEqual([...counts],p.counts);
 compressed+=p.reps
}
for(const [id,p] of Object.entries(meta.levels)){
 const layer=JSON.parse(data(p)), {n,moves:d,blocks}=layer;
 assert.equal(id,n+'-'+d);assert.equal(layer.total,meta.totals[n][d]);
 let first=1;
 for(const [a,z,name] of blocks){
   const part=meta.parts.find(t=>t.file===name);
   assert.equal(a,first);assert.equal(part.n,n);assert.equal(z-a+1,AtlasCodec.weight(part,d));
   first=z+1;
 }
 assert.equal(first,layer.total+1);
 // First, middle, last and two interior ordinals of each exact-distance list.
 for(const ordinal of new Set([1,layer.total,Math.ceil(layer.total*.33),Math.ceil(layer.total*.57),Math.ceil(layer.total*.73)])){
   const [a,z,name]=blocks.find(([a,z])=>a<=ordinal&&ordinal<=z);
   const part=meta.parts.find(t=>t.file===name);
   const rec=AtlasCodec.lookup(data(part),part,d,ordinal-a+1);
   const seed=Positions.unrank(n,rec.rank);
   assert.equal(Positions.rank(n,seed),rec.rank);
   const g=n===6?Engine.expand(Engine.compactJob(seed,null,false,null)):Engine.solve(n,[seed]);
   assert.equal(g.dist[0],part.m);
   let count=0,target=-1;
   for(let i=0;i<g.dist.length;i++)if(g.dist[i]===d){if(++count===rec.ordinal)target=i}
   if(n===6)assert.equal(count,rec.layer);
   assert(target>=0);assert.equal(g.dist[target],d);weighted++;vertices+=g.dist.length;
 }
 total+=layer.total;
}
for(const [s,p] of Object.entries(meta.graphs)){
 const r=Number(s),seed=Positions.unrank(6,r);
 const g=AtlasCodec.graph(data(p),p,seed);
 const ref=Engine.expand(Engine.compactJob(seed,null,false,null));
 assert.equal(g.edgeCount,ref.edgeCount);assert.deepEqual(g.offsets,ref.offsets);assert.deepEqual(g.dist,ref.dist);
 assert(g.dist[0]<40||records.get(r)===g.dist[0]);
 for(let i=0;i<g.dist.length;i++){
   const u=g.states[i],v=ref.states[i];
   if(u.length!==v.length||u.some((x,j)=>x!==v[j]))throw Error('Unexpected vertex '+s+' '+i);
   const lo=g.offsets[i],hi=g.offsets[i+1];
   const expected=ref.neighbors.slice(lo,hi).sort();
   for(let k=lo;k<hi;k++)if(g.neighbors[k]!==expected[k-lo])throw Error('Unexpected edge '+s+' '+i);
 }
 stored+=g.dist.length;
}
if(meta.complete&&meta.totals[6]){
 assert.equal(meta.totals[6][51],3);
 if(Object.keys(meta.graphs).length===records.size)assert([...records.keys()].every(r=>meta.graphs[r]));
}
console.log({levelFiles:Object.keys(meta.levels).length,parts:meta.parts.length,compressedComponents:compressed,totalBoards:total,ordinalTests:weighted,verticesInTests:vertices,storedGraphs:Object.keys(meta.graphs).length,checkedGraphVertices:stored});
