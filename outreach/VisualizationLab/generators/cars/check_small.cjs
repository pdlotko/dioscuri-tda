/* node check_small.cjs [--full]
 * Checks the flat, little-endian catalogues produced by catalogue_small.cpp
 * with the default minimum of three slides against the browser solver.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname,'../../games/cars');
const dir = path.join(root,'plansze');
const full = process.argv.includes('--full');
const source = f=>fs.readFileSync(path.join(root,f),'utf8');
const lib = source('cars.js');
const rank = lib.slice(lib.indexOf('const Positions='),lib.indexOf('const Distances='));
const {Engine,Positions} = Function(source('car-engine.js')+'\n'+rank+'\nreturn {Engine,Positions}')();
const hist={3:[48,29,7,2],4:[4592,2682,1219,673,194,64,17,3],
    5:[3008028,1769165,1324048,609400,245958,84058,36062,14952,6162,2396,1164,864,798,684,482,260,78,12,8,6,2]};
for(const n of [3,4,5]){
  const size=Positions.size(n),dist=new Uint8Array(size+1),seen=new Uint8Array(size+1);
  let rows=0,searches=0,reached=0,checked=0;
  let samples=[];
  for(let d=3;d<hist[n].length;d++){
    const name='cars-'+n+'-'+('0'+d).slice(-2)+'.bin';
    const buf=Buffer.concat(fs.readdirSync(dir).filter(v=>v===name||v.startsWith(name.slice(0,-4)+'-')).sort().map(v=>fs.readFileSync(path.join(dir,v)))), count=hist[n][d];
    assert.equal(buf.length,4*count);
    let prev=0;
    for(let i=0;i<count;i++){
      const rank=buf.readUInt32LE(4*i);
      assert(rank>prev && rank<=size);
      assert.equal(dist[rank],0);
      dist[rank]=d;
      prev=rank;
      rows++;
      if(i===0 || i===count-1 || n<5 || count<65 || i%Math.ceil(count/64)===0) samples.push(rank);
    }
  }
  function visit(rank){
    if(!dist[rank]||seen[rank])return;
    const state=Positions.unrank(n,rank);
    assert.equal(Positions.rank(n,state),rank);
    const g=Engine.solve(n,[state]);
    assert.equal(g.dist[0],dist[rank]);
    searches++;
    for(let i=0;i<g.states.length;i++){
      const r=Positions.rank(n,g.states[i]);
      assert(r>=1 && r<=size);
      assert.equal(seen[r],0);
      seen[r]=1; reached++;
      assert.equal(dist[r],g.dist[i]>=3?g.dist[i]:0);
      if(dist[r])checked++;
    }
  }
  if(full) for(let rank=1;rank<=size;rank++)visit(rank);
  else samples.forEach(visit);
  if(full || n<5) assert.equal(checked,rows);
  console.log({n,rows,searches,reached,checked});
}
