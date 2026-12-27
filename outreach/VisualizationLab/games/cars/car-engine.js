/*
 * State Atlas. Exact graph of straight, unobstructed slides, board size 3..6.
 * Each state is the sorted list of active placement indices. The goal is the
 * last placement. An arbitrary-length slide and its reverse form one edge.
 * This module keeps individual goals, so that every displayed board can be
 * reconstructed. Identifying their vertices is a separate display operation.
 */
function createCarEngine() {
  'use strict';
  const bySize = new Map();
  function tables(n) {
    if (!Number.isInteger(n) || n < 3 || n > 6) throw new RangeError('BOARD_SIZE');
    if (bySize.has(n)) return bySize.get(n);
    const features = [];
    for (const o of ['H','V']) for (const l of [2,3])
      for (let r=0; r<=n-(o==='V'?l:1); r++) for (let c=0; c<=n-(o==='H'?l:1); c++)
        features.push([r,c,o,l]);
    const target = features.length;
    for (let c=0;c<n-1;c++) features.push([2,c,'H',2]);
    const size = features.length;
    const lo = new Uint32Array(size), hi = new Uint32Array(size);
    const keys = new Float64Array(size), rays = [];
    for (let i=0;i<size;i++) {
      const [r,c,o,l] = features[i], v = o==='V';
      for (let k=0;k<l;k++) {
        const cell = r*n+c+k*(v?n:1);
        if (cell < 30) lo[i] |= (1<<cell);
        else hi[i] |= (1<<(cell-30));
      }
      const pos = v?r:c, lane = v?n+c:r, stride = v?n:1;
      // Along each lane, the order, number and lengths of vehicles never
      // change during a slide. A bit for each nonzero starting position is
      // therefore sufficient. Position 0 is recovered from the lane count.
      // There are at most 2*n*(n-2) = 48 bits. Sums and differences below
      // are exact JavaScript integers. Keys are local to a single BFS.
      keys[i] = pos===0 ? 0 : 2**(lane*(n-2)+pos-1);
      const left = [], right = [];
      for (let k=1;k<=pos;k++) left.push(i-k*stride);
      for (let k=1;k<=n-l-pos;k++) right.push(i+k*stride);
      rays.push([left,right]);
    }
    const t = {n,features,target,size,lo,hi,keys,rays};
    bySize.set(n,t);
    return t;
  }
  function placements(n) {
    return tables(n).features.map(a=>a.slice());
  }
  function valid(t,raw) {
    if (!Array.isArray(raw) || !raw.length || raw.length>Math.floor(t.n*t.n/2))
      throw new TypeError('INVALID_STATE');
    let l=0,h=0,targets=0;
    for (const i of raw) {
      if (!Number.isInteger(i) || i<0 || i>=t.size) throw new RangeError('INVALID_PLACEMENT');
      if ((l&t.lo[i]) || (h&t.hi[i])) throw new RangeError('OVERLAP');
      l|=t.lo[i]; h|=t.hi[i];
      if (i>=t.target) targets++;
    }
    if (targets!==1) throw new RangeError('TARGET_COUNT');
    return raw.slice().sort((a,b)=>a-b);
  }
  function key(t,s) {
    let code=0;
    for (const i of s) code+=t.keys[i];
    return code;
  }
  function each(t,s,accept) {
    let occupiedL=0, occupiedH=0, code=0;
    const {lo,hi,keys,rays}=t;
    for (let k=0;k<s.length;k++) {
      const i=s[k];
      occupiedL|=lo[i]; occupiedH|=hi[i]; code+=keys[i];
    }
    for (let k=0;k<s.length;k++) {
      const i=s[k], l=occupiedL^lo[i], h=occupiedH^hi[i], base=code-keys[i];
      for (let dir=0;dir<2;dir++) {
        const ray=rays[i][dir];
        for (let a=0;a<ray.length;a++) {
          const j=ray[a];
          if ((l&lo[j]) || (h&hi[j])) break; // no jumping over a vehicle
          accept(k,i,j,base+keys[j]);
        }
      }
    }
  }
  function moves(n,s) {
    const t=tables(n), result=[];
    each(t,valid(t,s),(_,i,j)=>result.push([i,j]));
    return result;
  }
  function replace(s,k,to) {
    const next=s.slice();
    while (k>0 && next[k-1]>to) { next[k]=next[k-1]; k--; }
    while (k+1<next.length && next[k+1]<to) { next[k]=next[k+1]; k++; }
    next[k]=to;
    return next;
  }
  function solve(n,seeds,limit=700000) {
    const t=tables(n), states=[], roots=[], row=[0];
    if (!Array.isArray(seeds) || !seeds.length) throw new TypeError('MISSING_SEEDS');
    if (!Number.isSafeInteger(limit) || limit<=0 || limit>700000) throw new RangeError('STATE_LIMIT');
    // Build both directions of each edge in row order, with no object per arc.
    let links = new Uint32Array(512), used=0, current=null;
    const ids=new Map();
    function accept(k,from,to,code) {
      let v=ids.get(code);
      if (v===undefined) {
        v=states.length;
        if (v>=limit) throw new RangeError('STATE_LIMIT');
        ids.set(code,v);
        states.push(replace(current,k,to));
      }
      if (used===links.length) {
        const larger=new Uint32Array(2*links.length); larger.set(links); links=larger;
      }
      links[used++]=v;
    }
    for (const raw of seeds) {
      const seed=valid(t,raw);
      // A new seed can lie in a previously explored component. Test by its
      // actual placement list, since different lane types can share keys.
      const known=states.findIndex(s=>s.length===seed.length && seed.every((x,j)=>x===s[j]));
      if (known!==-1) { roots.push(known); continue; }
      const start=states.length;
      if (start>=limit) throw new RangeError('STATE_LIMIT');
      roots.push(start); states.push(seed);
      ids.clear(); ids.set(key(t,seed),start);
      for (let u=start;u<states.length;u++) {
        current=states[u];
        each(t,current,accept);
        row.push(used);
      }
    }
    ids.clear();
    const N=states.length, offsets=Uint32Array.from(row), neighbors=links.slice(0,used);
    links=null;
    const edges=null, dist=new Array(N).fill(-1);
    const queue=new Uint32Array(N);
    let tail=0;
    for (let i=0;i<N;i++) {
      const s=states[i];
      if (s[s.length-1]===t.size-1) { dist[i]=0; queue[tail++]=i; }
      if (edges) for (let k=offsets[i];k<offsets[i+1];k++) {
        const j=neighbors[k];
        if (i<j) edges.push([i,j]);
      }
    }
    // Multi-source BFS gives distances to the nearest goal. Unvisited
    // states are impossible, since every edge is reversible.
    for (let h=0;h<tail;h++) {
      const i=queue[h];
      for (let k=offsets[i];k<offsets[i+1];k++) {
        const j=neighbors[k];
        if (dist[j]===-1) { dist[j]=dist[i]+1; queue[tail++]=j; }
      }
    }
    return {n,states,edges,dist,roots,offsets,neighbors,edgeCount:used/2};
  }
  // 6 x 6: only the current component goes into RAM. Use the same move order
  // as solve(), since the catalogue numbers starts within a layer by BFS order.
  // Search with an exact 48-bit lane key, and store each board as a contiguous
  // row of sorted one-byte placement indices, including its target.
  function compact(seedRaw) {
    const t=tables(6), seed=valid(t,seedRaw), width=seed.length, limit=700000;
    const {lo,hi,keys,rays}=t;
    let capacity=256, count=1, used=0;
    let rows=new Uint8Array(capacity*width), codes=new Float64Array(capacity);
    let offsets=new Uint32Array(capacity+1), slots=new Uint32Array(2*capacity);
    function slot(code) {
      // The hash only locates a bucket. Match the entire key on collisions.
      const mask=slots.length-1;
      let h=(code|0)^Math.imul(Math.floor(code/4294967296),0x9e3779b1);
      h=Math.imul(h^(h>>>16),0x7feb352d);
      h=Math.imul(h^(h>>>15),0x846ca68b);
      h=(h^(h>>>16))&mask;
      while(slots[h] && codes[slots[h]-1]!==code)h=(h+1)&mask;
      return h
    }
    function grow(arr,size) {
      const next=new arr.constructor(size);
      next.set(arr);return next
    }
    function reserve(){
      if(capacity===limit)throw new RangeError('STATE_LIMIT');
      capacity=Math.min(limit,2*capacity);
      rows=grow(rows,capacity*width);
      codes=grow(codes,capacity);
      offsets=grow(offsets,capacity+1);
      if(capacity*3>slots.length*2){
        slots=new Uint32Array(slots.length*2);
        for(let i=0;i<count;i++)slots[slot(codes[i])]=i+1
      }
    }
    // A row/column contains at most r(6-2r) <= 4 slides for r vehicles,
    // giving at most 48 per board. Grow in place on browsers with resizable
    // buffers. Older browsers also have a bounded, ordinary-array fallback.
    let links;
    const maxArcs=limit*48;
    if(typeof ArrayBuffer.prototype.transferToFixedLength==='function' &&
       typeof ArrayBuffer.prototype.resize==='function'){
      try{links=new Uint32Array(new ArrayBuffer(4096,{maxByteLength:4*maxArcs}))}catch(_){}
    }
    if(!links)links=new Uint32Array(1024);
    function growLinks(){
      const length=Math.min(maxArcs,links.length*2);
      if(links.buffer.resizable)links.buffer.resize(length*4);
      else links=grow(links,length)
    }
    rows.set(seed);codes[0]=key(t,seed);slots[slot(codes[0])]=1;
    for(let i=0;i<count;i++){
      const start=i*width,end=start+width;
      let occupiedL=0,occupiedH=0;
      for(let k=start;k<end;k++){occupiedL|=lo[rows[k]];occupiedH|=hi[rows[k]]}
      const code=codes[i];
      for(let k=start;k<end;k++){
        const from=rows[k],l=occupiedL^lo[from],h=occupiedH^hi[from],base=code-keys[from];
        for(let dir=0;dir<2;dir++){
          const ray=rays[from][dir];
          for(let a=0;a<ray.length;a++){
            const to=ray[a];
            if((l&lo[to])||(h&hi[to]))break;
            const candidate=base+keys[to];
            let bucket=slot(candidate),j=slots[bucket]-1;
            if(j<0){
              if(count===capacity){reserve();bucket=slot(candidate)}
              j=count++;slots[bucket]=j+1;codes[j]=candidate;
              // Reinsert the shifted placement, keeping indices sorted.
              const out=j*width;
              for(let r=0;r<width;r++)rows[out+r]=rows[start+r];
              let p=out+(k-start);
              while(p>out&&rows[p-1]>to){rows[p]=rows[p-1];p--}
              while(p+1<out+width&&rows[p+1]<to){rows[p]=rows[p+1];p++}
              rows[p]=to
            }
            if(used===links.length)growLinks();
            links[used++]=j
          }
        }
      }
      offsets[i+1]=used
    }
    codes=null;
    // The slot array can now serve as a queue for the multi-source BFS.
    const dist=new Int16Array(count).fill(-1);
    let tail=0;
    for(let i=0;i<count;i++)if(rows[(i+1)*width-1]===t.size-1){
      slots[tail++]=i;dist[i]=0
    }
    for(let head=0;head<tail;head++){
      const i=slots[head],next=dist[i]+1;
      for(let p=offsets[i];p<offsets[i+1];p++){
        const j=links[p];
        if(dist[j]===-1){
          if(next>32767)throw new RangeError('DISTANCE_LIMIT');
          slots[tail++]=j;dist[j]=next
        }
      }
    }
    slots=null;
    function trim(a,length){
      if(a.buffer.transferToFixedLength){
        return new a.constructor(a.buffer.transferToFixedLength(length*a.BYTES_PER_ELEMENT))
      }
      return a.length===length?a:a.slice(0,length)
    }
    return {n:6,packed:[trim(rows,count*width)],widths:[width],dist,roots:[0],
            edges:null,offsets:trim(offsets,count+1),neighbors:trim(links,used),edgeCount:used/2}
  }
  function compactJob(first,second,compare,example){
    const d=compact(first);
    if(!compare)return d;
    const cls=+(d.dist[0]<0);
    let b=second?compact(second):null;
    if(!b||+(b.dist[0]<0)===cls){
      b=null;
      b=compact(example[1-cls])
    }
    const cut=d.dist.length,start=d.neighbors.length,N=cut+b.dist.length;
    if(N>700000)throw new RangeError('STATE_LIMIT');
    // Keep the two blocks distinct. They may have different row widths.
    const dist=new Int16Array(N),offsets=new Uint32Array(N+1),
          neighbors=new Uint32Array(start+b.neighbors.length);
    dist.set(d.dist);dist.set(b.dist,cut);offsets.set(d.offsets);neighbors.set(d.neighbors);
    for(let i=1;i<b.offsets.length;i++)offsets[cut+i]=start+b.offsets[i];
    for(let i=0;i<b.neighbors.length;i++)neighbors[start+i]=cut+b.neighbors[i];
    return {n:6,packed:[d.packed[0],b.packed[0]],widths:[d.widths[0],b.widths[0]],
            dist,roots:[0,cut],edges:null,offsets,neighbors,edgeCount:neighbors.length/2}
  }
  function transfers(d){
    const arrays=[d.neighbors,d.offsets];
    if(d.packed)arrays.push(d.dist,...d.packed);
    return arrays.map(a=>a.buffer)
  }
  function expand(d){
    if(!d.packed)return d;
    const {packed,widths,roots}=d,N=d.dist.length;
    const cut=roots.length===2?roots[1]:N;
    // Present ordinary state arrays on demand. A bounded cache helps repeated
    // reads by plotting and move previews without materializing all N states.
    const cache=new Array(2048),tags=new Int32Array(cache.length).fill(-1);
    function get(i){
      const k=i&2047;
      if(tags[k]===i)return cache[k];
      const b=+(i>=cut),buf=packed[b],w=widths[b],pos=(i-roots[b])*w,state=new Array(w);
      for(let j=0;j<w;j++)state[j]=buf[pos+j];
      tags[k]=i;cache[k]=state;return state
    }
    function index(p){
      if(typeof p!=='string')return -1;
      const i=p>>>0;
      return i<N&&String(i)===p?i:-1
    }
    d.states=N<=2500?Array.from({length:N},(_,i)=>get(i)):new Proxy([],{
      get(a,p,r){
        if(p==='length')return N;
        const i=index(p);
        return i>=0?get(i):Reflect.get(a,p,r)
      },
      has(a,p){return index(p)>=0||Reflect.has(a,p)}
    });
    delete d.widths;delete d.packed;
    return d
  }
  function slice(d,center,limit=900) {
    const N=d.states.length, {offsets,neighbors}=d;
    if (!Number.isInteger(center)||center<0||center>=N) throw new RangeError('INVALID_CENTER');
    if (!Number.isSafeInteger(limit)||limit<0) throw new RangeError('SLICE_LIMIT');
    if (limit===0) return [];
    const visited = new Uint8Array(N), ids=[center];
    visited[center]=1;
    for (let a=0;a<ids.length && ids.length<limit;a++) {
      const u=ids[a];
      for (let k=offsets[u];k<offsets[u+1] && ids.length<limit;k++) {
        const v=neighbors[k];
        if (!visited[v]) { visited[v]=1; ids.push(v); }
      }
    }
    return ids;
  }
  // Jacobi diagonalization of a real symmetric matrix. At most 113 columns.
  function pcaBinary(D,states){return PCA.pcaBinary(D,states)}
  function pca(n,states){return pcaBinary(tables(n).size,states)}
  return Object.freeze({placements,moves,pca,pcaBinary,solve,slice,compactJob,expand,transfers});
}
const Engine=createCarEngine();
