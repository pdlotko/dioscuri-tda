/*
 * node check_engine.cjs ../../games/cars
 * Test all 6×6 examples against the original uncompressed reference solver.
 * Node 18 or newer. This test transfers ArrayBuffers, as in the browser.
 */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.argv[2]||path.resolve(__dirname,'../../games/cars');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const engine=Function(read('car-engine.js')+';return Engine')();
const pack=JSON.parse(read('autka-poziomy.json')),examples=pack.examples[6][0];
let cases=0,vertices=0;
function solve(first,second,compare){
  const d=engine.compactJob(first,second,compare,examples);
  const transfer=engine.transfers(d),bytes=transfer.reduce((a,b)=>a+b.byteLength,0);
  const g=engine.expand(structuredClone(d,{transfer}));
  assert(transfer.every(b=>b.byteLength===0));
  assert(Array.isArray(g.states));
  assert.equal(g.states.length,g.dist.length);
  assert.equal(g.neighbors.length,g.offsets.at(-1));
  assert.equal(g.neighbors.length,g.edgeCount*2);
  return {g,bytes}
}
function verify(first,second=null,compare=false) {
  const {g}=solve(first,second,compare);
  let old=engine.solve(6,[first]);
  if(compare){
    const cls=+(old.dist[0]<0);
    const other=second&&+(engine.solve(6,[second]).dist[0]<0)!==cls?second:examples[1-cls];
    old=engine.solve(6,[first,other]);
  }
  assert.deepEqual(g.roots,old.roots);
  assert.deepEqual(g.offsets,old.offsets);
  assert.deepEqual(g.neighbors,old.neighbors);
  assert.equal(old.states.length,g.states.length);
  assert.equal(g.dist.length,old.dist.length);
  for(let i=0;i<g.dist.length;i++){
    assert.equal(g.dist[i],old.dist[i]);
    const x=g.states[i],y=old.states[i];assert.equal(x.length,y.length);
    for(let j=0;j<x.length;j++)assert.equal(x[j],y[j]);
  }
  assert.deepEqual(g.states.at(-1),old.states.at(-1));
  assert.deepEqual(g.states.map((s,i)=>s[0]+i).slice(-5),old.states.map((s,i)=>s[0]+i).slice(-5));
  assert.equal(g.states.findIndex(s=>s.join(',')===first.join(',')),0);
  cases++;vertices+=g.states.length;
}
const large=[2,4,9,17,24,29,54,70,71,81,108];
const levels=pack.levels.filter(a=>a.n===6);
for(const a of levels)verify(a.state);
for(const pair of pack.examples[6]){
   verify(pair[0],pair[1],true);verify(pair[1],null,true);
}
if(levels.length)verify(levels[0].state,examples[0],true);
console.log('Reference checks:',cases,'cases,',vertices,'vertices including repeats.');
const {g,bytes}=solve(large,null,false);
assert.equal(g.states.length,359703);
assert.equal(g.edgeCount,3367145);
assert.equal(g.dist[0],7);
for(let i=0;i<g.states.length;i+=Math.ceil(g.states.length/1024)){
  const state=g.states[i],moves=engine.moves(6,state);
  assert.equal(moves.length,g.offsets[i+1]-g.offsets[i]);
  for(let j=0;j<moves.length;j++){
    const [a,b]=moves[j],target=g.neighbors[g.offsets[i]+j];
    assert.deepEqual(state.map(x=>x===a?b:x).sort((a,b)=>a-b),g.states[target]);
    assert(Math.abs(g.dist[i]-g.dist[target])<=1);
  }
}
console.log('Large component:',g.states.length,'vertices,',g.edgeCount,'edges,',bytes,'bytes transferred.');
