/* node distances-test.cjs ../../games/cars */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {Engine,Distances,root,entries,verify}=require('./make_tables.cjs');
let count=0,steps=0,checked=0;
for(const {n,state,moves,rel} of entries()){
 const text=fs.readFileSync(path.join(root,rel),'utf8'),obj=JSON.parse(text);
 const g=Engine.solve(n,[state]),lookup=verify(n,state,g,obj);
 assert.equal(lookup([...state].reverse()),g.dist[0]);
 assert.equal(lookup([]),undefined);
 assert.equal(lookup([999,...state.slice(1)]),undefined);
 assert.equal(lookup.max,g.dist.reduce((a,b)=>Math.max(a,b),-1));
 assert.equal(lookup.max===-1,lookup.farthest===null);
 if(moves!=null)assert.equal(lookup(state),moves);
 assert.throws(()=>Distances.read(n,state,{...obj,n:0}));
 assert.throws(()=>Distances.read(n,state,{...obj,start:[9000]}));
 assert.throws(()=>Distances.read(n,state,{...obj,size:obj.size+1}));
 assert.throws(()=>Distances.read(n,state,{...obj,data:[0,...obj.data.slice(1)]}));
 // Simulate legal play using only the table and legal moves at the current state.
 // No adjacency information from the preceding BFS is used.
 let s=state;
 for(let d=lookup(s);d>0;d--){
   const next=Engine.moves(n,s).map(([a,b])=>s.map(i=>i===a?b:i)).find(t=>lookup(t)===d-1);
   assert(next,'no descending move for '+rel);
   s=next;steps++
 }
 if(lookup(s)===0)assert(s.includes(Engine.placements(n).length-1));
 count++;checked+=lookup.size
}
console.log(count,'files passed,',checked,'lookups verified,',steps,'solution moves replayed')
