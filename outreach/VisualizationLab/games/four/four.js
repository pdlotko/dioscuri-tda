// Four in a line. The board and the graphs share one game state.
(function startFour(){
'use strict';
let screenMode = 'explore';
async function fetchGraph(file){
 const r=await fetch('./'+file);
 if(!r.ok)throw Error(file);
 const a=new Uint8Array(await r.arrayBuffer());
 if(a[0]===31&&a[1]===139)return new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
 return JSON.parse(new TextDecoder().decode(a))
}
const bridgeArchive={"4":"bridges4-0936c4f8db.gz","5":"bridges5-f1b856de0a.gz","6":"bridges6-254caf8d05.gz","mirror":"bridgesmirror-cd2bb3d94f.gz","clean5":"bridgesclean5-213896cab0.gz","clean6":"bridgesclean6-6b3d2df79f.gz","template4":"bridgestemplate4-e0ff99da36.gz","template5":"bridgestemplate5-0e21fd8569.gz","template6":"bridgestemplate6-7672e6da62.gz","template7":"bridgestemplate7-9bd6410ad4.gz","template8":"bridgestemplate8-02afd732d0.gz","templateshort4":"bridgestemplateshort4-3ed9a5b797.gz","rect4x5":"bridgesrect4x5-080bab0fde.gz","rect4x6":"bridgesrect4x6-61de4564b5.gz","rect5x4":"bridgesrect5x4-63087c14b6.gz","rect5x6":"bridgesrect5x6-64fb2eb7b4.gz","rect6x4":"bridgesrect6x4-40ee05af8b.gz","rect6x5":"bridgesrect6x5-c23f5f57bc.gz","rect7x4":"bridgesrect7x4-2ab36b010f.gz","rect7x5":"bridgesrect7x5-feb2e98b7b.gz","rect7x6":"bridgesrect7x6-ab011ac4b0.gz","rect8x4":"bridgesrect8x4-bc0300600f.gz","rect8x5":"bridgesrect8x5-c62834887d.gz","rect8x6":"bridgesrect8x6-2902afec40.gz"};
const bridgeMeta=[{"free":false,"mirror":false,"n":4,"N":86172,"E":165021,"ply":0,"result":3,"paths":13575245},{"n":4,"ply":0,"free":true,"N":161029,"E":304574,"result":3,"paths":47982540},{"free":false,"mirror":false,"n":5,"N":174,"E":231,"ply":17,"result":2,"paths":193},{"free":false,"mirror":false,"n":6,"N":173,"E":221,"ply":26,"result":1,"paths":187},{"free":false,"mirror":true,"n":5,"N":2536,"E":4841,"ply":14,"result":1,"paths":26114},{"free":true,"mirror":false,"n":5,"N":470,"E":680,"ply":17,"result":2,"paths":1093},{"free":true,"mirror":false,"n":6,"N":267,"E":311,"ply":26,"result":1,"paths":304}];
const storeB={};async function getBridge(n){return storeB[n]??=await fetchGraph(bridgeArchive[n])}
function getBook(name){const a=document.createElement('a');a.href='../../generators/'+name;a.download=name;a.click()}
/*
 * Four in a line · optional forbidden cells
 * A position is encoded by a row-major array, with row 0 at the top.
 * A forbidden cell (3) cannot hold a counter. Gravity skips these cells,
 * but winning segments must be consecutive in the actual grid.
 * n counts columns. The optional final argument counts rows.
 */
const Lines = (() => {
  'use strict';
  function area(n,height) {
    if (!Number.isInteger(n) || n<4 || n>8 || !Number.isInteger(height) || height<4 || height>6)
      throw new RangeError('BOARD_SIZE');
    return n*height;
  }

  function setup(n,blocked=undefined,height=n) {
    const count=area(n,height);
    // Preserve the three original square demonstrations when the mask is
    // omitted. Rectangles default to unrestricted play, as does explicit [].
    if (blocked===undefined) blocked = n!==height ? [] : n===4 ? [9] : n===5 ? [12] : [14,21];
    if (!Array.isArray(blocked) || blocked.length>count) throw new RangeError('BLOCKED_CELLS');
    const seen=new Set();
    for (const i of blocked) {
      if (!Number.isInteger(i) || i<0 || i>=count || seen.has(i)) throw new RangeError('BLOCKED_CELLS');
      seen.add(i);
    }
    return {n,k:4,blocked:blocked.slice().sort((a,b)=>a-b)};
  }

  function empty(n,mask,height) {
    const {blocked}=setup(n,mask,height);
    const cells=new Array(n*height).fill(0);
    for (const i of blocked) cells[i]=3;
    const legal=[];
    for(let c=0;c<n;c++){
      for(let j=c;j<cells.length;j+=n)if(cells[j]===0){legal.push(c);break}
    }
    return {cells,turn:1,winner:legal.length?0:3,legal,line:[],ply:0};
  }

  // At a first win every new winning segment contains the latest counter.
  // Return the entire longest such segment. Direction order breaks ties.
  function winningLine(n,cells,at,height) {
    const r=Math.floor(at/n), c=at%n, color=cells[at];
    let best=[];
    for (const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]) {
      const row=[at];
      for (const sign of [-1,1]) {
        let y=r+sign*dr, x=c+sign*dc;
        while (y>=0 && y<height && x>=0 && x<n && cells[y*n+x]===color) {
          if (sign<0) row.unshift(y*n+x);
          else row.push(y*n+x);
          y+=sign*dr;
          x+=sign*dc;
        }
      }
      if (row.length>=4 && row.length>best.length) best=row;
    }
    return best;
  }

  function push(n,s,col,height=n) {
    if (s.cells.length!==area(n,height)) throw new RangeError('BOARD_SIZE');
    if (s.winner) throw new RangeError('AFTER_TERMINAL');
    if (!Number.isInteger(col) || col<0 || col>=n) throw new RangeError('COLUMN');
    const cells=s.cells.slice();
    let at=(height-1)*n+col;
    while (at>=0 && cells[at]!==0) at-=n;
    if (at<0) throw new RangeError('COLUMN_FULL');
    cells[at]=s.turn;
    const line=winningLine(n,cells,at,height);
    // Only the played column can become full. A forbidden top cell does
    // not prevent the use of remaining slots lower in the column.
    let above=at-n;
    while (above>=0 && cells[above]!==0) above-=n;
    const available=above<0?s.legal.filter(c=>c!==col):s.legal.slice();
    const winner=line.length?s.turn:(available.length?0:3);
    return {cells,turn:3-s.turn,winner,legal:winner?[]:available,line,ply:s.ply+1};
  }

  function replay(n,moves,blocked=undefined,height=n) {
    let s=empty(n,blocked,height);
    if (!Array.isArray(moves)) throw new TypeError('HISTORY');
    for (const col of moves) s=push(n,s,col,height);
    return s;
  }

  function bits(state) {
    const a=state.cells, d=a.length, x=new Array(2*d).fill(0);
    for (let i=0;i<d;i++) {
      if (a[i]===1) x[i]=1;
      if (a[i]===2) x[d+i]=1;
    }
    return x;
  }

  return Object.freeze({setup,replay,bits,push});
})();
const idtext=i=>T('Stan ','State ')+fmt(i+1);

/* Precomputed full DAG. No search or successor generation.
   The supplied cells are retained. The selected path tells us the last counter
   and therefore where to look for a winning line. */
function decodeBridge(raw) {
  'use strict';
  function check(condition) { if (!condition) throw new RangeError('INVALID_BRIDGE_GRAPH'); }
  check(raw && typeof raw==='object');
  const {n,height=n,moves,states:boards,edges,level,ways,verdict,paths}=raw;
  const {blocked}=Lines.setup(n,raw.blocked,height);
  const count=n*height;
  check(Array.isArray(moves) && moves.length<=count-blocked.length && Array.isArray(boards));
  const size=boards.length;
  check(size>=1 && size<=200000 && Array.isArray(edges) && edges.length<=size*n);
  for (const a of [level,ways,verdict,paths]) check(Array.isArray(a) && a.length===size);
  const root=Lines.replay(n,moves,blocked,height);
  const ids=new Map(), states=new Array(size);
  // Gravity fills allowed slots from the bottom. Test the highest
  // allowed slot in each column, skipping all-forbidden columns.
  const columns=root.legal;
  const top=Array.from({length:n},(_,c)=>{
    while(c<count && root.cells[c]===3)c+=n;
    return c;
  });
  const validCol=c=>Number.isInteger(c) && c>=0 && c<n;

  function lastLine(cells,c,p) {
    // At the first win each completed segment contains the last counter.
    let at=c;
    while (at<count && cells[at]!==1 && cells[at]!==2) at+=n;
    check(at<count && cells[at]===p);
    const r=Math.floor(at/n);
    let best=[];
    for (const [dy,dx] of [[0,1],[1,0],[1,1],[1,-1]]) {
      const row=[at];
      for (const sign of [-1,1]) {
        let y=r+sign*dy,x=c+sign*dx;
        while (y>=0 && y<height && x>=0 && x<n && cells[y*n+x]===p) {
          if (sign<0) row.unshift(y*n+x); else row.push(y*n+x);
          x+=sign*dx; y+=sign*dy;
        }
      }
      if (row.length>=4 && row.length>best.length) best=row;
    }
    return best;
  }

  for (let i=0;i<size;i++) {
    const cells=boards[i],path=paths[i],ply=moves.length+level[i];
    check(Array.isArray(cells) && cells.length===count);
    for (const x of cells) check(Number.isInteger(x) && x>=0 && x<=3);
    check(Array.isArray(path) && level[i]===path.length && ply<=count-blocked.length &&
          (i===0?level[i]===0:level[i]>0) && path.every(validCol));
    check(Number.isSafeInteger(ways[i]) && ways[i]>0 && [1,2,3].includes(verdict[i]));
    const key=cells.join('');
    check(!ids.has(key)); ids.set(key,i);
    if (!i) {
      check(root.cells.every((v,k)=>cells[k]===v));
      states[i]={...root,cells};
      continue;
    }
    const turn=1+ply%2, line=lastLine(cells,path[path.length-1],3-turn);
    const legal=line.length?[]:columns.filter(c=>cells[top[c]]===0);
    const winner=line.length?3-turn:legal.length?0:3;
    states[i]={cells,turn,winner,legal,line,ply};
  }

  // Check only stored edges, in source/column order, without enumerating boards.
  const sums=new Float64Array(size), witness=new Uint8Array(size);
  sums[0]=1; witness[0]=1;
  let k=0;
  for (let u=0;u<size;u++) {
    const s=states[u];
    check(sums[u]===ways[u] && witness[u]);
    let best=s.winner || 3-s.turn;
    for (const c of s.legal) {
      const e=edges[k++];
      check(Array.isArray(e) && e.length===3 && e[0]===u && e[2]===c);
      const v=e[1];
      check(Number.isInteger(v) && v>u && v<size && level[v]===level[u]+1);
      const dest=boards[v];
      let at=n*(height-1)+c;
      while (at>=0 && s.cells[at]!==0) at-=n;
      check(at>=0);
      for (let a=0;a<count;a++) check(dest[a]===(a===at?s.turn:s.cells[a]));
      sums[v]+=ways[u];
      if (!witness[v] && paths[v][level[u]]===c && paths[u].every((x,j)=>x===paths[v][j])) witness[v]=1;
      if (verdict[v]===s.turn || (best!==s.turn && verdict[v]===3)) best=verdict[v];
    }
    check(verdict[u]===best);
  }
  check(k===edges.length);

  function id(position) {
    const a=position && (position.cells || position);
    if (!a || a.length!==count || typeof a.join!=='function') return -1;
    const i=ids.get(a.join(''));
    if (i===undefined || !boards[i].every((v,k)=>a[k]===v)) return -1;
    return i;
  }
  return {n,height,moves,blocked,states,edges,level,ways,verdict,paths,id};
}

/*
 * Filter the stored graph by a fixed set of unavailable cells and a starting
 * history. The same template works for either player to move. A template
 * vertex is a tuple of column words relative to the supplied root. Gravity
 * maps them to the free cells of each column in order, skipping holes.
 * Since the root is fixed, distinct feasible tuples give distinct boards.
 * Reachability stops at the first win, including when a vertex is accessible
 * by both a valid path and another path through a terminal position.
 */
const BoardFilter = (() => {
  'use strict';
  const cache = new WeakMap();
  function unpack(t,n,height) {
    if (!t || t.n!==n || t.depth!==(n===4 && height===4?16:6) || !Number.isInteger(t.count)
        || t.count<1 || t.count>200000) throw Error('BOARD_TEMPLATE');
    if (cache.has(t)) return cache.get(t);
    const raw = atob(t.arcs), points = atob(t.xy);
    if(points.length!==4*t.count)throw Error('BOARD_COORDINATES');
    const targets = new Uint32Array(t.count*n), xy = new Array(t.count);
    let at=0, next=1, edges=0;
    for(let i=0;i<t.count;++i) {
      const k=4*i;
      xy[i]=[points.charCodeAt(k) | points.charCodeAt(k+1)<<8,
             points.charCodeAt(k+2) | points.charCodeAt(k+3)<<8];
      if(at===raw.length)continue; // horizon vertices
      const bits=raw.charCodeAt(at++);
      if((bits>>n)!==0) throw Error('BOARD_MASK');
      for(let c=0;c<n;++c)if(bits & 1<<c) {
        let back=0,shift=0,b;
        do {
          if(at>=raw.length || shift>14)throw Error('BOARD_TEMPLATE_TRUNCATED');
          b=raw.charCodeAt(at++);back|=(b&127)<<shift;shift+=7;
        } while(b&128);
        const j=back ? next-back : next++;
        if(j<=i || j>=t.count)throw Error('BOARD_TARGET');
        targets[n*i+c]=j; ++edges;
      }
    }
    if(at!==raw.length || next!==t.count || edges!==t.edges)
      throw Error('BOARD_TEMPLATE_LENGTH');
    const result={targets,xy};
    cache.set(t,result); return result;
  }

  function apply(template,n,blocked=[],moves=[],height=n) {
    const mask=Lines.setup(n,blocked,height).blocked, root=Lines.replay(n,moves,mask,height);
    const {targets,xy}=unpack(template,n,height);
    // Filter in topological order, retaining the canonical order of the
    // earliest surviving move histories. No table of board keys is needed.
    const local=new Int32Array(template.count).fill(-1), source=new Uint32Array(template.count);
    local[0]=0;
    const states=[root], level=[0], paths=[[]], ways=[1], offsets=[0];
    const edges=[], adjxy=[xy[0]], counts=[0];
    let partial=false;
    for(let i=0;i<states.length;++i){
      const s=states[i];
      if(!s.winner && level[i]===template.depth)partial=true;
      else if(!s.winner){
        const row=n*source[i];
        for(const c of s.legal) {
          const key=targets[row+c];
          if(!key)throw Error('MISSING_STORED_ARC');
          let j=local[key];
          if(j<0){
            j=states.length;source[j]=key;local[key]=j;
            // Decode each visible position once. A repeated target of a
            // different arc has identical cells and needs no re-evaluation.
            states.push(Lines.push(n,s,c,height));
            const path=new Array(level[i]+1);
            for(let a=0;a<level[i];a++)path[a]=paths[i][a];
            path[level[i]]=c;
            paths.push(path);level.push(level[i]+1);
            adjxy.push(xy[key]);ways.push(0);counts.push(0);
          }
          edges.push([i,j,c]);ways[j]+=ways[i];counts[j]++;
        }
      }
      offsets.push(edges.length);
    }

    // Allocate exact reverse-list lengths instead of an oversized dynamic
    // array for each of the 161,029 possible positions on an empty 4x4.
    const pred=counts.map(k=>new Array(k));
    for(let k=edges.length-1;k>=0;k--){
      const v=edges[k][1];pred[v][--counts[v]]=k;
    }

    // Conservative retrograde labels. A proved win is decisive. An open
    // horizon child prevents both a proved loss and an exact draw.
    const verdict=new Array(states.length);
    for(let i=states.length-1;i>=0;i--){
      const s=states[i], end=offsets[i+1];
      if(offsets[i]===end){verdict[i]=s.winner;continue}
      let score=3-s.turn;
      for(let k=offsets[i];k<end;k++){
        const w=verdict[edges[k][1]];
        if(w===s.turn){score=w;break}
        if(w===0 || w===3 && score!==0)score=w;
      }
      verdict[i]=score;
    }
    return {n,height,moves:moves.slice(),blocked:mask,states,edges,offsets,pred,
            adjxy,paths,level,verdict,ways,partial};
  }
  return Object.freeze({apply});
})();

// Coordinates and edge bundles are saved during the notebook build.
function bridgePicture(g,detail=false) {
 const N=g.states.length,summary=N>1100&&!detail, cols=[],ix=[],members=[],xy=[],keys=new Map();
 let h=0;
 for(let i=0;i<N;i++){
   const k=g.level[i],v=g.verdict[i],key=summary?4*k+v:i;
   if(!keys.has(key)){
    const j=members.length;keys.set(key,j);members.push([]);(cols[k]??=[]).push(j);
    xy.push([k,summary?(g.partial?{1:.13,3:.38,0:.56,2:.87}:{1:.16,3:.5,2:.84})[v]:.5])
   }
   const j=keys.get(key);members[j].push(i);ix.push(j);h=Math.max(k,h)
 }
 const edges=[],counts=[],joint=new Map(),M=members.length;
 for(let [a,b] of g.edges){
   const u=ix[a],v=ix[b],key=u*M+v;
   if(!joint.has(key)){joint.set(key,edges.length);edges.push([u,v]);counts.push(0)}
   counts[joint.get(key)]++
 }
 for(const p of xy)p[0]=h?p[0]/h:.5;
 if(!summary){
   const max=cols.reduce((a,b)=>Math.max(a,b.length),1);
   const place=row=>row.forEach((v,j)=>{xy[v][1]=.5+((j+.5)/row.length-.5)*Math.pow(row.length/max,.32)});
   cols.forEach(place);
   if(M<1500){
     const prev=xy.map(()=>[]),next=xy.map(()=>[]);
     for(let [a,b] of edges){prev[b].push(a);next[a].push(b)}
     for(let k=0;k<8;k++)for(let row of k%2?cols.slice().reverse():cols){
       const rank=new Map(row.map(i=>{
         const near=(k%2?next:prev)[i];
         return [i,near.length?near.reduce((v,j)=>v+xy[j][1],0)/near.length:xy[i][1]]
       }));
       row.sort((a,b)=>rank.get(a)-rank.get(b));place(row)
     }
   }
 }
 return {members,edges,counts,xy,ix,h,summary}
}

/*
 * Bridges. Every projection uses all distinct positions in the supplied DAG.
 * No weighting by the number of histories, no target variable in the PCA or
 * the Ball Mapper distance. Positions are numbered exactly as in Lines.graph.
 */
const BProj = (() => {
  'use strict';
  function fit(n,g) {
    const d=n*(g.height??n);
    const sparse=g.states.map(s=>{
      const a=[];
      for(let player=1;player<=2;player++)for(let j=0;j<d;j++)
        if(s.cells[j]===player)a.push(j+(player-1)*d);
      return a;
    });
    return {sparse,pca:g.pc||PCA.pcaBinary(2*d,sparse)};
  }

  // Avoid spreading a long array into function arguments on large DAGs.
  function normalize(xy) {
    let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity;
    for(const [x,y] of xy){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y)}
    return xy.map(([x,y])=>[b-a<1e-12?.5:(x-a)/(b-a),d-c<1e-12?.5:(d-y)/(d-c)]);
  }

  function height(g) { return g.level.reduce((a,b)=>Math.max(a,b),0); }

  function mapper(g) {
    // Intersect consecutive closed integer windows of relative ply with the
    // equivalence classes d(i,j)=0 iff minimax verdicts coincide. Unknown
    // (0) is a separate class from a proved draw (3). A missing shared
    // verdict on an intermediate level really does interrupt its chain.
    const h=height(g),m=Math.max(1,h);
    const windows=Array.from({length:m},()=>[[],[],[],[]]);
    for(let i=0;i<g.states.length;i++){
      const l=g.level[i],v=g.verdict[i];
      if(l>0)windows[l-1][v].push(i);
      if(l<m)windows[l][v].push(i);
    }
    const groups=[],tags=[],bounds=[],xy=[];
    const visible=[1,3,2,0].filter(v=>windows.some(w=>w[v].length));
    visible.forEach((v,row)=>{
      windows.forEach((w,j)=>{
        if(!w[v].length)return;
        groups.push(w[v]);tags.push(v);bounds.push([j,Math.min(j+1,h)]);
        xy.push([m===1?.5:j/(m-1),visible.length===1?.5:row/(visible.length-1)]);
      });
    });
    return {...Maps.nerve(groups),tags,bounds,xy};
  }

  function popcount(x) {
    x-=((x>>>1)&0x55555555);
    x=(x&0x33333333)+((x>>>2)&0x33333333);
    return (((x+(x>>>4))&0x0f0f0f0f)*0x01010101)>>>24;
  }

  // Packed words give exact Hamming distances on the two indicator planes.
  // Switching a cell from A to B flips two bits. A bridge contributes none.
  const cache=new WeakMap();
  function coverage(n,g) {
    if(cache.has(g))return cache.get(g);
    const N=g.states.length,d=n*(g.height??n),h=height(g),words=Math.ceil(2*d/32);
    const packed=Array.from({length:words},()=>new Uint32Array(N));
    for(let i=0;i<N;i++){
      const a=g.states[i].cells;
      for(let t=0;t<d;t++){
        const player=a[t];
        if(player!==1 && player!==2)continue;
        const bit=t+(player-1)*d;
        packed[bit>>>5][i]|=1<<(bit&31);
      }
    }
    const [x,y,z]=packed;
    const distance=words===1?(u,v)=>popcount(x[u]^x[v]):
      words===2?(u,v)=>popcount(x[u]^x[v])+popcount(y[u]^y[v]):
      (u,v)=>popcount(x[u]^x[v])+popcount(y[u]^y[v])+popcount(z[u]^z[v]);

    // Farthest-first traversal starts at the root, with ties by BFS index.
    // The prefix of centers is independent of the requested radius. Record
    // each insertion distance so every slider value can reuse this order.
    // If 500 centers do not suffice, offer only radii that provably cover.
    let floor=N>1800?Math.ceil(h/2):Math.min(h,1);
    const nearest=new Uint8Array(N).fill(255),order=[],entry=[];
    let next=0,r=Infinity;
    while(r>floor && order.length<500){
      const center=next;
      order.push(center);entry.push(r);r=0;
      for(let i=0;i<N;i++){
        const delta=distance(center,i);
        if(delta<nearest[i])nearest[i]=delta;
        if(nearest[i]>r){r=nearest[i];next=i}
      }
    }
    floor=Math.max(floor,r);
    // Relative ply equals Hamming distance from root on this DAG. The
    // root's closed ball at radius h therefore contains the whole dataset.
    const result={floor,h,distance,order,entry};
    cache.set(g,result);
    return result;
  }

  function radii(n,g) {
    const {floor,h}=coverage(n,g);
    return Array.from({length:h-floor+1},(_,i)=>floor+i);
  }

  function ball(n,g,f,requested) {
    const {floor,h,distance,order,entry}=coverage(n,g);
    const eps=Math.min(h,Math.max(floor,Number.isFinite(+requested)?Math.floor(+requested):floor));
    const groups=[],centers=[];
    for(let k=0;k<order.length && entry[k]>eps;k++){
      const center=order[k],group=[];
      for(let i=0;i<g.states.length;i++)if(distance(i,center)<=eps)group.push(i);
      centers.push(center);groups.push(group);
    }
    const net=Maps.nerve(groups);
    const xy=Maps.layoutNetwork(net,centers.map(i=>f.pca.xy[i]));
    return {...net,centers,xy,eps};
  }

  function view(n,g,f,mode,eps) {
    if(mode==='pca'){
      const members=g.states.map((_,i)=>[i]);
      return {members,edges:[],counts:[],cc:members.length,xy:normalize(f.pca.xy),
              variance:f.pca.variance};
    }
    if(mode==='mapper')return mapper(g);
    if(mode==='ball')return ball(n,g,f,eps);
    throw new RangeError('PROJECTION');
  }
  return Object.freeze({fit,view,radii});
})();

// No search for the result: the notebook supplies exact minimax labels.
const Strategy=(()=>{
 function choices(g,u){
   return g.edges.slice(g.offsets[u],g.offsets[u+1])
 }
 function best(g,u){
   let list;
   if(g.orbitGraph){
     const q=g.orbitGraph,k=q.ix[u],flip=q.members[k][0]!==u;
     const allowed=g.optimal[k];
     list=choices(g,u).filter(e=>allowed.includes(flip?g.n-1-e[2]:e[2]))
   }else list=choices(g,u).filter(e=>g.verdict[e[1]]===g.verdict[u]);
   return list.sort((a,b)=>
     +(g.states[b[1]].winner!==0)- +(g.states[a[1]].winner!==0)||
     Math.abs(2*a[2]+1-g.n)-Math.abs(2*b[2]+1-g.n)||a[2]-b[2])
 }
 function plan(g,start,player){
   // One prescribed action on our turns, every response on their turns.
   const mask=new Uint8Array(g.states.length),edge=new Uint8Array(g.edges.length);
   mask[start]=1;let size=1,leaves=[0,0,0,0];
   for(let i=start;i<mask.length;i++)if(mask[i]){
     const s=g.states[i];
     if(s.winner||g.offsets[i]===g.offsets[i+1]){leaves[s.winner]++;continue}
     const chosen=s.turn===player?best(g,i)[0][1]:-1;
     for(let k=g.offsets[i];k<g.offsets[i+1];k++){
       const v=g.edges[k][1];if(chosen>=0&&v!==chosen)continue;
       if(!mask[v])size++;
       mask[v]=edge[k]=1
     }
   }
   return {mask,edge,size,leaves}
 }
 return {choices,best,plan}
})();

/*
 * Bridges. Use the precomputed strategy until at most 'limit' empty cells
 * remain, then solve the continuation from the current vertex. Search uses
 * only the stored DAG topology, the player to move and terminal outcomes.
 */
const Hybrid=(()=>{
  'use strict';
  function choose(g,u,limit=6){
    if(!Number.isInteger(limit)||limit<0)throw new RangeError('SEARCH_LIMIT');
    if(!Number.isInteger(u)||u<0||u>=g.states.length)throw new RangeError('VERTEX');
    const start=g.states[u];
    let free=0;
    for(const cell of start.cells)if(cell===0)free++;
    if(free>limit){
      const edge=Strategy.best(g,u)[0];
      return {column:edge?edge[2]:-1,source:'book',evaluated:0};
    }

    // One table per call, so the count reproducibly measures this subtree.
    // Count each board once even when several distinct move orders reach it.
    const memo=new Map();
    let column=-1;
    function evaluate(i){
      if(memo.has(i))return memo.get(i);
      const s=g.states[i];
      if(s.winner){memo.set(i,s.winner);return s.winner}
      const begin=g.offsets[i],end=g.offsets[i+1];
      if(!(begin<end))throw new Error('INCOMPLETE_DAG');
      let best=-1,result=0,priority=Infinity;
      for(let k=begin;k<end;k++){
        const [,v,c]=g.edges[k],outcome=evaluate(v);
        const score=outcome===s.turn?2:outcome===3?1:0;
        // Ties prefer an immediate end, then central, then leftmost columns.
        const cost=((g.states[v].winner?0:g.n)+Math.abs(2*c+1-g.n))*g.n+c;
        if(score>best||(score===best&&cost<priority)){
          best=score;result=outcome;priority=cost;
          if(i===u)column=c;
        }
      }
      memo.set(i,result);
      return result;
    }
    evaluate(u);
    return {column,source:'search',evaluated:memo.size};
  }

  // Gravity allows a left-right mirror, c -> n-1-c, only if the pattern
  // of blocked cells and the coloured root position both stay unchanged.
  function flags(g){
    const n=g.n,a=g.states[0].cells;
    let bridges=true,root=true;
    for(let r=0;r<(g.height??n);r++)for(let c=0;c<Math.floor(n/2);c++){
      const left=a[r*n+c],right=a[r*n+n-1-c];
      if((left===3)!==(right===3))bridges=false;
      if(left!==right)root=false;
    }
    return {bridges,root,valid:bridges&&root};
  }
  function symmetric(g){return flags(g).valid}
  function symmetry(g){
    const f=flags(g),n=g.n,N=g.states.length;
    let fixed=0,paired=0;
    if(f.bridges){
      const mirror=new Array(n*(g.height??n));
      for(let i=0;i<N;i++){
        const a=g.states[i].cells;
        for(let r=0;r<(g.height??n);r++)for(let c=0;c<n;c++)mirror[r*n+n-1-c]=a[r*n+c];
        const j=g.id(mirror);
        if(j===i)fixed++;
        else if(j>=0)paired++;
      }
    }
    // 'paired' counts individual vertices (twice the nontrivial pairs).
    // Only a valid global action warrants reporting the orbit count.
    return {...f,paired,fixed,unmatched:N-fixed-paired,
            orbits:f.valid&&fixed+paired===N?fixed+paired/2:null};
  }
  return Object.freeze({choose,symmetric,symmetry});
})();

/* One vertex per stored board. No relaxation, grouping or new moves in the
   browser. Bitmap backgrounds persist while the current position changes. */
const BridgeAdjacency=(()=>{
 function attach(g,raw,own){
   const n=g.states.length;
   let pred=raw.pred,xy=raw.adjxy;
   if(!pred&&own){
     // Old notebooks supplied only the forward list. Index it once at import.
     pred=Array.from({length:n},()=>[]);
     g.edges.forEach(([,v],k)=>pred[v].push(k))
   }
   if(!xy&&own){
     // Backwards compatibility only. Keep the saved BFS order within a ply.
     const rows=new Map(),index=new Map(),h=g.level.reduce((a,x)=>Math.max(a,x),0);
     for(const x of g.level)rows.set(x,(rows.get(x)||0)+1);
     xy=g.level.map(k=>{
       let i=index.get(k)||0;index.set(k,i+1);
       const m=rows.get(k),q=Math.ceil(m/240);
       const x=(k+.5+.70*((i%q+.5)/q-.5))/(h+1),y=(Math.floor(i/q)+.5)/Math.ceil(m/q);
       return [Math.round(Math.max(0,Math.min(1,x))*65535),Math.round(y*65535)]
     });
     g.legacy=true
   }
   if(!Array.isArray(pred)||pred.length!==n||!Array.isArray(xy)||xy.length!==n)throw Error('MISSING_ADJACENCY');
   if(own){
     const seen=new Set(),ids=new Set();
     pred.forEach((ks,v)=>{
       if(!Array.isArray(ks))throw Error('PREDECESSORS');
       for(let k of ks){
         if(!Number.isInteger(k)||g.edges[k]?.[1]!==v||seen.has(k))throw Error('EDGE_INDEX');
         seen.add(k)
       }
     });
     if(seen.size!==g.edges.length)throw Error('MISSING_INCOMING');
     for(let p of xy){
       if(!Array.isArray(p)||p.length!==2||!p.every(x=>Number.isInteger(x)&&x>=0&&x<=65535))throw Error('BAD_XY');
       ids.add(65536*p[0]+p[1])
     }
     if(ids.size!==xy.length)throw Error('DUPLICATE_XY')
   }
   g.adjxy=xy;g.pred=pred;g.own=own;
 }
 function frame(g,t,w,h,current){
   const ids=[current];
   for(let k=g.offsets[current];k<g.offsets[current+1];k++)ids.push(g.edges[k][1]);
   for(let k of g.pred[current])ids.push(g.edges[k][0]);
   const ax=ids.map(i=>g.adjxy[i][0]/65535),ay=ids.map(i=>g.adjxy[i][1]/65535);
   const l=Math.min(...ax),r=Math.max(...ax),u=Math.min(...ay),b=Math.max(...ay);
   t.z=Math.min(140,Math.max(1,.74/Math.max(.00001,r-l,b-u)));
   t.x=(.5-(l+r)/2)*(w-57)*t.z;t.y=(.5-(u+b)/2)*(h-98)*t.z;
 }
 function coords(t,g,w,h){
   if(t.size!==g.states.length){
     t.size=g.states.length;t.xs=new Float32Array(t.size);t.ys=new Float32Array(t.size)
   }
   const W=(w-57)*t.z,H=(h-98)*t.z,cx=w/2+t.x-W/2,cy=(h-12)/2+t.y-H/2;
   for(let i=0;i<t.size;i++){
    const u=g.adjxy[i];t.xs[i]=cx+W*u[0]/65535;t.ys[i]=cy+H*u[1]/65535
   }
 }
 function hit(t,x,y){
   if(!t.xs)return -1;
   let best=Infinity,index=-1;
   for(const [u,a,b,r] of t.labels||[])if((a-x)**2+(b-y)**2<r*r)return u;
   const limit=Math.max(5,t.dot+4)**2;
   for(let i=0;i<t.size;i++){
     let dx=t.xs[i]-x;if(dx>12||dx< -12)continue;
     let dy=t.ys[i]-y,q=dx*dx+dy*dy;
     if(q<best&&q<limit){index=i;best=q}
   }
   return index
 }
 function paint(cv,ctx,t,g,focus,mask,policy,route,cursor,shade,follow){
   const w=cv.clientWidth,h=cv.clientHeight,pr=cv.width/w,N=g.states.length,E=g.edges.length;
   if(follow)frame(g,t,w,h,focus);
   const key=[w,h,cv.width,t.x,t.y,t.z].join('/');
   const large=N>5000,medium=N>500;
   const r=t.dot=large?Math.min(4.5,.51*Math.pow(t.z,.62)):medium?Math.min(5,1.9*Math.sqrt(t.z)):Math.min(7,3.8*Math.sqrt(t.z));
   const visible=(x,y,b=7)=>x>=-b&&x<=w+b&&y>=-b&&y<=h+b;
   const transparent=mask||follow;
   const colors=[shade(0),shade(1),shade(2),shade(3)];
   function layer(c,selection,plan){
    const xs=t.xs,ys=t.ys;
    const small=selection&&selection.reduce((a,b)=>a+b,0)<350;
    c.lineWidth=small?1.6:large?Math.min(1,.54+.027*t.z):.9;
    c.strokeStyle=selection?'#176475':'#2e6172';
    c.globalAlpha=small?.75:large?Math.min(.33,.033+.004*t.z):medium?.21:.39;
    c.beginPath();let n=0;
    for(let k=0;k<E;k++){
      const e=g.edges[k],u=e[0],v=e[1];
      if(selection&&!(plan?plan.edge[k]:selection[u]&&selection[v]))continue;
      const x=xs[u],y=ys[u],a=xs[v],b=ys[v];
      if(x<0&&a<0||y<0&&b<0||x>w&&a>w||y>h&&b>h)continue;
      c.moveTo(x,y);c.lineTo(a,b);
      if(++n%384===0){c.stroke();c.beginPath()}
    }
    c.stroke();
    // Reveal the orientation once an individual edge is long enough.
    // These are heads of stored directed arcs, never proximity links.
    if(!medium||small||t.z>=(large?8:2.5)){
      c.globalAlpha=small?.84:.58;c.fillStyle=selection?'#176475':'#496c75';c.beginPath();
      for(let k=0;k<E;k++){
        const [u,v]=g.edges[k];if(selection&&!(plan?plan.edge[k]:selection[u]&&selection[v]))continue;
        const x=xs[u],a=xs[v],y=ys[u],b=ys[v];
        const X=.34*x+.66*a,Y=.34*y+.66*b;
        if(!visible(X,Y))continue;
        const dx=a-x,dy=b-y,d2=dx*dx+dy*dy;
        if(d2<(small?400:900))continue;
        const z=1/Math.sqrt(d2),ux=dx*z,uy=dy*z;
        c.moveTo(X,Y);c.lineTo(X-4.4*ux+2*uy,Y-4.4*uy-2*ux);
        c.lineTo(X-4.4*ux-2*uy,Y-4.4*uy+2*ux);c.closePath()
      }
      c.fill()
    }
    c.globalAlpha=small?1:large?Math.min(.97,.54+.035*t.z):.94;
    const rad=small?Math.max(3,r):r;
    for(let i=0;i<N;i++){
      if(selection&&!selection[i])continue;
      const x=xs[i],y=ys[i];
      if(!visible(x,y))continue;
      c.fillStyle=colors[g.verdict[i]];
      if(rad<1.6)c.fillRect(x-rad,y-rad,2*rad,2*rad);
      else{c.beginPath();c.arc(x,y,rad,0,Math.PI*2);c.fill()}
    }
    c.globalAlpha=1
   }
   if(t.graph!==g||key!==t.key||!t.base){
     t.graph=g;t.key=key;t.base=true;coords(t,g,w,h);
     t.bitmap=t.bitmap||document.createElement('canvas');
     t.bitmap.width=cv.width;t.bitmap.height=cv.height;
     const c=t.bitmap.getContext('2d');c.scale(pr,pr);
     layer(c,null,null);t.lastMask=null;t.overlay=null;
   }
   const xs=t.xs,ys=t.ys;
   ctx.save();ctx.beginPath();ctx.rect(0,0,w,h-36);ctx.clip();
   ctx.globalAlpha=transparent?.15:1;ctx.drawImage(t.bitmap,0,0,w,h);ctx.globalAlpha=1;
   if(mask){
     if(t.lastMask!==mask||t.plan!==policy){
       t.overlay=t.overlay||document.createElement('canvas');
       t.overlay.width=cv.width;t.overlay.height=cv.height;
       const c=t.overlay.getContext('2d');c.scale(pr,pr);layer(c,mask,policy);
       t.lastMask=mask;t.plan=policy
     }
     ctx.drawImage(t.overlay,0,0,w,h)
   }
   function line(x,y,a,b,color,width,dash=false){
     ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
     if(dash)ctx.setLineDash([3,3]);
     ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();if(dash)ctx.setLineDash([])
   }
   function dot(x,y,r,fill,border='#fff',lineWidth=1.6){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
    ctx.strokeStyle=border;ctx.lineWidth=lineWidth;ctx.stroke()
   }
   function caption(s,x,y,col,align='center',size=11){
    ctx.font='600 '+size+'px system-ui';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=col;ctx.fillText(s,x,y)
   }
   function arrow(i,j,col,strong,dashed=false){
      const x=xs[i],y=ys[i],a=xs[j],b=ys[j],d=Math.hypot(a-x,b-y);
      if(d<1)return;
      line(x,y,a,b,'#ffffffcd',strong?4.6:3);
      line(x,y,a,b,col,strong?2.3:1.55,dashed);
      if(d<16)return;
      const ux=(a-x)/d,uy=(b-y)/d,z=Math.min(d-8,Math.max(9,d*.67));
      const X=x+ux*z,Y=y+uy*z;
      ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(X,Y);
      ctx.lineTo(X-6*ux+3.3*uy,Y-6*uy-3.3*ux);ctx.lineTo(X-6*ux-3.3*uy,Y-6*uy+3.3*ux);ctx.closePath();ctx.fill()
   }
   function enabled(k){
     if(!mask)return true;
     if(policy)return policy.edge[k];
     const e=g.edges[k];return mask[e[0]]&&mask[e[1]]
   }
   t.labels=[];
   if(!mask){
     for(let j=1;j<=cursor;j++){
       const i=route[j-1],v=route[j];
       line(xs[i],ys[i],xs[v],ys[v],'#fff9ec',4);
       line(xs[i],ys[i],xs[v],ys[v],'#d26323',2.4);
       dot(xs[i],ys[i],3.2,'#d26323')
     }
   }
   function mark(u,now){
     const x=xs[u],y=ys[u],to=[];
     for(let k of g.pred[u])if(enabled(k)){
       const v=g.edges[k][0];arrow(v,u,'#465d78',false,true);dot(xs[v],ys[v],4.6,colors[g.verdict[v]]);
     }
     for(let k=g.offsets[u];k<g.offsets[u+1];k++)if(enabled(k)){
       const [,v,c]=g.edges[k];arrow(u,v,now?'#0c3741':'#4c6886',true);
       dot(xs[v],ys[v],5,colors[g.verdict[v]]);to.push([v,c]);
     }
     if(now){
       for(const [v,c] of to){
          const a=xs[v],b=ys[v];if(!visible(a,b,0)||b>h-36)continue;
          const ang=Math.atan2(b-y,a-x),l=Math.hypot(a-x,b-y);
          let X=a,Y=b;
          for(let j=0;j<20;j++){
            const theta=ang+(j%2?-1:1)*Math.floor((j+1)/2)*.49;
            const R=j===0?0:Math.max(17,29-l)+(j>12?14:0);
            X=Math.max(12,Math.min(w-12,a+R*Math.cos(theta)));
            Y=Math.max(12,Math.min(h-49,b+R*Math.sin(theta)));
            if(Math.hypot(x-X,y-Y)>22&&t.labels.every(([,A,B])=>Math.hypot(A-X,B-Y)>22))break
          }
          if(Math.hypot(a-X,b-Y)>10)line(a,b,X,Y,'#234958',1.25);
          dot(X,Y,10,['#506572','#00685b','#7540a5','#975400'][g.verdict[v]],'#fff',1.8);caption(''+(c+1),X,Y,'white');
          t.labels.push([v,X,Y,11])
       }
     }
     dot(x,y,now?8:6.5,colors[g.verdict[u]],'#fff',5);
     ctx.beginPath();ctx.arc(x,y,now?9:7,0,Math.PI*2);ctx.strokeStyle=now?'#df561a':'#143445';ctx.lineWidth=2.7;ctx.stroke()
   }
   if(t.hot>=0&&t.hot!==focus&&t.hot<N)mark(t.hot,false);
   mark(focus,true);
   ctx.restore();
   let x=16;
   for(let v of (g.partial?[1,2,3,0]:[1,2,3])){
     dot(x,h-19,4,colors[v]);caption(v===3?T('Remis','Draw'):v===1?'A':v===2?'B':'?',x+8,h-19,'#405f67','left');x+=v===3?54:33
   }
   if(w>(g.partial?355:307))caption(t.z.toFixed(t.z>=10?0:1)+'×',w-122,h-18,'#415961','right');
 }
 return {attach,paint,hit}
})();

// Initial outcomes only, in columns × rows order. See the table of solved
// board dimensions at https://tromp.github.io/c4/c4.html (rows by height).
// Codes 1=A, 2=B, 3=draw, 0=not established.
const BoardSizes=(()=>{
 const results={4:[3,3,2,3,2],5:[3,3,3,3,1],6:[3,3,2,1,2]};
 const byte=atob("3/3///333//93////n////3f///+///f/v////3////999//3v3///5////93////v//3/3f///9///////////333/e/f///n////3f///+///f/d////3////+////3v3///333//93////n////3f///+///f/v////3//////99/3v////7////9/////v//3/3f///9/////v///97////9/9///f////7////93////v//3/7////9////3///n/3/3//9/////v////3f///+///f/v////3////9/9//3v////7////9/////v//3/3f///9/////v/////3/3/+/f///n////3f///+/////f////3////+/////v3///33///93////n////3////+/////v////3//////f+//ff///3f///+f////f////7////+/////f////33///+/f///n////3f///+/////f////3////+////////v/3////9/////v////3////+/////v////3////9/////v////7////9/////v////3////9/////v///////3/+/////v////3////+/////f////3//////////v////3////9/////v////3////+/////v////3/////999/3v3///5////93////v//3/3f///9/////v///979///999///d////5////93////v//3/7////9////3/3/v/333//93////n////3f///+///f/v////3////999///v////5////93////v//3/3f///9/////v///9///7/9/9///f////7////93////v//3/7////9/////f/f/97////+/////f////7//9/93////f////7//////99/3v////7////9/////v//3/3f///9/////v///97////9/9///f/////////93////v//3/7////9/////33/v/33///93////n////3////+/////v////3////99////v3///5////93////v////3////9/////v/////3/3/+/f///n////3f///+/////f////3////+/////v3///33///93////n////3//////////v////3///////9//v////7////9/////v////3////9/////v////7////9/////f////7////9/////v/////////9//////////3////9/////v////3////+/////v////3////9/////v////7////9/////v////3////9//////////3/3//W////3v///33////+/f/f/df///3f///+f///3v/9//3/1//9/9///v9///3f//3+///X////3////3/f///f/f////3//////////d/////////+/////f////3/3////////v////3////+///f/f////3/////////3///n/3/3//9/////v////3f///+///f/v////3////9/9//3v////7////9/////v//3/3f///9/////v//////33///////v////3////+///f/f////3/////////3v////3////9//////////3f/////////v////3///////+//f////3////+/////f////7////+/////f////3////+/////v////3////+/////f////3////+////////f//////+/////f////7////9/////f/////////+/////f////3//////////f/////////+/////f///////3/+/////v////3////+/////f////3////+/////v////3////9/////v////3////+/////v////3////////f/f////3//////////f/////////+/////f////3//////////v////3////+/////f////3/////////3///v/3/3//9/////v////3f///+///f/v////3////9/9//3v////7////9/////v//3/3f///9/////v//////33///////v////3////+///f/f////3/////////3v////3////9//////////3f/////////v////3//////99/3v////7////9/////v//3/3f///9/////v///97////9/9///f////7////93////v//3/7////9////3///3/3////9//////////3f/////////v////3////9/9////////7////9/////v//3/3////9/////////////3/+/////v////3////+/////f////3////+/////v////3////9/////v////3////+/////v////3////////f/f////3//////////f/////////+/////f////3//////////v////3////+/////f////3/////////////v/3////9/////v////3////+/////v////3////9/////v////7////9/////v////3////9/////v///////3///////v////3////+/////f////3//////////v////3////9//////////3//////////v////3////9/9//1v///97///99/////v3/3/3X///93////n///97//f/9/9f//f/f//7/f//93//9////1/7//9////9/3///n/3/3//9/////v////3f///+///f/v////3////9/9//3v////7////9/////v//3/3f///9/////v////////f9/////f/////////9/////v/////////9/////f////7//////////f////7////9/////f/////////9//9//v/////////9/////v////3////9//////////7////9/////f/////////9/////v/////////9////////v/3////9/////v////3////+/////v////3////9/////v////7////9/////v////3////9/////v///////3/+/////v////3////+/////f////3////+/////v////3////9/////v////3////+/////v////3///////9//v/////////9/////v////3////9//////////7////9/////f/////////9/////v/////////9////////9/3////9//////////3////+//////////3////9/////v/////////9/////v////3////9/////////9///7/9/9///f////7////93////v//3/7////9/////f/f/97////+/////f////7//9/93////f////7//////99/3v////7////9/////v//3/3f///9/////v///97////9/9///f////7////93////v//3/7////9/////f//f/7//////////f////7////9/////f/////////+/////f////3//////////f////7//////////f////////f9/////f/////////9/////v/////////9/////f////7//////////f////7////9/////f////////////9//v////7////9/////v////3////9/////v////7////9/////f////7////9/////v////7////9////////v/3////9/////v////3////+/////v////3////9/////v////7////9/////v////3////9/////v////////f9/////f/////////9/////v/////////9/////f////7//////////f////7////9/////f////////////9//v/////////9/////v////3////9//////////7////9/////f/////////9/////v/////////9////3/////3/3//9/////v////3f///+///f/v////3////9/9//3v////7////9/////v//3/3f///9////////////33///////v////3////+///f/f////3/////////3v////3////9//////////3f/////////v////3////9//9//v/////////9/////v////3////9//////////7////9/////f/////////9/////v/////////9//////////3////9//////////3////////////////////9/////////////////////v////3////9/////////////3/+/////v////3////+/////f////3////+/////v////3////9/////v////3////+/////v////3////////f/f////3//////////f/////////+/////f////3//////////v////3////+/////f////3/////////////9/3////9//////////3////+//////////3////9/////v/////////9/////v////3////9///////////////////////////////+/////f////3//////////v////3////9//////////3//////////////////////99/3v////7////9/////v//3/3f///9/////v///97////9/9///f////7////93////v//3/7////9////3///3/3////9//////////3f/////////v////3////9/9////////7////9/////v//3/3////9//////////////f9/////f/////////9/////v/////////9/////f////7//////////f////7////9/////f/////////9/////////////////////v////3////9//////////7////9/////f/////////9////////////////////////v/3////9/////v////3////+/////v////3////9/////v////7////9/////v////3////9/////v///////3///////v////3////+/////f////3//////////v////3////9//////////3//////////v////3///////9//v/////////9/////v////3////9//////////7////9/////f/////////9/////v/////////9//////////3////9//////////3////////////////////9/////////////////////v////3////9//////////33///2/f//3n///33f///+/f///ff///3f///+f////v39//339//939///39///3///3+///3/v//3////3///f+//ff///3f///+f////f////7////+/////f////33///+/f///n////3f///+/////f////3////+////////v/3////9/////v////3////+/////v////3////9/////v////7////9/////v////3////9/////v///////3/+/////v////3////+/////f////3////+/////v////3////9/////v////3////+/////v////3//////3///f////3////+/////f///////////////f////3////+/////v////3//////////f////3//////////f//f/7////+/////f/////////9/////f/////////+/////f////3////+/////f///////////////f///////3/+/////v////3//////////f////3//////////v////3////9/////v////3///////////////3//////3///f////3////+/////f///////////////f////3////+/////v////3//////////f////3//////////33/v/33///93////n////3////+/////v////3////99////v3///5////93////v////3////9/////v/////3/3/+/f///n////3f///+/////f////3////+/////v3///33///93////n////3////+/////v////3///////9//v////7////9/////v////3////9/////v////7////9/////f////7////9/////v////7////9////////v/3////9/////v////3////+/////v////3////9/////v////7////9/////v////3////9/////v////3//3/+/////v////3//////////f////3//////////v////3////9/////v////3///////////////3//////3///f////3////+/////f///////////////f////3////+/////v////3//////////f////3///////////9///3////9/////v////3///////////////3////9/////v////7////9//////////3////9/////////////3/+/////v////3//////////f////3//////////v////3////9/////v////3///////////////3//////////f////3////+/////f////7////+/////f////3////+/////v////3////+/////f////3/////////////f//////+/////f////7////9/////f/////////+/////f////3//////////f/////////+/////f///////3/+/////v////3////+/////f////3////+/////v////3////9/////v////3////+/////v////3////////f/f////3//////////f/////////+/////f////3//////////v////3////+/////f////3/////////////f/7////+/////f/////////9/////f/////////+/////f////3////+/////f///////////////f/////////9/////f/////////9/////////////////////f/////////+/////f///////////////f///////////3///f////3////+/////f///////////////f////3////+/////v////3//////////f////3////////////////////+/////f///////////////f/////////+/////f////3//////////f///////////////////////3/+/////v////3////+/////f////3////+/////v////3////9/////v////3////+/////v////3////////f/f////3//////////f/////////+/////f////3//////////v////3////+/////f////3/////////////v/3////9/////v////3////+/////v////3////9/////v////7////9/////v////3////9/////v///////3///////v////3////+/////f////3//////////v////3////9//////////3//////////v////3//////3///f////3////+/////f///////////////f////3////+/////v////3//////////f////3////////////////////+/////f///////////////f/////////+/////f////3//////////f///////////////////////3/+/////v////3//////////f////3//////////v////3////9/////v////3///////////////3//////////f////3//////////f////////////////////3//////////v////3///////////////3///////////////3////9/////v////3////+/////v////3////9/////v////7////9/////v////3////9/////////////3/+/////v////3////+/////f////3////+/////v////3////9/////v////3////+/////v////3///////9//v/////////9/////v////3////9//////////7////9/////f/////////9/////v/////////9////////9/3////9//////////3////+//////////3////9/////v/////////9/////v////3////9/////////////3/+/////v////3//////////f////3//////////v////3////9/////v////3///////////////3//////3///f////3////+/////f///////////////f////3////+/////v////3//////////f////3///////////////3////9//////////3////////////////////9/////v/////////9//////////3////////////////////+//////////3//////////f///////////////v////3////9//////////3///////////////////////9//v////7////9/////v////3////9/////v////7////9/////f////7////9/////v////7////9////////v/3////9/////v////3////+/////v////3////9/////v////7////9/////v////3////9/////v////////f9/////f/////////9/////v/////////9/////f////7//////////f////7////9/////f////////////9//v/////////9/////v////3////9//////////7////9/////f/////////9/////v/////////9//////9///3////9/////v////3///////////////3////9/////v////7////9//////////3////9/////////////3/+/////v////3//////////f////3//////////v////3////9/////v////3///////////////3//////////v/////////9//////////3///////////////7////9/////f/////////9//////////////////////////3////9//////////3////////////////////9/////v/////////9//////////3////////////////////+/////v////3////+/////f////3////+/////v////3////9//////////3////////////////////////f/f////3//////////f/////////+/////f////3//////////v////3////+/////f////3/////////////9/3////9//////////3////+//////////3////9/////v/////////9/////v////3////9///////////////////////////////+/////f////3//////////v////3////9//////////3//////////////////////3///f////3////+/////f///////////////f////3////+/////v////3//////////f////3////////////////////+/////f///////////////f/////////+/////f////3//////////f/////////////////////////+//////////3//////////f///////////////v////3////9//////////3//////////////////////////f////3//////////f////////////////////3/////////////////////////////////////////////v/3////9/////v////3////+/////v////3////9/////v////7////9/////v////3////9/////v///////3///////v////3////+/////f////3//////////v////3////9//////////3//////////v////3///////9//v/////////9/////v////3////9//////////7////9/////f/////////9/////v/////////9//////////3////9//////////3////////////////////9/////////////////////v////3////9/////////////3/+/////v////3//////////f////3//////////v////3////9/////v////3///////////////3//////////f////3//////////f////////////////////3//////////v////3///////////////3///////////////3////9//////////3////////////////////9/////v/////////9//////////3//////////////////////////////////////////////////////////v////3////9//////////3////////////////////99///9v3//95///993////v3///33///93////3////79/f/99/f//d/f//5/f//9///9/v//9/7//9////9///3/v/33///93////n////3////+/////v////3////99////v3///5////93////v////3////9/////v///////7/9/////f////7////9/////v////7////9/////f////7////+/////f////7////9/////f////7///////9//v////7////9/////v////3////9/////v////7////9/////f////7////9/////v////7////9/////33/v/33///93////n////3////+/////v////3////99////v3///5////93////v////3////9/////v/////3/3/+/f///n////3f///+/////f////3////+/////v3///33///93////n////3////+/////v////3///////9//v////7////9/////v////3////9/////v////7////9/////f////7////9/////v////7////9////////v/3////9/////v////3////+/////v////3////9/////v////7////9/////v////3////9/////v////99///99////d////5////9/////v////7////9/////f///////////////f/////////9/////f//////////9/9//v3///5////93////v////3////9/////v/////////9/////f/////////9///////////////9////////f/7////+/////f////7////9/////f////7//////////f////3//////////f///////////////f////9////9/////f////7////9/////v////7////9/////f///////////////f/////////9/////f//////////9/9//v3///5////93////v////3////9/////v/////////9/////f/////////9///////////////9/////33///33///93////n////3////+/////v////3////9///////////////9//////////3////9//////////9////9/////f////7////9/////v////7////9/////f///////////////f/////////9/////f////////////9//v////7////9/////v////3////9/////v/////////9/////f/////////9///////////////9//////////3////9/////v////3////+/////v////3////9/////v////7////9/////v////3////9/////////////3///////v////3////+/////f////3//////////v////3////9//////////3//////////v////3///////9//v////7////9/////v////3////9/////v////7////9/////f////7////9/////v////7////9////////3/3////9//////////3//////////v////3////9//////////7////9/////v////3////9/////////////3/+/////v////3////+/////f////3////+/////v////3////9/////v////3////+/////v////3////////f/f////3//////////f/////////+/////f////3//////////v////3////+/////f////3/////////////v/3////9/////v////3////+/////v////3////9/////v////7////9/////v////3////9/////v///////3///////v////3////+/////f////3//////////v////3////9//////////3//////////v////3///////9//v////7////9/////v////3////9/////v/////////9/////f/////////9///////////////9//////////3////9//////////3//////////v////3////9///////////////////////////////9//////////9////9/////f////7////9/////v////7////9/////f///////////////f/////////9/////f////////////////////7////9/////v////3////9/////////////////////f/////////9/////////////////////3////3////9/////v////3////+/////v////3////9///////////////9//////////3////9/////////////////////v////3////+/////f////3////////////////////9//////////3///////////////////////9//v////7////9/////v////3////9/////v/////////9/////f/////////9///////////////9//////////3////9//////////3//////////v////3////9///////////////////////////////9///////////////9/////f////7////9/////v////7////9/////f////7////+/////f////7////9/////f////////////9//v////7////9/////v////3////9/////v////7////9/////f////7////9/////v////7////9////////f/7//////////f////7////9/////f/////////+/////f////3//////////f////7//////////f////////f9/////f/////////9/////v/////////9/////f////7//////////f////7////9/////f////////////9//v////7////9/////v////3////9/////v////7////9/////f////7////9/////v////7////9////////v/3////9/////v////3////+/////v////3////9/////v////7////9/////v////3////9/////v////////f9/////f/////////9/////v/////////9/////f////7//////////f////7////9/////f////////////9//v/////////9/////v////3////9//////////7////9/////f/////////9/////v/////////9////////f/7////+/////f////7////9/////f////7//////////f////3//////////f///////////////f////9////9/////f////7////9/////v////7////9/////f///////////////f/////////9/////f///////////////f////3//////////f////7//////////f////3//////////////////////////f////////////////////7//////////f////7////9/////f///////////////f///////////////f////////////////////9////9/////f////7////9/////v////7////9/////f///////////////f/////////9/////f////////////9//v////7////9/////v////3////9/////v/////////9/////f/////////9///////////////9//////////7//////////f////7////9/////f///////////////f///////////////f/////////////////////////9/////f/////////9/////v/////////9/////f/////////////////////////9/////////////////////v////7////9/////v////3////9//////////7////9/////f////7////9////////////////////////3/3////9//////////3//////////v////3////9//////////7////9/////v////3////9//////////////f9/////f/////////9/////v/////////9/////f////7//////////f////7////9/////f///////////////////////////////v////3////9//////////7////9/////f/////////9////////////////////////v/3////9/////v////3////+/////v////3////9/////v////7////9/////v////3////9/////v///////3///////v////3////+/////f////3//////////v////3////9//////////3//////////v////3///////9//v/////////9/////v////3////9//////////7////9/////f/////////9/////v/////////9//////////3////9//////////3////////////////////9/////////////////////v////3////9//////////9////9/////f////7////9/////v////7////9/////f///////////////f/////////9/////f////////////////////7////9/////v////3////9/////////////////////f/////////9//////////////////////////7//////////f////7////9/////f///////////////f///////////////f/////////////////////////9/////f/////////9/////////////////////f////////////////////////////////////////////9//v////7////9/////v////3////9/////v/////////9/////f/////////9///////////////9//////////3////9//////////3//////////v////3////9///////////////////////////////9///////////////9/////f/////////9/////v/////////9/////f/////////////////////////9/////////////////////////////////////v////3////9///////////////////////////////9//////////////////////3///33///93////n////3////+/////v////3////99////v3///5////93////v////3////9///////////3/3/+/f///n////3f///+/////f////3////+/////v3///33///93////n////3////+/////v////3///////9//v////7////9/////v////3////9/////v////7////9/////f////7////9/////v////7////9////////v/3////9/////v////3////+/////v////3////9/////v////7////9/////v////3////9/////v////3//3/+/////v////3//////////f////3//////////v////3////9/////v////3///////////////3//////3///f////3////+/////f///////////////f////3////+/////v////3//////////f////3///////////9///3////9/////v////3///////////////3////9/////v////7////9//////////3////9/////////////3/+/////v////3//////////f////3//////////v////3////9/////v////3///////////////3/////9/9//v3///5////93////v////3////9/////v/////////9/////f/////////9///////////////9/////33///33///93////n////3////+/////v////3////9///////////////9//////////3////9//////////9////9/////f////7////9/////v////7////9/////f///////////////f/////////9/////f////////////9//v////7////9/////v////3////9/////v/////////9/////f/////////9///////////////9//////////3////9/////v////3///////////////3////9///////////////9//////////////////////////3////+/////v////3//////////f////3///////////////3////9/////////////////////////////////////v////7////9//////////3////9///////////////9/////f////////////////////////////////////3////9/////v////3///////////////3////9///////////////9///////////////////////////////+/////v////3////+/////f////3//////////v////3////9//////////3////+///////////////////f/f////3//////////f/////////+/////f////3//////////v////3////+/////f////3/////////////v/3////9/////v////3////+/////v////3////9/////v////7////9/////v////3////9/////v///////3///////v////3////+/////f////3//////////v////3////9//////////3//////////v////3//////3///f////3////+/////f///////////////f////3////+/////v////3//////////f////3////////////////////+/////f///////////////f/////////+/////f////3//////////f///////////////////////3/+/////v////3//////////f////3//////////v////3////9/////v////3///////////////3//////////f////3//////////f////////////////////3//////////v////3///////////////3//////////3////3////9/////v////3////+/////v////3////9///////////////9//////////3////9/////////////////////v////3////+/////f////3////////////////////9//////////3///////////////////////9//v////7////9/////v////3////9/////v/////////9/////f/////////9///////////////9//////////3////9//////////3//////////v////3////9///////////////////////////////9///////////////+/////v////3//////////f////3///////////////3////9/////////////////////////////////////f////3//////////f////////////////////3///////////////////////////////////////////////3////9/////v////3///////////////3////9///////////////9/////////////////////////////////////v////3///////////////3////////////////////9/////////////////////////////////////v////7////9/////v////3////9//////////7////9/////f/////////9//////////7/////////////v/3////9/////v////3////+/////v////3////9/////v////7////9/////v////3////9/////v////////f9/////f/////////9/////v/////////9/////f////7//////////f////7////9/////f////////////9//v/////////9/////v////3////9//////////7////9/////f/////////9/////v/////////9//////9///3////9/////v////3///////////////3////9/////v////7////9//////////3////9/////////////3/+/////v////3//////////f////3//////////v////3////9/////v////3///////////////3//////////v/////////9//////////3///////////////7////9/////f/////////9//////////////////////////3////9//////////3////////////////////9/////v/////////9//////////3///////////////9////9/////f////7////9/////v////7////9/////f///////////////f/////////9/////f////////////9//v////7////9/////v////3////9/////v/////////9/////f/////////9///////////////9//////////7//////////f////7////9/////f///////////////f///////////////f/////////////////////////9/////f/////////9/////v/////////9/////f/////////////////////////9/////////////////////v////7////9//////////3////9///////////////9/////f////////////////////////////////////3////9/////v////3///////////////3////9///////////////9///////////////////////////////9/////f/////////9/////////////////////f///////////////////////////////////////////////v/////////9//////////3////////////////////9//////////////////////////////////////////3////9/////v////3////+/////v////3////9/////v////7////9/////v////3////9/////////////3///////v////3////+/////f////3//////////v////3////9//////////3//////////v////3///////9//v/////////9/////v////3////9//////////7////9/////f/////////9/////v/////////9//////////3////9//////////3////////////////////9/////////////////////v////3////9/////////////3/+/////v////3//////////f////3//////////v////3////9/////v////3///////////////3//////////f////3//////////f////////////////////3//////////v////3///////////////3///////////////3////9//////////3////////////////////9/////v/////////9//////////3//////////////////////////////////////////////////////////v////3////9//////////3///////////////////////9//v////7////9/////v////3////9/////v/////////9/////f/////////9///////////////9//////////3////9//////////3//////////v////3////9///////////////////////////////9///////////////9/////f/////////9/////v/////////9/////f/////////////////////////9/////////////////////////////////////v////3////9///////////////////////////////9//////////////////////////3////9/////v////3///////////////3////9///////////////9/////////////////////////////////////v////3///////////////3////////////////////9/////////////////////////////////////v/////////9//////////3////////////////////9//////////////////////////////////////////3////9//////////3////////////////////9/////////////////////////////////////////w==");
 const label=(w,h)=>w+' × '+h;
 const key=(w,h)=>w+'x'+h;
 const dims=Object.keys(results).flatMap(h=>results[h].map((v,j)=>({w:j+4,h:+h,v})));
 const score=(n,h,blocked=[])=>{
   if(n===4&&h===4){
     const bits=blocked.reduce((m,i)=>m|(1<<i),0);
     return byte.charCodeAt(bits>>2)>>(2*(bits&3))&3
   }
   if(!blocked.length)return results[h][n-4];
   if(n*h-blocked.length<7)return 3;
   const off=new Set(blocked);
   for(let y=0;y<h;y++)for(let x=0;x<n;x++){
     for(const [dy,dx] of [[0,1],[1,0],[1,1],[1,-1]]){
       if(y+3*dy<h&&x+3*dx>=0&&x+3*dx<n&&[0,1,2,3].every(k=>!off.has((y+dy*k)*n+x+dx*k)))return 0
     }
   }
   return 3
 };
 const desc=v=>[T('Nieustalony','Unknown'),T('Wygrywa A','A wins'),T('Wygrywa B','B wins'),T('Remis','Draw')][v];
 function options(n,h,example=false){
   let a=example?opt('',label(n,h)+T(' · wybrany układ',' · selected setup'),''):'';
   for(let y=4;y<=6;y++){
     a+='<optgroup label="'+y+T(y===4?' wiersze':' wierszy',' rows')+'">';
     for(const b of dims.filter(d=>d.h===y)){
       a+=opt(key(b.w,b.h),label(b.w,b.h)+' · '+desc(b.v),example?'':key(n,h))
     }
     a+='</optgroup>'
   }
   return a
 }
 // A solved root is distinct from a full strategy. Never infer which move
 // wins from the root label alone. Only use certified moves listed below.
 function annotate(g){
   const {n,height:h,blocked,moves}=g;
   const v=score(n,h,blocked);
   g.startResult=v;
   if(!g.partial)return;
   if(blocked.length&&v===3){g.verdict.fill(3);return}
   if(moves.length||!v)return;
   g.verdict[0]=v;
   if(blocked.length)return;
   const root=key(n,h);
   const opening=root==='7x6'?[2,2,3,1,3,2,2]:root==='5x5'?[3,3,3,3,3]:v===2?Array(n).fill(2):null;
   if(!opening)return;
   const afterB=[4,2,4,3,5,3]; // one verified reply per opening on 6×6
   for(const [,i,c] of Strategy.choices(g,0)){
     g.verdict[i]=opening[c];
     // If the player to move loses, every legal move preserves that loss.
     if(opening[c]===1)for(const [,j] of Strategy.choices(g,i))g.verdict[j]=1;
     if(root==='6x6'){
       const j=Strategy.choices(g,i).find(e=>e[2]+1===afterB[c])[1];
       g.verdict[j]=2;
       for(const [,k] of Strategy.choices(g,j))g.verdict[k]=2
     }
   }
 }
 function title(v){
   return [T('Wynik nieustalony','Outcome unknown'),T('A może wymusić wygraną','A can force a win'),T('B może wymusić wygraną','B can force a win'),T('Obaj gracze mogą zagwarantować remis','Both players can secure a draw')][v]
 }
 function show(g,open){
   const {n,height:h,blocked}=g;
   const preset=!g.custom&&g.moves.length>0;
   const v=preset||!g.custom?g.verdict[0]:g.startResult;
   $('bsizes').innerHTML=options(n,h,!!blocked.length||preset);
   $('bsizes').setAttribute('aria-label',T('Plansza bez ograniczeń, kolumny × wiersze','Unrestricted board, columns × rows'));
   const which=preset?T('Start końcówki','Endgame start'):blocked.length?T('Od początku z ograniczeniami','Restricted start'):T('Od pustej planszy','From the empty board');
   text('bstartlabel',which+' · '+label(n,h));
   const tag=$('bstartverdict');
   tag.dataset.score=v;tag.textContent=desc(v);
   const yes=T('Tak','Yes'),no=T('Nie','No');
   text('byesA','A · '+T('pierwszy','first')+'  '+(v?v===1?yes:no:'?'));
   text('byesB','B · '+T('drugi','second')+'  '+(v?v===2?yes:no:'?'));
   const note=preset?T('Wartość dotyczy podanej końcówki.','The result applies to this endgame.'):
     !v?T('Okno nie wystarcza do rozstrzygnięcia tej gry.','This window cannot resolve the game.'):
     !blocked.length&&n===7&&h===6?T('A wygrywa tylko po otwarciu w kolumnie 4.','Only opening in column 4 wins for A.'):
     v===2?T('B wygrywa po każdym otwarciu A.','B wins after every opening by A.'):
     v===3?T('Obaj mogą zagwarantować remis.','Both players can secure a draw.'):T('A ma wygrywające otwarcie.','A has a winning opening.');
   text('bstartnote',note);
   $('benddemo').hidden=!!blocked.length||preset||n===4&&h===4;
   $('bmatrix').replaceChildren();
   for(const d of dims){
     const b=kb('',()=>{open(d.w,[],d.h);openBoard('play')});
     b.dataset.score=d.v;b.setAttribute('aria-pressed',!blocked.length&&!preset&&n===d.w&&h===d.h);
     b.innerHTML='<strong>'+label(d.w,d.h)+'</strong><span>'+desc(d.v)+'</span>';
     b.title=title(d.v);$('bmatrix').append(b)
   }
 }
 return {dims,key,label,score,desc,options,annotate,show,title}
})();

// The draft lives only inside the dialog. Cancelling leaves the game untouched.
function boardEditor(start,stop,resume) {
 const panel=$('cellEditor'),grid=$('bgrid'),sizes=$('beditsizes');
 let n,h,forbidden,applying=false;
 function refresh(){
   const cells=[...grid.children];
   for(let i=0;i<cells.length;i++){
     const off=forbidden.has(i),btn=cells[i];
     btn.setAttribute('aria-pressed',off);
     btn.textContent=off?'×':'';
     btn.setAttribute('aria-label',T('Wiersz ','Row ')+(1+Math.floor(i/n))+T(', kolumna ',', column ')+(1+i%n));
     btn.title=off?T('Przywróć pole','Restore cell'):T('Wyłącz pole','Forbid cell')
   }
   let total=0,free=0;
   for(let r=0;r<h;r++)for(let c=0;c<n;c++)for(let [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){
     if(r+3*dr>=h||c+3*dc<0||c+3*dc>=n)continue;
     total++;
     if([0,1,2,3].every(k=>!forbidden.has((r+k*dr)*n+c+k*dc)))free++
   }
   const count=forbidden.size,capacity=n*h-count;
   html('bmetrics',[[count,T('Niedozwolone','Forbidden')],[capacity,T('Dostępne','Playable')],[free+' / '+total,T('Linie długości 4','Lines of four')]].map(([x,s])=>'<span><strong>'+x+'</strong>'+s+'</span>').join(''));
   $('bclear').disabled=!count;
   const result=BoardSizes.score(n,h,Array.from(forbidden));
   text('bdraft',BoardSizes.title(result));
   $('bdraft').dataset.score=result;
   const info=n===4&&h===4||capacity<=6?T('Pełny graf od pustej planszy do końca gry.','Full graph from the empty board to all endings.'):T('Gra od pustej planszy. Graf pokazuje kolejne bloki po 6 ruchów. Znak ? oznacza nieustalony wynik.','Start from an empty board. The graph shows successive blocks of 6 moves. A ? indicates an unknown result.');
   text('bcoverage',!capacity?T('Brak dostępnych pól. Gra zacznie się i zakończy remisem.','No playable cells. The game will start and finish in a draw.'):!free?T('Każda linia jest przerwana. Wygrana jest niemożliwa. ','All lines are broken. No player can win. ')+info:info)
 }
 function fill(size,blocked,height){
   n=size;h=height;forbidden=new Set(blocked);
   sizes.innerHTML=BoardSizes.options(n,h);
   sizes.value=BoardSizes.key(n,h);
   for(const option of sizes.options)option.textContent=option.textContent.split(' · ')[0];
   sizes.setAttribute('aria-label',T('Wymiary planszy','Board dimensions'));
   $('bpicked').hidden=h!==n;
   grid.style.setProperty('--n',n);grid.replaceChildren();
   for(let i=0;i<n*h;i++){
     const b=kb('',()=>{if(forbidden.has(i))forbidden.delete(i);else forbidden.add(i);refresh()});
     grid.append(b)
   }
   refresh()
 }
 sizes.onchange=()=>{const [w,y]=sizes.value.split('x').map(Number);fill(w,[],y)};
 $('bclear').onclick=()=>{forbidden.clear();refresh()};
 $('bpicked').onclick=()=>fill(n,Lines.setup(n,undefined,h).blocked,h);
 $('bapply').onclick=()=>{applying=true;panel.close();start(n,Array.from(forbidden),h)};
 $('bclose').onclick=()=>panel.close();
 panel.onclose=()=>{if(!applying)resume()};
 return (size,blocked,height)=>{stop();applying=false;fill(size,blocked,height);panel.showModal()}
}

const BridgeGame=(()=>{
 let g,L,P,f,mode='adj',follow=false,expanded=false,eps=2,route=[0],log=[],cursor=0,current=0,group=-1;
 let cpu='none',human=1,timeout,paused=false,hints=false,guide=0,policy=null,planId=-1,imported=false;
 let lastCPU=null;const cache=new Map(),scope=scopeControl('bscope',()=>{if(g){guide=0;display()}},48);
 const shade=(k,dark=false)=>(dark?['#bac7d0','#67e3bc','#c4a4ff','#ffd080']:['#6a7e8d','#008573','#8354b6','#bc7216'])[k];
 const status=v=>[T('Nieustalony','Unknown'),T('Wygrywa A','A wins'),T('Wygrywa B','B wins'),T('Remis','Draw')][v];
 const short=v=>['?','A','B','='][v];
 const state=()=>g.states[current];
 const theirTurn=()=>cpu!=='none'&&state().turn!==human&&!state().winner;
 const cancel=()=>{clearTimeout(timeout);timeout=null};
 const actions=()=>Strategy.choices(g,current);
 const plots={bgraph:{},bviz:{}};
 const selected=()=>policy?.mask||scope.mask;
 const active=()=>screenMode!=='learn';
 function setup(raw,own=false){
   let d=own?null:cache.get(raw);
   if(!d){
     d=decodeBridge(raw);BridgeAdjacency.attach(d,raw,own);
     if(!own){d.pc=raw.pc;d.offsets=raw.offsets;d.layout=raw.drawing;d.orbitGraph=raw.orbitGraph;d.optimal=raw.optimal;d.mirror=raw.mirror;d.classes=raw.classes;cache.set(raw,d)}
     else{
       let x=0;d.offsets=[0];for(let s of d.states)d.offsets.push(x+=s.legal.length);
       d.layout=bridgePicture(d)
     }
     d.views=new Map()
   }
   activate(d,own);restart()
 }
 const prefix=()=>g.custom?g.moves.length:0;
 const relative=()=>cursor-prefix();
 const getFit=()=>f||(f=g.fit??=BProj.fit(g.n,g));
 function customGraph(template,n,blocked,moves=[],height=n){
   const d=BoardFilter.apply(template,n,blocked,moves,height);
   BoardSizes.annotate(d);
   d.custom=true;d.template=template;d.layout=bridgePicture(d);d.views=new Map();
   return d
 }
 function activate(d,own=false){
   cancel();lastCPU=null;$('bfold').checked=false;g=d;imported=own;L=g.layout;f=g.fit;group=-1;guide=0;policy=null;eps=g.states.length>1800?11:2;
   if(g.partial&&['optimal','hybrid'].includes(cpu))cpu='limited';
   if(!g.partial&&cpu==='limited')cpu='optimal';
   $('bnotice').hidden=true;resetPlot('bgraph');project();languageB();
   for(const id of ['breset','bsample','bedges','bpoints','bgroups']) $(id).disabled=false
 }
 // Navigate the history across successive precomputed six-ply windows.
 // route has local IDs. The log and its cursor span the entire game.
 function useWindow(start){
   const d=customGraph(g.template,g.n,g.blocked,log.slice(0,start),g.height);
   activate(d);route=[0];
   for(let j=start;j<Math.min(log.length,start+6);j++){
     const e=Strategy.choices(g,route[route.length-1]).find(a=>a[2]===log[j]);
     if(!e)throw Error('OUTSIDE_HISTORY');
     route.push(e[1])
   }
   current=route[relative()]
 }
 function advance(){
   if(g.partial&&!state().winner&&g.offsets[current]===g.offsets[current+1])useWindow(cursor)
 }
 function project(){
   if(mode==='adj'){P=null;group=-1;resetPlot('bviz');toolsB();return}
   getFit();
   const key=mode+(mode==='ball'?eps:'');
   if(!g.views.has(key)){
    const net=BProj.view(g.n,g,f,mode,eps);
    if(mode!=='pca'){
     net.rep=net.members.map(m=>Maps.centroid(f.sparse,m));
     net.colors=net.members.map(m=>{
       const a=[0,0,0,0];for(let i of m)a[g.verdict[i]]++;return a
     })
    }
    if(mode==='ball'&&g.states.length>5000)for(let k of g.views.keys())if(k.startsWith('ball'))g.views.delete(k);
    g.views.set(key,net)
   }
   P=g.views.get(key);group=-1;resetPlot('bviz');toolsB()
 }
 function toolsB(){
  for(let b of $('bviews').children)b.setAttribute('aria-pressed',b.dataset.mode===mode);
  const adj=mode==='adj';
  $('bgroups').hidden=mode==='pca'||adj;
  $('bpanel').closest('.work').classList.toggle('bwide',adj&&expanded);
  if(adj){
    text('bvcount',vertices(g.states.length)+' · '+edges(g.edges.length));
    const box=$('btools');box.replaceChildren();
    const followBtn=kb(T('Śledź ruchy','Follow moves'),()=>{
      follow=!follow;resetPlot('bviz');toolsB();paintB('bviz')
    });
    followBtn.id='bfollow';followBtn.setAttribute('aria-pressed',follow);
    const wideBtn=kb(expanded?T('Trzy panele','Three panels'):T('Poszerz graf','Widen graph'),()=>{
      expanded=!expanded;resetPlot('bviz');toolsB();paintAll()
    });
    wideBtn.id='bwiden';wideBtn.setAttribute('aria-pressed',expanded);
    const csv=kb('XY CSV',()=>download(['id,x,y,predecessors,successors',...g.adjxy.map(([x,y],i)=>[i+1,x/65535,y/65535,g.pred[i].length,g.offsets[i+1]-g.offsets[i]].join(','))].join('\n'),'bridges_xy.csv'));
    csv.className='linkbtn';box.append(followBtn,wideBtn,csv);
    return
  }
  text('bvcount',boards(g.states.length)+' · '+(mode==='pca'?count(g.states.length,'punkt|punkty|punktów','point'):nodes(P.members.length)+' · '+edges(P.edges.length)));
  if(mode==='pca')html('btools','<span>'+T('Zachowana wariancja','Variance retained')+'</span><b>'+perc(P.variance[0]+P.variance[1])+'</b>');
  if(mode==='mapper')text('btools',T('Filtr · liczba ruchów od startu','Lens · moves from start')+'  ·  '+count(P.cc,'składowa|składowe|składowych','component'));
  if(mode==='ball'){
   html('btools','<span>Hamming</span>'+choose('beps',BProj.radii(g.n,g).map(x=>[x,'ε = '+x]),P.eps,T('Promień kuli','Ball radius')));
   $('beps').onchange=e=>{eps=+e.target.value;project();display()}
  }
 }
 function schedule(){
  cancel();
  if(!g||!active()||!theirTurn()||paused||$('cellEditor').open)return;
  timeout=setTimeout(()=>{
    if(!g||!active()||!theirTurn()||paused||$('cellEditor').open)return;
    if(cpu==='hybrid'){
      lastCPU=Hybrid.choose(g,current,6);play(lastCPU.column);return
    }
    const a=actions(),pick=()=>a[Math.floor(Math.random()*a.length)];
    const choice=cpu==='optimal'||cpu==='limited'?(Strategy.best(g,current)[0]||pick()):pick();
    play(choice[2])
  },550)
 }
 function play(c){
  const e=actions().find(a=>a[2]===c);if(!e)return;
  cancel();paused=false;route.splice(relative()+1,Infinity,e[1]);log.splice(cursor,Infinity,c);
  cursor++;current=e[1];group=-1;advance();display();schedule()
 }
 function seek(k){
  if(k<0||k>log.length)return;
  cancel();lastCPU=null;paused=true;cursor=k;group=-1;
  if(relative()<0||relative()>=route.length)useWindow(6*Math.floor(Math.max(0,k-1)/6));
  else current=route[relative()];
  advance();display()
 }
 function restart(){
  if(!g)return;
  cancel();lastCPU=null;paused=false;cursor=current=0;route=[0];log=[];group=-1;
  if(prefix())useWindow(0);
  display();schedule()
 }
 function inspectPrevious(i){
   if(relative()>0&&i===route[relative()-1])seek(cursor-1);else inspect(i)
 }
 function inspect(i,k=-1){
  cancel();lastCPU=null;paused=true;group=k;
  if(i!==current){
   const path=g.paths[i];
   log=g.custom?g.moves.concat(path):path.slice();route=[0];current=0;
   for(let c of path){current=actions().find(e=>e[2]===c)[1];route.push(current)}
   cursor=log.length;advance()
  }
  display()
 }
 function playerUI(){
   html('players',choose('bcpu',[['none',T('Dwóch graczy','Two players')],['random',T('Komputer losowy','Random computer')],...(g.partial?[['limited',T('Komputer · w oknie','Computer · limited view')]]:[['optimal',T('Komputer optymalny','Optimal computer')],['hybrid',T('Hybryda optymalna','Optimal hybrid')]])],cpu,T('Tryb gry','Play mode'))+(cpu==='none'?'':choose('bhuman',[[1,T('Gram jako A','I play A')],[2,T('Gram jako B','I play B')]],human,T('Mój gracz','My player'))));
   function change(){cancel();lastCPU=null;paused=false;playerUI();display();schedule()}
   $('bcpu').onchange=e=>{cpu=e.target.value;change()};
   if($('bhuman'))$('bhuman').onchange=e=>{human=+e.target.value;change()}
 }
 function guidance(){
  $('bhintbox').hidden=!hints;$('bhelp').setAttribute('aria-pressed',hints);
  policy=null;
  if(!hints)return;
  const s=state(),best=Strategy.best(g,current),winning=g.verdict[current]===s.turn,tie=g.verdict[current]===3;
  const recommended=best.map(e=>e[2]+1).join(', ');
  const info=s.winner?status(s.winner):g.partial&&g.verdict[current]&&!best.length?BoardSizes.title(g.verdict[current])+T('. Brak danych o najlepszej kolumnie w tej pozycji.','. No best column is stored for this position.'):!g.verdict[current]?T('Wynik nieustalony. Oceny dotyczą ruchów widocznych w tym oknie.','Unknown result. Evaluations use the moves in this window.'):winning?T('Możesz wymusić wygraną. Wybierz kolumnę z listy ','You can force a win. Choose a column from ')+recommended:tie?T('Możesz zagwarantować co najmniej remis. Wybierz ','You can secure at least a draw. Choose ')+recommended:T('Przy bezbłędnej grze przeciwnika każdy ruch przegrywa.','Every move loses against perfect replies.');
  text('bhint',info);const el=$('bvalues');el.replaceChildren();
  for(let e of actions()){
    const b=kb((e[2]+1)+' · '+status(g.verdict[e[1]]),()=>play(e[2]));b.disabled=theirTurn();b.dataset.best=!!g.verdict[current]&&best.includes(e);el.append(b)
  }
  if(screenMode==='play'){
    text('bstrategy','');
    return
  }
  if(g.partial){
    guide=0;
    const hint=!g.blocked.length&&g.n===6&&g.height===6&&s.ply===1?
      T('Pokazujemy jedną sprawdzoną odpowiedź B. Inne ruchy też mogą wygrywać.','One verified response for B is shown. Other moves may also win.'):
      T('Znamy wybrane wyniki otwarć. Pełny plan można prześledzić w rozwiązanych końcówkach i na 4 × 4.','Selected opening results are known. Trace a full plan in a solved endgame or on 4 × 4.');
    text('bstrategy',g.blocked.length?T('Dla zmienionych reguł sprawdzamy tylko widoczne kontynuacje.','For changed rules only the visible continuations are checked.'):hint);return
  }
  const opts=[[0,T('Bez planu','Hide plan')],[1,T('Strategia A','Strategy A')],[2,T('Strategia B','Strategy B')]];
  if(s.winner)guide=0;
  html('bstrategy',s.winner?'':choose('bplan',opts,guide,T('Strategia','Strategy'))+'<span id="bplantext"></span>');
  if(!s.winner)$('bplan').onchange=e=>{
   guide=+e.target.value;scope.local=false;scope.paint();display()
  };
  if(guide){
   if(planId!==current||g.planPlayer!==guide||!g.lastPlan||g.planStart!==current){
     g.lastPlan=Strategy.plan(g,current,guide);g.planPlayer=guide;g.planStart=planId=current
   }
   policy=g.lastPlan;
   const guaranteed=g.verdict[current]===guide?T('wymusza wygraną','can force a win'):tie?T('gwarantuje co najmniej remis','secures at least a draw'):T('nie ma gwarancji remisu','cannot guarantee a draw');
   text('bplantext',short(guide)+' '+guaranteed+'. '+T('Podświetlamy jedną optymalną odpowiedź tego gracza w każdym stanie i wszystkie ruchy przeciwnika.','One optimal choice for this player in each position and every opponent reply are highlighted.'))
  }else if(!s.winner)text('bplantext',T('Wybierz gracza, aby zobaczyć jego plan na grafie.','Select a player to see their strategy on the graph.'))
 }
 function board(){
  const s=state(),n=g.n,h=g.height;
  text('bturn',s.winner?status(s.winner):T('Ruch gracza ','To play · ')+short(s.turn));
  text('bnum',idtext(current));text('bstatus',s.winner?T('Koniec gry','Game over'):!g.verdict[current]?T('Wynik nieustalony w tym oknie','Outcome unknown in this window'):T('Przy optymalnej grze · ','With perfect play · ')+status(g.verdict[current]));
  const box=$('bboard');box.style.setProperty('--n',n);
  const old=box.contains(document.activeElement)?document.activeElement.dataset.c:null;
  box.replaceChildren();
  const best=hints&&g.verdict[current]?Strategy.best(g,current).map(e=>e[2]):[];
  for(let c=0;c<n;c++){
   const btn=kb('',()=>play(c));btn.dataset.c=c;btn.disabled=theirTurn()||!s.legal.includes(c);
   let inside='<b>'+(c+1)+'</b>',spoken=[];
   for(let r=0;r<h;r++){
    const i=r*n+c,v=s.cells[i];spoken.push([T('puste','empty'),'A','B',T('pole niedozwolone','forbidden cell')][v]);
    inside+='<span class="piece p'+v+(s.line.includes(i)?' won':'')+'"><i></i></span>'
   }
   btn.innerHTML=inside;btn.setAttribute('aria-label',T('Kolumna ','Column ')+(c+1)+' · '+spoken.join(', '));
   if(best.includes(c))btn.className='best';
   box.append(btn)
  }
  if(old!=null)box.children[+old]?.focus({preventScroll:true});
  $('bundo').disabled=cursor===0;$('bredo').disabled=cursor>=log.length;$('bback').disabled=cursor===0;
  $('bresume').hidden=!(theirTurn()&&paused);
  text('bguide',s.winner?T('Cofnij ruch i sprawdź inną gałąź.','Undo to explore another branch.'):theirTurn()?paused?T('Pauza. Wybierz „Ruch komputera”.','Paused. Choose Computer move.'):T('Ruch komputera…','Computer is playing…'):g.blocked.length?T('Wybierz kolumnę. Pionek pomija szare pola.','Pick a column. Counters skip striped cells.'):T('Wybierz kolumnę. Wszystkie pola są dostępne.','Pick a column. All cells are playable.'));
  $('bhybrid').hidden=cpu!=='hybrid'&&cpu!=='limited';
  text('bhybrid',cpu==='limited'?T('Komputer korzysta ze znanych otwarć i z ruchów w oknie. Dalsza gra nie ma gwarancji optymalności.','The computer uses known openings and visible moves. Optimal play beyond the window is not guaranteed.'):lastCPU?(lastCPU.source==='book'?T('Ostatni ruch komputera z bazy otwarć.','Last computer move from the opening book.'):T('Ostatnia końcówka · zbadane pozycje ','Last endgame · positions evaluated ')+fmt(lastCPU.evaluated)):T('Do 6 wolnych pól komputer liczy końcówkę. Wcześniej korzysta z bazy.','With at most 6 free cells the computer solves the endgame. Earlier it uses the book.'));
  $('bflip').hidden=!g.mirror;$('bflip').disabled=g.mirror?.[current]===current;
  text('bpreset',g.custom&&(g.n>4||g.height>4)?T('Początek grafu po ruchach · ','Moves before this graph · ')+prefix():imported?T('Graf z pliku','Imported graph'):g.moves.length?T('Końcówka od ruchu ','Endgame after move ')+g.moves.length:T('Start z pustej planszy','Start from an empty board'));
  text('bstep',cursor+' / '+log.length);const hist=$('bhistory');hist.replaceChildren();
  for(let j=0;j<=log.length;j++){
    const b=kb(j?log[j-1]+1:'●',()=>seek(j));b.dataset.future=j>cursor;b.setAttribute('aria-pressed',j===cursor);
    b.title=j?T('Ruch ','Move ')+j:T('Początek','Start');b.setAttribute('aria-label',b.title+(j?' · '+(log[j-1]+1):''));hist.append(b)
  }
  text('bways',(prefix()?T('Dróg od początku okna · ','Paths from the window start · '):T('Dróg do tej pozycji · ','Paths to this position · '))+fmt(g.ways[current]));
  const cap=n*h-g.blocked.length;
  text('bbound',T('Każdy ruch zwiększa liczbę pionków o 1. Na tej planszy jest '+cap+' dostępnych pól, zajętych jest '+s.ply+'. Z tej pozycji można wykonać najwyżej '+(s.winner?0:cap-s.ply)+' kolejnych ruchów. Ta ściśle rosnąca i ograniczona liczba wyklucza cykle.','Each move adds one counter. This board has '+cap+' playable cells, '+s.ply+' occupied. At most '+(s.winner?0:cap-s.ply)+' more moves are possible. A strictly increasing bounded counter rules out cycles.'))
 }
 function describe(){
  const N=g.states.length;
  text('bquantity',policy?T('Stany strategii · ','Strategy positions · ')+fmt(policy.size)+' / '+fmt(N):scopeTitle(scope,N));
  text('bdesc',scope.local?T('Stan '+(current+1)+' · kontynuacje w zasięgu '+scope.depth+' '+(scope.depth===1?'ruchu':'ruchów')+'.','All continuations within '+scope.depth+' moves from position '+(current+1)+'.'):g.moves.length?T('Wszystkie kontynuacje po '+g.moves.length+' ruchach początkowych.','All continuations after '+g.moves.length+' initial moves.'):T('Cała gra od pustej planszy do wszystkich zakończeń.','Entire game from the empty board to all endings.'));
  text('btotal',T('Ruchy skierowane · ','Directed moves · ')+fmt(g.edges.length));
  if(scope.local||policy){
    let highlighted=0;
    for(let i=0;i<g.edges.length;i++){
      const e=g.edges[i];if(policy?policy.edge[i]:scope.mask[e[0]]&&scope.mask[e[1]])highlighted++
    }
    text('btotal',T('Wyróżnione ruchy · ','Highlighted moves · ')+fmt(highlighted)+' / '+fmt(g.edges.length));
    if(policy)text('bdesc',T('Wszystkie odpowiedzi na strategię od bieżącej pozycji.','All replies to the strategy from this position.'))
  }
  $('bunknown').hidden=!g.partial;
  if(g.partial){
    $('bscope').querySelector('button').textContent=T('Całe okno','Full window');
    if(!scope.local)text('bquantity',T('Pozycje w oknie · ','Positions in window · ')+fmt(N));
    const a=prefix(),b=a+6;
    text('bdesc',T('Graf po '+a+'–'+b+' ruchach. Po ruchu '+b+' otworzy się kolejne okno.','Positions after '+a+'–'+b+' moves. The next window opens after move '+b+'.')+(scope.local?T(' Podświetlenie kończy się na granicy okna.',' Highlighting stops at the window boundary.'):''))
  }
  $('omenu').hidden=!g.mirror;
  if(g.mirror)text('borbits',T('Po utożsamieniu odbić · ','After identifying reflections · ')+fmt(g.classes)+T(' klas z ',' classes from ')+boards(N)+T('. Lustrzany stan · ','. Reflected position · ')+(g.mirror[current]+1));
  text('blefttitle',L.quotient?T('Graf odbić','Reflection graph'):L.summary?T('Graf grup','Group graph'):T('Warstwy ruchów','Move layers'));
  text('bcounts',L.quotient?nodes(L.members.length)+' · '+edges(L.edges.length):L.summary?T('Grupy według ruchu i wyniku · ','Groups by ply and outcome · ')+L.members.length:vertices(N)+' · '+edges(g.edges.length));
  text('bleftnote',L.quotient?T('Każdy punkt łączy planszę z jej odbiciem. Strzałka oznacza możliwy ruch między klasami. Przybliż, aby wybrać punkt. Po prawej są nadal wszystkie pozycje.','Each point identifies a board with its reflection. Arrows are moves between classes. Zoom in to select a point. The right view still includes every position.'):L.summary?T('Jedno koło łączy pozycje o tej samej liczbie pionków i wyniku. Strzałka oznacza, że istnieje ruch między grupami. Kliknij grupę, aby wybrać jej reprezentanta.','A circle groups equal counter counts and outcomes. An arrow means at least one move connects the groups. Click a group to select its representative.'):T('Punkt to jedna pozycja. Strzałka to jeden ruch. Kolor pokazuje wynik przy optymalnej grze. Kliknij, aby przejść do pozycji.','A point is one position. An arrow is one move. Colour shows the perfect-play outcome. Click a point to go there.'));
  const a=L.members[L.ix[current]],m=selected();
  text('bdetail',L.summary?T('W bieżącej grupie · ','In the current group · ')+(m?fmt(a.reduce((z,i)=>z+m[i],0))+' / ':'')+boards(a.length):'');
  text('bfoot',T('Kolor oznacza wynik przy optymalnej grze. Obwódka wskazuje aktualną pozycję.','Colour shows the perfect-play outcome. A ring marks the current position.'));
  const block=$('bselection');block.replaceChildren();
  if(mode==='adj'){
    const preds=g.pred[current],opts=actions();
    const info=document.createElement('b');
    info.textContent=T('Poprzednicy','Incoming')+' · '+preds.length+'   /   '+T('Następnicy','Outgoing')+' · '+opts.length;
    block.append(info);
    if(preds.length){
      const prev=document.createElement('select');prev.setAttribute('aria-label',T('Wybierz poprzednika','Select predecessor'));
      prev.innerHTML=opt(-1,T('Poprzednik…','Predecessor…'),-1)+preds.map(k=>{
        const [i,,c]=g.edges[k];return opt(i,'#'+(i+1)+T(' · kol. ',' · col. ')+(c+1),-1)
      }).join('');
      prev.onchange=()=>{if(+prev.value>=0)inspectPrevious(+prev.value)};block.append(prev)
    }
    text('bmethod',T('Numer przy strzałce to kolumna. Kliknij go, aby zagrać. Linia przerywana prowadzi od poprzednika. Inny punkt wczytuje pozycję.','A number on an arrow is the column to play. Click it to move. Dashed lines come from predecessors. Other dots load positions.'));
    if(policy||scope.local){
      text('bmethod',policy?T('Wyróżniono tylko ruchy planu. Liczniki dotyczą wszystkich ruchów bieżącej pozycji.','Only the strategy moves are highlighted. Degrees count all moves at the current position.'):T('Wyróżniono kontynuacje zgodne z kierunkiem ruchów. Numery przy strzałkach pozwalają zagrać.','Highlighting follows the direction of play. Click a numbered arrow to move.'))
    }
    text('bfoot',T('Każda pozycja ma swój punkt. Kolor pokazuje wynik przy optymalnej grze. Pomarańczowa obwódka wskazuje aktualną pozycję.','Each position has a dot. Colour shows the perfect-play outcome. The orange ring marks the current position.'));
  }else if(mode==='pca'){
    const [x,y]=f.pca.xy[current];html('bselection','<b>PC1 · '+frac(x)+'</b><b>PC2 · '+frac(y)+'</b>');
    text('bmethod',T('Każda plansza daje jeden punkt. Różne pozycje mogą trafić w to samo miejsce. Kliknij punkt, by odczytać planszę.','Each board contributes a point. Projections may coincide. Click a point to inspect a board.'))
  }else{
    const options=P.owner.get(current);
    if(!options.includes(group))group=options[0];
    const a=P.members[group],i=a.indexOf(current);
    const el=document.createElement('b');el.textContent=T('Węzeł ','Node ')+(group+1)+' · '+(m?fmt(a.reduce((s,j)=>s+m[j],0))+' / ':'')+boards(a.length);
    block.append(el);
    if(a.length>1)block.append(kb(T('Kolejna w grupie','Next in group'),()=>inspect(a[(i+1)%a.length],group)));
    if(options.length>1)block.append(kb(T('Inny węzeł','Other node'),()=>inspect(current,options[(options.indexOf(group)+1)%options.length])));
    text('bmethod',(mode==='mapper'?T('Ten sam wynik w dwóch sąsiednich warstwach. ','Same result in two adjacent layers. '):T('Kule łączy wspólna pozycja. ','A shared position connects balls. '))+T('Kliknięcie wybiera stan najbliższy centroidowi.','Click to select the state closest to the centroid.'))
  }
 }
 function display(){
  if(!g)return;
  if(mode==='adj'&&plots.bviz.selected!==current){
   plots.bviz.hot=-1;plots.bviz.selected=current;$('bviz').parentNode.querySelector('.tip').hidden=true
  }
  if(screenMode!=='explore'){
    guidance();board();return
  }
  guidance();
  scope.mark(g,current,g.states.length,u=>Strategy.choices(g,u).map(e=>e[1]));
  board();describe();
  if(g.partial)text('bfoot',T('Szary punkt (?) oznacza wynik nieustalony w tym oknie. Złoty oznacza potwierdzony remis. Obwódka wskazuje aktualną pozycję.','A grey point (?) has an unknown outcome in this window. Gold is a proven draw. The ring marks the current position.'));
  paintAll()
 }
 function resetPlot(id){Object.assign(plots[id],{z:1,x:0,y:0,hot:-1,base:null});$(id).parentNode.querySelector('.tip').hidden=true}
 function paintAll(){
  if(!g||screenMode!=='explore')return;
  paintB('bgraph');paintB('bviz')
 }
 function paintB(id){
  const cv=$(id),w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
  const left=id==='bgraph',pca=!left&&mode==='pca',net=left?L:P,mask=selected(),t=plots[id],dpr=Math.min(devicePixelRatio||1,2);
  if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr)}
  const ctx=cv.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  if(!left&&mode==='adj'){
   BridgeAdjacency.paint(cv,ctx,t,g,current,mask,policy,route,relative(),shade,follow);return
  }
  const N=net.members.length,key=[w,h,t.x,t.y,t.z,dpr].join('/');
  if(t.key!==key||t.net!==net||!t.base){
   t.p=net.xy.map(([x,y])=>[w/2+t.x+(x-.5)*(w-57)*t.z,(h-12)/2+t.y+(y-.5)*(h-98)*t.z]);
   t.key=key;t.net=net;t.base=true;t.bitmap=null;
   if(pca&&N>2000){
     t.bitmap=document.createElement('canvas');t.bitmap.width=cv.width;t.bitmap.height=cv.height;
     const c=t.bitmap.getContext('2d');c.scale(dpr,dpr);c.globalAlpha=.46;
     const r=Math.min(3,1.35*Math.sqrt(t.z));
     for(let i=0;i<N;i++){const [x,y]=t.p[i];c.fillStyle=shade(g.verdict[i]);c.fillRect(x-r/2,y-r/2,r,r)}
   }
  }
  const dot=(x,y,r,color,outline,width=1)=>{
   ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(color){ctx.fillStyle=color;ctx.fill()}if(outline){ctx.lineWidth=width;ctx.strokeStyle=outline;ctx.stroke()}
  };
  const caption=(s,x,y,color,align='left',size=11)=>{
   ctx.font='600 '+size+'px system-ui';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(s,x,y)
  };
  const now=left?L.ix[current]:pca?current:group;
  const radius=i=>Math.min(1.6,Math.pow(t.z,.22))*(left?net.quotient?1.8:net.summary?Math.min(10,4+Math.log2(net.members[i].length)*.35):N>480?2.45:N>110?3.7:5.7:pca?N>2000?1.8:N>400?2.4:4.1:mode==='mapper'?Math.min(15,Math.max(4,(w-54)/Math.max(1,L.h)*.32)):Math.min(19,4+Math.sqrt(net.members[i].length/g.states.length)*18));
  t.r=radius;
  if(left){
   caption(g.custom&&g.moves.length?T('RUCHY OD POCZĄTKU OKNA','MOVES FROM WINDOW START'):T('RUCHY OD STARTU','MOVES FROM START'),15,16,'#a8cbd3');
   for(let j=0;j<=L.h;j++){
    const x=w/2+t.x+(L.h?j/L.h-.5:0)*(w-57)*t.z;
    if(x<8||x>w-8||L.h>16&&j%2)continue;
    ctx.fillStyle='#bad5dc15';ctx.fillRect(x,36,1,h-87);
    caption(''+j,x,h-44,g.level[current]===j?'#ffae79':'#bdd0d6','center')
   }
  }else if(pca){
   caption('PC2  '+perc(P.variance[1]),16,17,'#577278');caption('PC1  '+perc(P.variance[0]),w-12,h-44,'#577278','right')
  }else if(mode==='mapper'){
   caption(T('WARSTWY RUCHÓW','MOVE LAYERS'),14,16,'#56757b');
   const seen=new Set();
   P.bounds.forEach(([a,b],i)=>{if(!seen.has(a)){seen.add(a);caption(a+'–'+b,t.p[i][0],h-42,'#59717a','center',L.h>10?8:10)}})
  }
  const big=!!t.bitmap;
  let lit=null;
  if(mask&&!pca)lit=net.members.map(m=>m.some(i=>mask[i]));
  if(big){
    ctx.globalAlpha=mask?.13:1;ctx.drawImage(t.bitmap,0,0,w,h);ctx.globalAlpha=1
  }
  if(!pca){
   let liveEdges=null;
   if(mask&&left&&L.summary){
    liveEdges=new Set();
    for(let i=0;i<mask.length;i++)if(mask[i])for(let k=g.offsets[i];k<g.offsets[i+1];k++){
      const v=g.edges[k][1];if(mask[v]&&(!policy||policy.edge[k]))liveEdges.add(L.ix[i]*N+L.ix[v])
    }
   }
   for(let k=0;k<net.edges.length;k++){
    const [i,j]=net.edges[k],hot=i===now||j===now||i===t.hot||j===t.hot;
    const on=!mask||(liveEdges?liveEdges.has(i*N+j):left&&policy?policy.edge[k]:lit[i]&&lit[j]);
    const [x,y]=t.p[i],[a,b]=t.p[j],angle=Math.atan2(b-y,a-x),u=Math.cos(angle),v=Math.sin(angle);
    const targetX=a-u*(radius(j)+1),targetY=b-v*(radius(j)+1);
    ctx.globalAlpha=on?hot?.93:mask?.82:net.quotient?.10:net.summary?.50:net.edges.length>700?.18:.38:.065;
    ctx.strokeStyle=ctx.fillStyle=left?(hot?'#fff5d5':'#abd3e0'):(hot?'#1a4d5a':'#6d9097');
    ctx.lineWidth=hot?1.7:1;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(targetX,targetY);ctx.stroke();
    if(left&&(!L.quotient||hot||t.z>2)){
     const length=hot?5:3.8;
     ctx.beginPath();ctx.moveTo(targetX,targetY);ctx.lineTo(targetX-length*u-2.2*v,targetY-length*v+2.2*u);
     ctx.lineTo(targetX-length*u+2.2*v,targetY-length*v-2.2*u);ctx.closePath();ctx.fill()
    }
   }
  }
  function mark(i){
   const [x,y]=t.p[i];if(x< -30||x>w+30||y< -30||y>h+30)return;
   const m=net.members[i],r=radius(i),hot=t.hot===i,here=now===i;
   const on=!mask||(pca?mask[i]:lit[i]);
   ctx.globalAlpha=on||hot?1:.13;
   if(!left&&!pca){
     let start=-Math.PI/2;
     for(let v of (g.partial?[1,2,3,0]:[1,2,3])){
      const size=P.colors[i][v];if(!size)continue;
      const end=start+2*Math.PI*size/m.length;
      ctx.fillStyle=shade(v);ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,r,start,end);ctx.closePath();ctx.fill();start=end
     }
     if(r>=13&&m.length<10000)caption(''+m.length,x,y,'white','center',10)
   }else dot(x,y,r,shade(g.verdict[m[0]],left),big?null:left?'#122e3a':'white',.8);
   if(hot||here){
    dot(x,y,r+3.1,null,left?'#122d39':'#fff',5);
    dot(x,y,r+3.1,null,here?(left?'#ffa36e':'#c64413'):(left?'white':'#1c344f'),2.4)
   }
  }
  if(big){
    if(mask)for(let i=0;i<N;i++)if(mask[i])mark(i)
  }else for(let i=0;i<N;i++)if(i!==now&&i!==t.hot)mark(i);
  if(t.hot>=0&&t.hot!==now)mark(t.hot);
  if(now!=null&&now>=0)mark(now);ctx.globalAlpha=1;
  if(left)caption(T('Powiększaj i przesuwaj','Zoom and pan'),14,h-19,'#bad0d7');
  else {let x=19;for(let v of (g.partial?[1,2,3,0]:[1,2,3])){dot(x,h-19,4,shade(v));caption(v===3?T('Remis','Draw'):short(v),x+9,h-19,'#496873');x+=v===3?54:39}}
 }
 function bind(id){
  const cv=$(id),t=plots[id],left=id==='bgraph',tip=cv.parentNode.querySelector('.tip');let drag=null;
  const local=e=>{const box=cv.getBoundingClientRect();return [e.clientX-box.left,e.clientY-box.top]};
  const adjacency=()=>!left&&mode==='adj';
  function untrack(){if(adjacency()&&follow){follow=false;$('bfollow').setAttribute('aria-pressed','false')}}
  function hit(e){
   if(adjacency())return BridgeAdjacency.hit(t,...local(e));
   if(!t.p)return -1;
   let [x,y]=local(e),best=1e6,j=-1;
   for(let i=0;i<t.p.length;i++){
    const dx=x-t.p[i][0],dy=y-t.p[i][1],q=dx*dx+dy*dy;
    if(q<best&&q<(t.r(i)+5)**2){j=i;best=q}
   }
   return j
  }
  function hide(){tip.hidden=true;t.hot=-1}
  function zoomB(v,x=0,y=0){
   if(!g)return;hide();untrack();if(v===0)resetPlot(id);
   else{const z=Math.max(.6,Math.min(adjacency()?384:36,t.z*v));t.x=x+(t.x-x)*z/t.z;t.y=y+(t.y-y)*z/t.z;t.z=z}
   paintB(id)
  }
  t.controls=()=>{
   const box=cv.parentNode.querySelector('.lensbtns');box.replaceChildren();
   for(let [s,k,label] of [['−',1/1.35,T('Pomniejsz','Zoom out')],['+',1.35,T('Powiększ','Zoom in')],['⟲',0,T('Cały widok','Fit view')]]){
    const b=kb(s,()=>zoomB(k));b.setAttribute('aria-label',label);box.append(b)
   }
   cv.setAttribute('aria-label',left?T('Graf skierowany','Directed graph'):T('Wizualizacja','Visualisation'))
  };
  cv.onwheel=e=>{if(e.ctrlKey||e.metaKey)return;e.preventDefault();const [x,y]=local(e);zoomB(Math.exp(-.002*e.deltaY),x-cv.clientWidth/2,y-(cv.clientHeight-12)/2)};
  cv.onpointerdown=e=>{if(!g||e.button!==0)return;hide();cv.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,t.x,t.y,false]};
  cv.onpointermove=e=>{
   if(!g)return;
   if(drag){
     const x=e.clientX-drag[0],y=e.clientY-drag[1];if(Math.hypot(x,y)>4)drag[4]=true;
     if(drag[4]){untrack();t.x=drag[2]+x;t.y=drag[3]+y;paintB(id)}return
   }
   const i=hit(e);if(t.hot===i)return;
   hide();t.hot=i;cv.style.cursor=i<0?'grab':'pointer';paintB(id);if(i<0)return;
   const a=adjacency()?[i]:(left?L:P).members[i],m=selected();
   tip.textContent=(a.length===1?idtext(a[0]):(m?fmt(a.reduce((s,j)=>s+m[j],0))+' / ':'')+boards(a.length))+(left||mode!=='ball'?' · '+status(g.verdict[a[0]]):'');
   if(adjacency()){
     const next=actions().find(e=>e[1]===i);
     if(next)tip.textContent+=T(' · kolumna ',' · column ')+(next[2]+1)
   }
   tip.hidden=false;const [x,y]=local(e);tip.style.left=Math.max(2,Math.min(x+8,cv.clientWidth-tip.offsetWidth-5))+'px';tip.style.top=Math.max(2,y-39)+'px'
  };
  cv.onpointerup=e=>{
   const moved=drag?.[4];drag=null;if(moved!==false)return;
   const i=hit(e);if(i<0)return;hide();
   if(adjacency()){
     const next=actions().find(e=>e[1]===i);
     if(next&&!theirTurn())play(next[2]);else inspectPrevious(i);
     return
   }
   const a=(left?L:P).members[i];inspect(a.length===1?a[0]:Maps.centroid(getFit().sparse,a),left||mode==='pca'?-1:i)
  };
  cv.onpointerleave=()=>{hide();if(g)paintB(id)};cv.onpointercancel=()=>{drag=null;hide()};
  cv.onkeydown=e=>{
   if(!g)return;
   if(adjacency()){
     if(/^[1-8]$/.test(e.key)){e.preventDefault();if(!theirTurn())play(+e.key-1);return}
     if(e.key==='ArrowLeft'){e.preventDefault();seek(cursor-1);return}
     if(e.key==='ArrowRight'){e.preventDefault();seek(cursor+1);return}
     if(e.key==='ArrowUp'||e.key==='ArrowDown'){
       e.preventDefault();let next=actions();if(!next.length)return;
       const k=next.findIndex(a=>a[1]===t.hot);t.hot=next[(k<0?0:(k+(e.key==='ArrowUp'?-1:1)+next.length)%next.length)][1];
       cv.setAttribute('aria-label',idtext(t.hot)+' · '+status(g.verdict[t.hot]));paintB(id);return
     }
     if(e.key==='Enter'){const m=actions().find(a=>a[1]===t.hot);if(m&&!theirTurn()){hide();play(m[2])}return}
   }
   if(e.key.startsWith('Arrow')){e.preventDefault();const d=['ArrowRight','ArrowDown'].includes(e.key)?1:-1;inspect((current+d+g.states.length)%g.states.length)}
   if(['+','-','0'].includes(e.key))zoomB(e.key==='+'?1.3:e.key==='-'?1/1.3:0)
  };
  new ResizeObserver(()=>{if(g&&screenMode==='explore')paintB(id)}).observe(cv)
 }
 function languageB(){
  if(!g)return;
  scope.paint();playerUI();toolsB();for(let t of Object.values(plots))t.controls();
  BoardSizes.show(g,openCustom);
  $('bmirror').setAttribute('aria-pressed',!!g.mirror);
  text('bblocked',g.blocked.length);
  $('bexamples').setAttribute('aria-label',T('Rozwiązane przykłady','Solved examples'));
  $('bfree').setAttribute('aria-pressed',!g.blocked.length&&(g.custom||!g.moves.length));
  const lessons=[
   [T('Czy znamy całą strategię, gdy znamy zwycięzcę?','Does knowing the winner give us a complete strategy?'),T('Strategia wygrywająca musi podać odpowiedź na każdy legalny ruch przeciwnika, aż do zwycięstwa. Na pustej 7 × 6 znamy zwycięskie otwarcie A w kolumnie 4. Na pustej 6 × 6 wygrywa B. Po otwarciach A w kolumnach 1, 2, 3, 4, 5, 6 sprawdzone odpowiedzi B to odpowiednio 4, 2, 4, 3, 5, 3. Zostały obliczone dokładnym przeszukiwaniem gry. Późniejsze szare punkty w oknie nadal mogą wymagać analizy. Pełny plan dla przykładowej końcówki zobaczysz, wybierając „Zagraj w rozwiązaną końcówkę”, „Podpowiedzi” i strategię danego gracza.','A winning strategy needs an answer to every legal move of the opponent until victory. On 7 × 6 the winning opening for A is column 4. On 6 × 6, B wins. After A opens in columns 1, 2, 3, 4, 5, 6, verified B responses are 4, 2, 4, 3, 5, 3 respectively. These were obtained by exact game search. Later grey positions in a window may still need analysis. Choose Play a solved endgame, Hints and a player’s strategy to see a complete plan for that example.')],
   [T('Co zmienia niedozwolone pole?','What changes when a cell is forbidden?'),T('Wybierz „Bez ograniczeń”, aby rozpocząć grę na pustej planszy, na której każde pole jest dostępne. W edytorze „Niedozwolone pozycje” klikaj dowolne pola. Ponowne kliknięcie przywraca pole. Licznik linii obejmuje wszystkie odcinki czterech sąsiednich pól w pionie, poziomie i po skosie. Pokazuje, ile zostało po wyłączeniu pól. Na planszy 4 × 4 porównaj 161 029 pozycji bez ograniczeń z 86 172 po wyłączeniu pola w trzecim wierszu i drugiej kolumnie. Obie gry kończą się remisem przy optymalnej grze.','Choose Unrestricted to start from an empty board with all cells available. In Forbidden cells, click a cell to disable it and click again to restore it. The line count shows the remaining horizontal, vertical and diagonal segments of four adjacent cells. Compare 161,029 positions on an unrestricted 4 × 4 board with 86,172 when row 3, column 2 is forbidden. Perfect play draws both games.')],
   [T('Jak duży graf oglądam?','How much of the graph is shown?'),T('Na planszy 4 × 4 widzisz cały graf dla wybranych zasad. Na wszystkich pozostałych rozmiarach możesz grać od początku do końca. Każde okno pokazuje do sześciu kolejnych ruchów od ustalonej pozycji. Po ostatnim ruchu okna widok przenosi się do następnego bloku. Cofnij przywraca również poprzedni blok. Numeracja i liczba dróg dotyczą bieżącego grafu. Znak ? oznacza, że widoczne kontynuacje nie rozstrzygają wyniku. Gotowe końcówki w menu „Rozwiązane przykłady” pokazują wszystkie kontynuacje.','The 4 × 4 graph covers the entire game under your rules. Play all other sizes from start to finish in windows of up to six moves. At the end of a window a new one opens. Undo can return to a previous window. Position IDs and path counts refer to the current graph. A ? means that the visible continuations do not establish the result. Solved examples include every continuation of their endgames.')],
   [T('Skąd pochodzą krawędzie?','Where do the edges come from?'),T('Notebook zapisuje graf ciągów pionków w kolumnach. Po wyborze pól przypisujemy pionki do dostępnych miejsc od dołu. Odrzucamy ruchy do pełnych kolumn, ruchy po wygranej i stany nieosiągalne. Wyniki obliczamy od końca na pozostałym grafie. Zmiana promienia sąsiedztwa tylko podświetla fragment tego grafu.','The notebook saves a graph of counter sequences in columns. Counters fill the available places from the bottom. We filter out moves into full columns, moves after a win, and unreachable states, then evaluate the remaining graph backwards. Changing the neighbourhood radius only highlights the selected part.')],
   [T('Graf sąsiedztwa czy PCA?','Adjacency graph or PCA?'),T('W widoku Graf każdy wierzchołek to jedna plansza. Strzałka odpowiada pojedynczemu legalnemu ruchowi. Do rozmieszczenia punktów wykorzystujemy sąsiedztwa w grafie bez kierunków. Wynik gry wpływa tylko na kolor. Bliskość na ekranie jest przybliżeniem, o sąsiedztwie decyduje krawędź. W gęstych grafach groty strzałek pokazujemy przy wybranej lub wskazanej pozycji i po dostatecznym przybliżeniu. W trybie „Śledź ruchy” kamera obejmuje jej bezpośrednich poprzedników i następników. Przybliżenie nie zmienia grafu. Z klawiatury możesz zagrać numerem kolumny. Strzałki w lewo i w prawo przeglądają historię.','In Graph each vertex represents a single board. A directed edge represents one legal move. We position points using adjacency with direction ignored. Only the colours use game outcomes. Screen proximity is approximate. An edge determines actual adjacency. Arrowheads appear around the current or hovered position and on long edges when zoomed in. Follow moves frames immediate predecessors and successors. Zoom changes the camera only. Type a column number to play or use the left and right arrow keys to step through history.')+' '+T('Na 4 × 4 wizualizujemy całą grę, a w rozwiązanych końcówkach wszystkie kontynuacje od ustalonych początków. Pliki z notebooka korzystają z układu warstwowego. PCA porównuje bity zajętości pól, więc potrafi nałożyć różne pozycje.','The 4 × 4 examples cover the entire game. Solved endgames cover all continuations from their listed openings. Notebook imports use a layered layout. PCA compares binary cell features, so different positions can overlap.')],
   [T('Czy odbicie lustrzane daje tę samą grę?','Does reflection preserve the game?'),T('Identyczne pozycje osiągnięte różnymi drogami łączymy zawsze. Odbicie lewo–prawo jest symetrią całego grafu, gdy zachowuje niedozwolone pola i stan początkowy. W przykładach 4 × 4 i 6 × 6 przeszkadza układ niedozwolonych pól, a w zwykłej końcówce 5 × 5 przeszkadza układ pionków. Wybierz „5 × 5 z symetrią”, zagraj z boku i odbij planszę. Włącz „Scal odbicia na grafie”. Wskazówki korzystają z 1290 klas zamiast 2536 osobnych ocen ruchów. 44 pozycje są własnym odbiciem, więc liczba klas wynosi (2536 + 44) / 2. Kolumna c przechodzi w n + 1 − c. Zachowujemy osobne punkty dla obu orientacji, aby można je było porównać. Notebook Symmetry oblicza graf ilorazowy.','Equal positions reached by different histories always merge. A left-right reflection preserves the entire game graph when both forbidden cells and the initial position are invariant. Forbidden cells break symmetry in the original 4 × 4 and 6 × 6 examples. The ordinary 5 × 5 endgame has asymmetric counters. Choose “Symmetric 5 × 5”, play near the side and reflect. Turn on “Merge reflections on graph”. Hints use the 1,290 classes. There are 44 fixed positions, so the count is (2,536 + 44) / 2. Column c maps to n + 1 − c. Both orientations remain visible for comparison. The Symmetry notebook computes the quotient.')],
   [T('Hybryda i rozwiązanie 2swap','Hybrid and 2swap’s solution'),T('W trybie hybrydowym komputer do chwili, gdy zostaje sześć wolnych pól, korzysta z zapisanych ocen. Od tego momentu liczy minimaks na zapisanych krawędziach aż do końca, używając tylko wyników terminalnych i pamiętając wynik każdej odwiedzonej pozycji. Pokazujemy liczbę sprawdzonych pozycji. Pełne dane zachowujemy na potrzeby wykresów. 2swap omawia taki kompromis. Jego końcowa metoda WeakC4 zapisuje otwarcia i przechodzi do reguł odpowiedzi zwanych steady states. Zapewnia zwycięstwo z właściwego otwarcia bez przeszukiwania podczas gry.','The hybrid computer reads stored evaluations until six cells remain. From there it runs minimax on saved edges, using terminal outcomes and memoising visited positions. We show the number evaluated. Complete data remain available for visualisation. 2swap discusses this trade-off. The final WeakC4 method stores openings and then uses steady-state response rules, securing a win from the prescribed opening without runtime search.')],
   [T('Jak znaleźć strategię wygrywającą?','How do we find a winning strategy?'),T('W pełnym grafie oznaczamy wyniki pozycji końcowych. Idziemy od ostatniej warstwy do pierwszej. Jeśli choć jeden ruch prowadzi do wygranej gracza na ruchu, ma on strategię wygrywającą. W przeciwnym razie wybiera remis, gdy może. Jeżeli wszystkie ruchy przegrywają, wygrywa przeciwnik. To metoda minimaks.','The full graph labels terminal boards and works backwards. If a move leads to a win for the mover, the mover can force a win. Otherwise a drawing move is preferred if available. If every move loses, the opponent wins. This is minimax.')+' '+T('Włącz podpowiedzi i wybierz strategię A lub B. Dla każdej możliwej odpowiedzi przeciwnika sprawdź, czy gracz może nadal osiągnąć swój cel. Komputer optymalny zachowuje najlepszy wynik. Przy remisie ocen preferuje natychmiastowe zakończenie, potem środek. Komputer losowy losuje spośród legalnych kolumn.','Turn on hints and choose A or B. For each opposing reply, check whether the player can still reach their goal. The optimal computer preserves the best outcome. It breaks ties by preferring immediate finishes, then central columns. The random computer samples legal columns.')],
   [T('Co podświetla sąsiedztwo?','What does the neighbourhood highlight?'),T('Promień r obejmuje aktualny wierzchołek i wszystkie pozycje osiągalne w co najwyżej r kolejnych ruchach zgodnie ze strzałkami. W grupie wystarczy jedna taka pozycja. W widoku grupowym strzałka świeci, gdy rzeczywisty ruch łączy wyróżnione pozycje. Zmiana promienia pozostawia ten sam graf, osie i grupy.','Radius r includes the current vertex and positions reachable within r forward moves. A single such position highlights its group. A bundled arrow lights up when an actual move joins highlighted states. Changing the radius preserves the graph, axes and groups.')],
   [T('Wektor i odległość','Vector and distance'),T('Dwa bloki po jednym bicie na pole oznaczają zajęcie pól przez A i B. Pole niedozwolone ma zawsze dwa zera. Każdy ruch zmienia jeden bit. Odległość Hamminga to liczba różnych bitów. Odległość euklidesowa jest jej pierwiastkiem.','Two blocks of one bit per cell indicate cell occupancy by A and B. A forbidden cell always has two zeros. A move flips one bit. Hamming distance counts differing bits. Euclidean distance is its square root.')+' '+T('Dla tej planszy wymiar wynosi ','The current dimension is ')+2*g.n*g.height+'.'],
   [T('PCA, Mapper i Ball Mapper','PCA, Mapper and Ball Mapper'),T('PCA rzutuje wycentrowane wektory na dwa główne kierunki. Każdą pozycję liczymy raz. Mapper używa par sąsiednich warstw [j, j+1]. W każdej parze grupuje wyłącznie po wyniku minimaksowym, co z góry rozdziela wyniki. Ball Mapper pokrywa wektory kulami Hamminga. Pierwszym środkiem jest start, kolejnymi punkty najdalsze od wybranych. Przy dużych zbiorach pokazujemy zakres promieni ograniczający liczbę środków. W obu metodach łączymy węzły o wspólnej pozycji. Kolorowe sektory oznaczają udziały wyników. Reprezentant minimalizuje odległość do średniej grupy w przestrzeni bitów.','PCA projects centred vectors onto the first two principal directions, counting each board once. Mapper takes overlapping level pairs [j, j+1] and clusters only by minimax outcome, separating outcomes by design. Ball Mapper covers vectors by Hamming balls. Starting at the initial position, choose centres farthest from earlier centres. The radius range limits the number of centres in large examples. Both methods link groups sharing a position. Sectors show outcome proportions. A representative minimises distance to the group mean in bit space.')]
  ];
  html('bnotes',lessons.map(([h,p])=>'<details><summary>'+h+'</summary><p>'+p+'</p></details>').join(''));
  const title=[T('Plansza','Board'),T('Ruchy przed startem','Opening moves'),T('Pozycje','Positions'),T('Ruchy','Moves'),T('Partie','Games'),T('Wynik','Result')];
  html('bstats','<thead><tr>'+title.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+bridgeMeta.map(m=>'<tr>'+[m.n+' × '+m.n+(m.mirror?T(' z symetrią',' symmetric'):m.free?T(' bez ograniczeń',' unrestricted'):T(' z ograniczeniami',' restricted')),m.ply,fmt(m.N),fmt(m.E),fmt(m.paths),status(m.result)].map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody>');
  text('bprefix',T('Ruchy przed startem wybranego grafu · ','Moves preceding the selected graph · ')+(g.moves.map(i=>i+1).join(', ')||'—'))
 }
 bind('bgraph');bind('bviz');
 $('bviews').onclick=e=>{if(g&&e.target.dataset.mode){mode=e.target.dataset.mode;project();display()}};
 $('bundo').onclick=()=>seek(cursor-1);$('bredo').onclick=()=>seek(cursor+1);$('bback').onclick=()=>seek(0);
 $('breset').onclick=restart;$('bresume').onclick=()=>{paused=false;display();schedule()};
 $('bsample').onclick=()=>{if(!g)return;const ids=g.states.flatMap((s,i)=>s.winner?[]:[i]);inspect(ids[Math.floor(Math.random()*ids.length)]??0)};
 $('bhelp').onclick=()=>{hints=!hints;guide=0;display()};
 $('bmirror').onclick=()=>openSize('mirror');
 $('bfold').onchange=()=>{L=$('bfold').checked?g.orbitGraph:g.layout;resetPlot('bgraph');display()};
 $('bflip').onclick=()=>{if(g.mirror)inspect(g.mirror[current])};
 $('bbook').onclick=()=>getBook('Bridges_generator.ipynb');
 $('bedges').onclick=()=>download(['source,target,column',...g.edges.map(([a,b,c])=>[a+1,b+1,c+1].join(','))].join('\n'),'bridges_edges.csv');
 $('bpoints').onclick=()=>download(['id,ply,ways,result,PC1,PC2,'+Lines.bits(state()).map((_,i)=>'bit'+i).join(','),...g.states.map((s,i)=>[i+1,s.ply,g.ways[i],g.verdict[i],...getFit().pca.xy[i],...Lines.bits(s)].join(','))].join('\n'),'bridges_points.csv');
 $('bgroups').onclick=()=>download(['node,state,representative',...P.members.flatMap((m,i)=>m.map(j=>[i+1,j+1,P.rep[i]+1].join(',')))].join('\n'),'bridges_groups.csv');
 $('bload').onclick=()=>$('bfile').click();
 $('bfile').onchange=async e=>{
   const file=e.target.files[0];e.target.value='';if(!file)return;
   const seq=++token;
   try{
     if(file.size>35e6)throw Error();
     const raw=JSON.parse(await file.text());
     if(seq!==token)return;
     setup(raw,true);rememberBoard('bridges')
   }
   catch{warn(T('Wczytaj poprawny, kompletny graf z notebooka do 200 000 pozycji i 35 MB.','Import a complete notebook graph of at most 200,000 states and 35 MB.'))}
 };
 let token=0;
 function warn(msg){text('bnotice',msg);$('bnotice').hidden=false}
 async function openSize(n){
  const seq=++token;cancel();warn(T('Otwieram zapisany graf…','Loading the saved graph…'));
  try{
    const archive=await getBridge(n);
    if(seq===token){setup(archive);rememberBoard('bridges')}
  }catch(e){console.error(e);warn(T('Nie udało się otworzyć danych. Sprawdź połączenie i spróbuj ponownie.','Could not open data. Check your connection and try again.'))}
 }
 async function openCustom(n,blocked,height=n){
   const seq=++token;cancel();
   warn(T('Wczytuję graf dla wybranych pól…','Loading the graph for the selected cells…'));
   try{
     await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
     const template=await getBridge('template'+(n===4&&height!==4?'short4':n));
     if(seq!==token)return;
     if(!g?.custom||g.n!==n||g.height!==height||prefix()||g.blocked.join()!==Lines.setup(n,blocked,height).blocked.join()){
       activate(customGraph(template,n,blocked,[],height))
     }
     $('bnotice').hidden=true;
     if(!blocked.length){
       const hash=n===4&&height===4?'free':n===7&&height===6?'classic':'board-'+BoardSizes.key(n,height);
       rememberBoard(hash)
     }else rememberBoard('bridges')
     restart()
   }catch(e){if(seq===token){console.error(e);warn(T('Nie udało się otworzyć grafu. Spróbuj ponownie.','Could not open this graph. Please try again.'));schedule()}}
 }
 const edit=boardEditor(openCustom,()=>{++token;cancel();$('bnotice').hidden=true},schedule);
 $('bedit').onclick=()=>edit(g?.n||4,g?.blocked||[],g?.height||4);
 $('bfree').onclick=()=>openCustom(g?.n||4,[],g?.height||4);
 $('bexamples').onchange=e=>{
   const key=e.target.value;e.target.value='';
   if(key==='winA'||key==='winB')openCustom(4,key==='winA'?[1]:[4,5]);
   else if(key)openSize(key)
 };
 $('bsizes').onchange=e=>{
   if(!e.target.value)return;
   const [w,h]=e.target.value.split('x').map(Number);openCustom(w,[],h)
 };
 $('benddemo').onclick=()=>{if(g)openSize(g.n===g.height?'clean'+g.n:'rect'+BoardSizes.key(g.n,g.height))};
 for(const [id,n,h,blocked] of [['bclassic',7,6,[]],['bdemoA',4,4,[1]],['bdemoB',4,4,[4,5]],['bdemoTie',4,4,[]]]){
   $(id).onclick=()=>{openCustom(n,blocked,h);openBoard('play')}
 }
 async function fromSheet(moves){
   cpu='none';cancel();paused=true;guide=0;
   if(!g||imported||g.custom||g.n!==4)await openSize(4);
   if(!g||imported||g.custom||g.n!==4)return;
   cancel();lastCPU=null;paused=true;current=0;group=-1;route=[0];log=moves.slice();
   for(let c of log){current=actions().find(e=>e[2]===c)[1];route.push(current)}
   cursor=log.length;playerUI();display();
   rememberBoard('bridges');openBoard('explore')
 }
 function fromLesson(raw,i,which,epsValue){
    ++token;cancel();cpu='none';hints=false;guide=0;mode=which==='graph'?'adj':which;
    setup(raw,true);if(mode==='ball'){eps=epsValue;project()}inspect(i)
 }
 function byHash(){
    const match=location.hash.match(/^#board-([4-8])x([4-6])$/);
    if(match)openCustom(+match[1],[],+match[2]);
    else if(location.hash==='#classic')openCustom(7,[],6);
    else if(location.hash==='#free')openCustom(4,[]);
    else openSize(4)
 }
 function refresh(){
   if(!g)return;
   languageB();display();schedule()
 }
 return {fromLesson,fromSheet,byHash,refresh}
})();

// The two-ply view reads the verified DAG. It never searches the game tree.
const Sheet=(()=>{
 const examples=[{"n":4,"root":409,"moves":[1,0,1,0,3],"player":1,"stats":{"states":129,"edges":146,"leaves":19,"paths":45,"minPlies":4,"maxPlies":10,"plans":51},"policy":{"1120":[0,"forced"],"6196":[3,"forced"],"22075":[2,"win"],"22076":[3,"forced"],"51391":[2,"win"],"6197":[2,"win"],"6198":[1,"fast"],"21886":[2,"win"],"21910":[3,"fast"],"51069":[2,"win"],"1121":[3,"forced"],"6200":[0,"forced"],"6203":[2,"fast"],"22086":[0,"win"],"22100":[2,"fast"],"51408":[0,"win"],"51428":[3,"forced"],"78712":[0,"win"],"22101":[2,"fast"],"51406":[0,"win"],"51431":[3,"forced"],"78710":[0,"win"],"51432":[2,"forced"],"78708":[0,"win"],"6204":[3,"forced"],"22098":[0,"forced"],"22106":[2,"forced"],"51417":[0,"win"],"51433":[2,"forced"],"1122":[1,"fast"],"6155":[0,"forced"],"21885":[3,"forced"],"50990":[2,"forced"],"78378":[3,"win"],"50991":[3,"forced"],"78382":[2,"win"],"6160":[3,"forced"],"21908":[0,"forced"],"21931":[2,"forced"],"51110":[0,"forced"],"51111":[3,"forced"],"78517":[0,"win"],"21932":[3,"forced"],"51067":[0,"forced"],"51115":[2,"forced"],"6161":[2,"fast"],"21906":[0,"win"],"21922":[2,"fast"],"51047":[0,"win"],"51087":[3,"forced"],"78507":[0,"win"],"21933":[2,"fast"],"51053":[0,"win"],"51116":[3,"forced"],"78473":[0,"win"],"51117":[2,"forced"],"78471":[0,"win"],"1123":[1,"fast"],"6156":[0,"forced"],"6212":[2,"fast"],"21912":[0,"forced"],"51021":[3,"forced"],"78429":[2,"win"],"51068":[2,"win"],"22048":[3,"forced"],"51074":[0,"forced"],"51355":[2,"forced"],"78674":[0,"win"],"22140":[2,"forced"],"51072":[0,"win"],"51481":[2,"forced"],"78489":[0,"win"]},"steps":{"35737":[],"22075":[[2,35737]],"66864":[],"51391":[[2,66864]],"35739":[[2,51391]],"22076":[[3,35739]],"12460":[[2,22075],[3,22076]],"6196":[[3,12460]],"12461":[],"6197":[[2,12461]],"35475":[],"21886":[[2,35475]],"66578":[],"51069":[[2,66578]],"35513":[[2,51069]],"21910":[[3,35513]],"12381":[[2,21886],[3,21910]],"6198":[[1,12381]],"2823":[[1,6196],[2,6197],[3,6198]],"1120":[[0,2823]],"6200":[[0,12460]],"22086":[[0,35737]],"66883":[],"51408":[[0,66883]],"84925":[],"78712":[[0,84925]],"66904":[[0,78712]],"51428":[[3,66904]],"35766":[[0,51408],[3,51428]],"22100":[[2,35766]],"66880":[],"51406":[[0,66880]],"84924":[],"78710":[[0,84924]],"66909":[[0,78710]],"51431":[[3,66909]],"84923":[],"78708":[[0,84923]],"66910":[[0,78708]],"51432":[[2,66910]],"35768":[[0,51406],[2,51431],[3,51432]],"22101":[[2,35768]],"12471":[[0,22086],[2,22100],[3,22101]],"6203":[[2,12471]],"22098":[[0,35739]],"51417":[[0,66864]],"51433":[[2,66904]],"35769":[[0,51417],[2,51433]],"22106":[[2,35769]],"12475":[[0,22098],[2,22106]],"6204":[[3,12475]],"2825":[[0,6200],[2,6203],[3,6204]],"1121":[[3,2825]],"84821":[],"78378":[[3,84821]],"66492":[[3,78378]],"50990":[[2,66492]],"78382":[[2,84821]],"66495":[[2,78382]],"50991":[[3,66495]],"35474":[[2,50990],[3,50991]],"21885":[[3,35474]],"12371":[[2,21885],[3,21886]],"6155":[[0,12371]],"21908":[[0,35474]],"51110":[[0,66492]],"78517":[[0,84821]],"66609":[[0,78517]],"51111":[[3,66609]],"35538":[[0,51110],[3,51111]],"21931":[[2,35538]],"51067":[[0,66495]],"51115":[[2,66609]],"35541":[[0,51067],[2,51115]],"21932":[[3,35541]],"12390":[[0,21908],[2,21931],[3,21932]],"6160":[[3,12390]],"21906":[[0,35475]],"66553":[],"51047":[[0,66553]],"84870":[],"78507":[[0,84870]],"66591":[[0,78507]],"51087":[[3,66591]],"35525":[[0,51047],[3,51087]],"21922":[[2,35525]],"66562":[],"51053":[[0,66562]],"84862":[],"78473":[[0,84862]],"66612":[[0,78473]],"51116":[[3,66612]],"84861":[],"78471":[[0,84861]],"66613":[[0,78471]],"51117":[[2,66613]],"35542":[[0,51053],[2,51116],[3,51117]],"21933":[[2,35542]],"12391":[[0,21906],[2,21922],[3,21933]],"6161":[[2,12391]],"2809":[[0,6155],[2,6160],[3,6161]],"1122":[[1,2809]],"6156":[[0,12381]],"84843":[],"78429":[[2,84843]],"66530":[[2,78429]],"51021":[[3,66530]],"66577":[],"51068":[[2,66577]],"35512":[[2,51021],[3,51068]],"21912":[[0,35512]],"51074":[[0,66530]],"78674":[[0,84843]],"66812":[[0,78674]],"51355":[[2,66812]],"35699":[[0,51074],[2,51355]],"22048":[[3,35699]],"51072":[[0,66577]],"84866":[],"78489":[[0,84866]],"66952":[[0,78489]],"51481":[[2,66952]],"35822":[[0,51072],[2,51481]],"22140":[[2,35822]],"12492":[[0,21912],[2,22048],[3,22140]],"6212":[[2,12492]],"2829":[[0,6156],[2,6161],[3,6212]],"1123":[[1,2829]],"409":[[0,1120],[1,1121],[2,1122],[3,1123]]},"plan":{"35737":1,"22075":2,"66864":1,"51391":2,"35739":3,"22076":4,"12460":5,"6196":6,"12461":1,"6197":2,"35475":1,"21886":2,"66578":1,"51069":2,"35513":3,"21910":4,"12381":5,"6198":7,"2823":8,"1120":9,"6200":10,"22086":11,"66883":1,"51408":11,"84925":1,"78712":11,"66904":12,"51428":13,"35766":14,"22100":15,"66880":1,"51406":11,"84924":1,"78710":11,"66909":12,"51431":13,"84923":1,"78708":11,"66910":12,"51432":16,"35768":17,"22101":18,"12471":19,"6203":20,"22098":21,"51417":11,"51433":16,"35769":22,"22106":23,"12475":24,"6204":25,"2825":26,"1121":27,"84821":1,"78378":28,"66492":29,"50990":30,"78382":2,"66495":3,"50991":4,"35474":31,"21885":32,"12371":33,"6155":34,"21908":35,"51110":36,"78517":11,"66609":12,"51111":13,"35538":37,"21931":38,"51067":21,"51115":16,"35541":39,"21932":40,"12390":41,"6160":42,"21906":11,"66553":1,"51047":11,"84870":1,"78507":11,"66591":12,"51087":13,"35525":14,"21922":15,"66562":1,"51053":11,"84862":1,"78473":11,"66612":12,"51116":13,"84861":1,"78471":11,"66613":12,"51117":16,"35542":17,"21933":18,"12391":19,"6161":20,"2809":43,"1122":44,"6156":10,"84843":1,"78429":2,"66530":3,"51021":4,"66577":1,"51068":2,"35512":45,"21912":46,"51074":21,"78674":11,"66812":12,"51355":16,"35699":39,"22048":40,"51072":11,"84866":1,"78489":11,"66952":12,"51481":16,"35822":22,"22140":23,"12492":47,"6212":48,"2829":49,"1123":50,"409":51},"rem":{"35737":0,"22075":1,"66864":0,"51391":1,"35739":2,"22076":3,"12460":4,"6196":5,"12461":0,"6197":1,"35475":0,"21886":1,"66578":0,"51069":1,"35513":2,"21910":3,"12381":4,"6198":5,"2823":6,"1120":7,"6200":5,"22086":1,"66883":0,"51408":1,"84925":0,"78712":1,"66904":2,"51428":3,"35766":4,"22100":5,"66880":0,"51406":1,"84924":0,"78710":1,"66909":2,"51431":3,"84923":0,"78708":1,"66910":2,"51432":3,"35768":4,"22101":5,"12471":6,"6203":7,"22098":3,"51417":1,"51433":3,"35769":4,"22106":5,"12475":6,"6204":7,"2825":8,"1121":9,"84821":0,"78378":1,"66492":2,"50990":3,"78382":1,"66495":2,"50991":3,"35474":4,"21885":5,"12371":6,"6155":7,"21908":5,"51110":3,"78517":1,"66609":2,"51111":3,"35538":4,"21931":5,"51067":3,"51115":3,"35541":4,"21932":5,"12390":6,"6160":7,"21906":1,"66553":0,"51047":1,"84870":0,"78507":1,"66591":2,"51087":3,"35525":4,"21922":5,"66562":0,"51053":1,"84862":0,"78473":1,"66612":2,"51116":3,"84861":0,"78471":1,"66613":2,"51117":3,"35542":4,"21933":5,"12391":6,"6161":7,"2809":8,"1122":9,"6156":5,"84843":0,"78429":1,"66530":2,"51021":3,"66577":0,"51068":1,"35512":4,"21912":5,"51074":3,"78674":1,"66812":2,"51355":3,"35699":4,"22048":5,"51072":1,"84866":0,"78489":1,"66952":2,"51481":3,"35822":4,"22140":5,"12492":6,"6212":7,"2829":8,"1123":9,"409":10},"choices":{"1120":[[0,1,7],[1,2,2],[2,2,2],[3,2,2]],"6196":[[2,3,null],[3,1,5]],"22075":[[2,1,1],[3,1,3]],"22076":[[2,3,null],[3,1,3]],"51391":[[2,1,1]],"6197":[[1,1,7],[2,1,1],[3,1,7]],"6198":[[1,1,5],[2,1,7],[3,1,5]],"21886":[[2,1,1],[3,1,5]],"21910":[[2,1,5],[3,1,3]],"51069":[[2,1,1]],"1121":[[0,3,null],[2,3,null],[3,1,9]],"6200":[[0,1,5],[2,2,2],[3,2,2]],"6203":[[0,3,null],[2,1,7],[3,1,7]],"22086":[[0,1,1],[2,2,2],[3,2,2]],"22100":[[0,3,null],[2,1,5],[3,1,5]],"51408":[[0,1,1],[3,2,2]],"51428":[[0,3,null],[3,1,3]],"78712":[[0,1,1]],"22101":[[0,3,null],[2,1,5],[3,1,5]],"51406":[[0,1,1],[2,2,2],[3,2,2]],"51431":[[0,3,null],[3,1,3]],"78710":[[0,1,1]],"51432":[[0,3,null],[2,1,3]],"78708":[[0,1,1]],"6204":[[0,3,null],[2,3,null],[3,1,7]],"22098":[[0,1,3],[2,2,2]],"22106":[[0,3,null],[2,1,5]],"51417":[[0,1,1],[2,2,2]],"51433":[[0,3,null],[2,1,3]],"1122":[[0,3,null],[1,1,9],[2,1,9],[3,1,9]],"6155":[[0,1,7],[2,2,2],[3,2,2]],"21885":[[2,3,null],[3,1,5]],"50990":[[2,1,3],[3,2,2]],"78378":[[3,1,1]],"50991":[[2,3,null],[3,1,3]],"78382":[[2,1,1]],"6160":[[0,3,null],[2,3,null],[3,1,7]],"21908":[[0,1,5],[2,2,2],[3,2,2]],"21931":[[0,2,2],[2,1,5],[3,2,2]],"51110":[[0,1,3],[3,2,2]],"51111":[[0,3,null],[3,1,3]],"78517":[[0,1,1]],"21932":[[0,3,null],[2,3,null],[3,1,5]],"51067":[[0,1,3],[2,2,2]],"51115":[[0,2,2],[2,1,3]],"6161":[[0,3,null],[2,1,7],[3,1,7]],"21906":[[0,1,1],[2,2,2],[3,2,2]],"21922":[[0,3,null],[2,1,5],[3,1,5]],"51047":[[0,1,1],[3,2,2]],"51087":[[0,3,null],[3,1,3]],"78507":[[0,1,1]],"21933":[[0,3,null],[2,1,5],[3,1,5]],"51053":[[0,1,1],[2,2,2],[3,2,2]],"51116":[[0,3,null],[3,1,3]],"78473":[[0,1,1]],"51117":[[0,3,null],[2,1,3]],"78471":[[0,1,1]],"1123":[[0,3,null],[1,1,9],[2,1,9],[3,1,9]],"6156":[[0,1,5],[2,2,2],[3,2,2]],"6212":[[0,3,null],[2,1,7],[3,1,7]],"21912":[[0,1,5],[2,2,2],[3,2,2]],"51021":[[2,3,null],[3,1,3]],"78429":[[2,1,1]],"51068":[[2,1,1]],"22048":[[0,3,null],[2,3,null],[3,1,5]],"51074":[[0,1,3],[2,2,2]],"51355":[[0,3,null],[2,1,3]],"78674":[[0,1,1]],"22140":[[0,3,null],[2,1,5]],"51072":[[0,1,1],[2,2,2]],"51481":[[0,3,null],[2,1,3]],"78489":[[0,1,1]]},"paths":{"409":[],"1120":[0],"1121":[1],"1122":[2],"1123":[3],"2823":[0,0],"2825":[1,3],"2809":[2,1],"2829":[3,1],"6196":[0,0,1],"6197":[0,0,2],"6198":[0,0,3],"6200":[1,3,0],"6203":[1,3,2],"6204":[1,3,3],"6155":[2,1,0],"6160":[2,1,2],"6161":[2,1,3],"6156":[3,1,0],"6212":[3,1,3],"12460":[0,0,1,3],"12461":[0,0,2,2],"12381":[0,0,3,1],"12471":[1,3,2,2],"12475":[1,3,3,3],"12371":[2,1,0,0],"12390":[2,1,2,3],"12391":[2,1,3,2],"12492":[3,1,3,2],"22075":[0,0,1,3,2],"22076":[0,0,1,3,3],"21886":[0,0,3,1,2],"21910":[0,0,3,1,3],"22086":[1,3,2,2,0],"22100":[1,3,2,2,2],"22101":[1,3,2,2,3],"22098":[1,3,3,3,0],"22106":[1,3,3,3,2],"21885":[2,1,0,0,2],"21908":[2,1,2,3,0],"21931":[2,1,2,3,2],"21932":[2,1,2,3,3],"21906":[2,1,3,2,0],"21922":[2,1,3,2,2],"21933":[2,1,3,2,3],"21912":[3,1,3,2,0],"22048":[3,1,3,2,2],"22140":[3,1,3,2,3],"35737":[0,0,1,3,2,2],"35739":[0,0,1,3,3,3],"35475":[0,0,3,1,2,2],"35513":[0,0,3,1,3,3],"35766":[1,3,2,2,2,2],"35768":[1,3,2,2,3,2],"35769":[1,3,3,3,2,2],"35474":[2,1,0,0,2,3],"35538":[2,1,2,3,2,2],"35541":[2,1,2,3,3,3],"35525":[2,1,3,2,2,2],"35542":[2,1,3,2,3,2],"35512":[3,1,3,2,0,0],"35699":[3,1,3,2,2,3],"35822":[3,1,3,2,3,2],"51391":[0,0,1,3,3,3,2],"51069":[0,0,3,1,3,3,2],"51408":[1,3,2,2,2,2,0],"51428":[1,3,2,2,2,2,3],"51406":[1,3,2,2,3,2,0],"51431":[1,3,2,2,3,2,2],"51432":[1,3,2,2,3,2,3],"51417":[1,3,3,3,2,2,0],"51433":[1,3,3,3,2,2,2],"50990":[2,1,0,0,2,3,2],"50991":[2,1,0,0,2,3,3],"51110":[2,1,2,3,2,2,0],"51111":[2,1,2,3,2,2,3],"51067":[2,1,2,3,3,3,0],"51115":[2,1,2,3,3,3,2],"51047":[2,1,3,2,2,2,0],"51087":[2,1,3,2,2,2,3],"51053":[2,1,3,2,3,2,0],"51116":[2,1,3,2,3,2,2],"51117":[2,1,3,2,3,2,3],"51021":[3,1,3,2,0,0,2],"51068":[3,1,3,2,0,0,3],"51074":[3,1,3,2,2,3,0],"51355":[3,1,3,2,2,3,2],"51072":[3,1,3,2,3,2,0],"51481":[3,1,3,2,3,2,2],"66864":[0,0,1,3,3,3,2,2],"66578":[0,0,3,1,3,3,2,2],"66883":[1,3,2,2,2,2,0,0],"66904":[1,3,2,2,2,2,3,3],"66880":[1,3,2,2,3,2,0,0],"66909":[1,3,2,2,3,2,2,3],"66910":[1,3,2,2,3,2,3,2],"66492":[2,1,0,0,2,3,2,2],"66495":[2,1,0,0,2,3,3,3],"66609":[2,1,2,3,2,2,3,3],"66553":[2,1,3,2,2,2,0,0],"66591":[2,1,3,2,2,2,3,3],"66562":[2,1,3,2,3,2,0,0],"66612":[2,1,3,2,3,2,2,3],"66613":[2,1,3,2,3,2,3,2],"66530":[3,1,3,2,0,0,2,3],"66577":[3,1,3,2,0,0,3,2],"66812":[3,1,3,2,2,3,2,2],"66952":[3,1,3,2,3,2,2,2],"78712":[1,3,2,2,2,2,3,3,0],"78710":[1,3,2,2,3,2,2,3,0],"78708":[1,3,2,2,3,2,3,2,0],"78378":[2,1,0,0,2,3,2,2,3],"78382":[2,1,0,0,2,3,3,3,2],"78517":[2,1,2,3,2,2,3,3,0],"78507":[2,1,3,2,2,2,3,3,0],"78473":[2,1,3,2,3,2,2,3,0],"78471":[2,1,3,2,3,2,3,2,0],"78429":[3,1,3,2,0,0,2,3,2],"78674":[3,1,3,2,2,3,2,2,0],"78489":[3,1,3,2,3,2,2,2,0],"84925":[1,3,2,2,2,2,3,3,0,0],"84924":[1,3,2,2,3,2,2,3,0,0],"84923":[1,3,2,2,3,2,3,2,0,0],"84821":[2,1,0,0,2,3,2,2,3,3],"84870":[2,1,3,2,2,2,3,3,0,0],"84862":[2,1,3,2,3,2,2,3,0,0],"84861":[2,1,3,2,3,2,3,2,0,0],"84843":[3,1,3,2,0,0,2,3,2,2],"84866":[3,1,3,2,3,2,2,2,0,0]},"members":{"51":[409],"9":[1120],"27":[1121],"44":[1122],"50":[1123],"8":[2823],"26":[2825],"43":[2809],"49":[2829],"6":[6196],"2":[6197,22075,21886,51391,51069,51068,78382,78429],"7":[6198],"10":[6200,6156],"20":[6203,6161],"25":[6204],"34":[6155],"42":[6160],"48":[6212],"5":[12460,12381],"1":[12461,35737,35475,66864,66578,66883,66880,66553,66562,66577,84925,84924,84923,84821,84870,84862,84861,84843,84866],"19":[12471,12391],"24":[12475],"33":[12371],"41":[12390],"47":[12492],"4":[22076,21910,50991,51021],"11":[22086,21906,51408,51406,51417,51047,51053,51072,78712,78710,78708,78517,78507,78473,78471,78674,78489],"15":[22100,21922],"18":[22101,21933],"21":[22098,51067,51074],"23":[22106,22140],"32":[21885],"35":[21908],"38":[21931],"40":[21932,22048],"46":[21912],"3":[35739,35513,66495,66530],"14":[35766,35525],"17":[35768,35542],"22":[35769,35822],"31":[35474],"37":[35538],"39":[35541,35699],"45":[35512],"13":[51428,51431,51111,51087,51116],"16":[51432,51433,51115,51117,51355,51481],"30":[50990],"36":[51110],"12":[66904,66909,66910,66609,66591,66612,66613,66812,66952],"29":[66492],"28":[78378]},"sample":6203},{"n":4,"root":5758,"moves":[0,3,2,2,0,2,3,3],"player":2,"stats":{"states":40,"edges":43,"leaves":9,"paths":13,"minPlies":4,"maxPlies":6,"plans":16},"policy":{"11597":[0,"forced"],"33481":[1,"win"],"33482":[3,"forced"],"63830":[1,"win"],"33483":[2,"forced"],"63827":[1,"win"],"11598":[1,"forced"],"33412":[0,"win"],"33413":[0,"win"],"33414":[0,"win"],"33415":[0,"win"],"11599":[0,"fast"],"33200":[3,"forced"],"63661":[1,"win"],"33209":[1,"win"],"33219":[0,"forced"],"63549":[1,"win"],"11600":[0,"fast"],"33201":[2,"forced"],"63658":[1,"win"],"33210":[1,"win"]},"steps":{"48441":[],"33481":[[1,48441]],"76313":[],"63830":[[1,76313]],"48484":[[1,63830]],"33482":[[3,48484]],"76309":[],"63827":[[1,76309]],"48485":[[1,63827]],"33483":[[2,48485]],"20572":[[1,33481],[2,33482],[3,33483]],"11597":[[0,20572]],"33412":[[0,48441]],"48178":[],"33413":[[0,48178]],"48188":[],"33414":[[0,48188]],"48194":[],"33415":[[0,48194]],"20504":[[0,33412],[1,33413],[2,33414],[3,33415]],"11598":[[1,20504]],"76218":[],"63661":[[1,76218]],"48256":[[1,63661]],"33200":[[3,48256]],"33209":[[1,48188]],"76129":[],"63549":[[1,76129]],"48270":[[1,63549]],"33219":[[0,48270]],"20357":[[0,33200],[1,33209],[3,33219]],"11599":[[0,20357]],"76216":[],"63658":[[1,76216]],"48257":[[1,63658]],"33201":[[2,48257]],"33210":[[1,48194]],"20363":[[0,33201],[1,33210],[2,33219]],"11600":[[0,20363]],"5758":[[0,11597],[1,11598],[2,11599],[3,11600]]},"plan":{"48441":52,"33481":53,"76313":52,"63830":53,"48484":54,"33482":55,"76309":52,"63827":53,"48485":54,"33483":56,"20572":57,"11597":58,"33412":59,"48178":52,"33413":59,"48188":52,"33414":59,"48194":52,"33415":59,"20504":60,"11598":61,"76218":52,"63661":53,"48256":54,"33200":55,"33209":53,"76129":52,"63549":53,"48270":54,"33219":62,"20357":63,"11599":64,"76216":52,"63658":53,"48257":54,"33201":56,"33210":53,"20363":65,"11600":66,"5758":67},"rem":{"48441":0,"33481":1,"76313":0,"63830":1,"48484":2,"33482":3,"76309":0,"63827":1,"48485":2,"33483":3,"20572":4,"11597":5,"33412":1,"48178":0,"33413":1,"48188":0,"33414":1,"48194":0,"33415":1,"20504":2,"11598":3,"76218":0,"63661":1,"48256":2,"33200":3,"33209":1,"76129":0,"63549":1,"48270":2,"33219":3,"20357":4,"11599":5,"76216":0,"63658":1,"48257":2,"33201":3,"33210":1,"20363":4,"11600":5,"5758":6},"choices":{"11597":[[0,2,5],[1,1,2],[2,1,2],[3,1,2]],"33481":[[1,2,1],[2,3,null],[3,3,null]],"33482":[[1,3,null],[3,2,3]],"63830":[[1,2,1]],"33483":[[1,3,null],[2,2,3]],"63827":[[1,2,1]],"11598":[[0,3,null],[1,2,3],[2,3,null],[3,3,null]],"33412":[[0,2,1],[1,1,2],[2,1,2],[3,1,2]],"33413":[[0,2,1],[2,2,3],[3,2,3]],"33414":[[0,2,1],[1,2,3],[3,2,3]],"33415":[[0,2,1],[1,2,3],[2,2,3]],"11599":[[0,2,5],[1,3,null],[3,2,5]],"33200":[[1,3,null],[3,2,3]],"63661":[[1,2,1]],"33209":[[0,3,null],[1,2,1],[3,3,null]],"33219":[[0,2,3],[1,3,null]],"63549":[[1,2,1]],"11600":[[0,2,5],[1,3,null],[2,2,5]],"33201":[[1,3,null],[2,2,3]],"63658":[[1,2,1]],"33210":[[0,3,null],[1,2,1],[2,3,null]]},"paths":{"5758":[],"11597":[0],"11598":[1],"11599":[2],"11600":[3],"20572":[0,0],"20504":[1,1],"20357":[2,0],"20363":[3,0],"33481":[0,0,1],"33482":[0,0,2],"33483":[0,0,3],"33412":[1,1,0],"33413":[1,1,1],"33414":[1,1,2],"33415":[1,1,3],"33200":[2,0,0],"33209":[2,0,1],"33219":[2,0,3],"33201":[3,0,0],"33210":[3,0,1],"48441":[0,0,1,1],"48484":[0,0,2,3],"48485":[0,0,3,2],"48178":[1,1,1,0],"48188":[1,1,2,0],"48194":[1,1,3,0],"48256":[2,0,0,3],"48270":[2,0,3,0],"48257":[3,0,0,2],"63830":[0,0,2,3,1],"63827":[0,0,3,2,1],"63661":[2,0,0,3,1],"63549":[2,0,3,0,1],"63658":[3,0,0,2,1],"76313":[0,0,2,3,1,1],"76309":[0,0,3,2,1,1],"76218":[2,0,0,3,1,1],"76129":[2,0,3,0,1,1],"76216":[3,0,0,2,1,1]},"members":{"67":[5758],"58":[11597],"61":[11598],"64":[11599],"66":[11600],"57":[20572],"60":[20504],"63":[20357],"65":[20363],"53":[33481,33209,33210,63830,63827,63661,63549,63658],"55":[33482,33200],"56":[33483,33201],"59":[33412,33413,33414,33415],"62":[33219],"52":[48441,48178,48188,48194,76313,76309,76218,76129,76216],"54":[48484,48485,48256,48270,48257]},"sample":33482}];
 let ex=examples[0], path=[], ids=[ex.root];
 function reset(e=ex){ex=e;path=[];ids=[ex.root];render()}
 function play(c){
  let edge=ex.steps[ids.at(-1)].find(([col])=>col===c);
  if(edge){path.push(c);ids.push(edge[1]);render()}
 }
 function jump(v){
  path=ex.paths[v].slice();ids=[ex.root];
  for(let c of path)ids.push(ex.steps[ids.at(-1)].find(([k])=>k===c)[1]);
  render()
 }
 function diagram(u,p,op){
  const actions=ex.steps[u],our=!!ex.policy[u],player=our?p:op,other=our?op:p;
  const color=t=>t==='A'?'#047364':'#7641a9';
  const name=v=>'P'+ex.plan[v];
  const pos=(i,n)=>200+(i-(n-1)/2)*Math.min(96,330/n);
  const title=(x,y,s,col,size=15)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="middle" fill="'+col+'" font-weight="600">'+s+'</text>';
  const badge=(x,y,v)=>'<rect x="'+(x-32)+'" y="'+(y-14)+'" width="64" height="28" rx="9" stroke="#b4caca" fill="white"/>'+title(x,y+5,name(v),'#153941');
  if(!actions.length){
   html('sheetMap','<div class="sEnd">'+name(u)+' · '+T('Wygrywa ','Winner · ')+p+'</div>');return
  }
  let next=actions.flatMap(([c,v])=>ex.steps[v].map(([d,w])=>[c,v,d,w]));
  const y=next.length?206:118;
  let svg='<svg role="img" aria-label="'+T('Plan i dwie kolejne tury','Plan and next two turns')+'" viewBox="0 0 400 '+y+'">';
  function arc(x,y,X,v,t,c){
   const col=color(t),h=y+37;
   return '<path d="M'+x+' '+(y+14)+' C'+x+' '+(y+28)+' '+X+' '+(y+18)+' '+X+' '+(y+42)+' V'+(y+70)+'" fill="none" stroke="'+col+'" stroke-width="1.8"/><path d="M'+(X-4)+' '+(y+64)+' l4 6 4 -6" fill="'+col+'"/><rect x="'+(X-22)+'" y="'+(h-10)+'" width="44" height="22" rx="5" fill="#f1f6f5"/>'+title(X,h+6,t+' · '+(c+1),col,16)+badge(X,y+84,v)
  }
  actions.forEach(([c,v],i)=>{
    const x=pos(i,actions.length);
    svg+='<g data-option="'+c+'"><title>'+T('Wykonaj ruch w kolumnie ','Play column ')+(c+1)+'</title>'+arc(200,17,x,v,player,c)+'</g>';
  });
  next.forEach(([c,v,d,w],i)=>{svg+=arc(pos(actions.findIndex(([k])=>k===c),actions.length),101,pos(i,next.length),w,other,d)});
  svg+=badge(200,17,u);
  html('sheetMap',svg+'</svg><div class="mapLegend">'+T('P oznacza plan. Na strzałce widzisz gracza i numer kolumny.','P identifies a plan. Each arrow shows a player and a column number.')+'</div>');
  $('sheetMap').onclick=e=>{let b=e.target.closest('[data-option]');if(b)play(+b.dataset.option)}
 }
 function render(){
  const u=ids.at(-1), s=Lines.replay(4,ex.moves.concat(path)),p=ex.player===1?'A':'B',op=p==='A'?'B':'A';
  const actions=ex.steps[u], rule=ex.policy[u], pick=rule?.[0], reason=rule?.[1], st=ex.stats;
  const cells=[0,1,2,3].map(c=>{let i=c+12;while(i>=0&&s.cells[i]!==0)i-=4;return i});
  const tabs=$('sheetTabs');tabs.replaceChildren();
  for(let q of examples){
    const t=kb(T('Strategia ','Strategy ')+(q.player===1?'A':'B'),()=>reset(q));
    t.setAttribute('aria-pressed',q===ex);tabs.append(t)
  }
  let box=$('sheetBoard');box.replaceChildren();
  for(let c=0;c<4;c++){
   let b=kb('',()=>play(c)); b.disabled=!actions.some(([j])=>j===c);
   b.setAttribute('aria-label',T('Diagram · kolumna ','Diagram · column ')+(c+1));
   b.innerHTML='<b>'+(c+1)+'</b>';
   for(let i=c;i<16;i+=4){
    const v=s.cells[i],hot=i===cells[c]&&(!rule||pick===c)&&!s.winner;
    b.innerHTML+='<span class="piece p'+v+(s.line.includes(i)?' won':'')+(hot?(pick===c?' shPick':' shLand'):'')+'">'+(v?'<i></i>':'')+'</span>';
   }
   box.append(b)
  }
  html('sheetLegend','<b style="color:#047364">● A</b> &nbsp; <b style="color:#7641a9">◆ B</b> &nbsp; '+T('Szare pole jest niedozwolone.','The striped cell is forbidden.')+'<br>'+T('Stan ','State ')+(u+1)+' · P'+ex.plan[u]+' · '+T('pozostało najwyżej ','at most ')+count(ex.rem[u],'ruch|ruchy|ruchów','move')+T('',' left'));
  text('sheetTurn',s.winner?T('Koniec partii','Game over'):rule?T('Odpowiedź ','Reply by ')+p+T(' · kolumna ',' · column ')+(pick+1):T('Grasz jako ','You play ')+op+T(' · wybierz kolumnę',' · choose a column'));
  diagram(u,p,op);
  let msg='';
  if(s.winner)msg=T('Cofnij ruchy i sprawdź inną obronę.','Undo moves to try a different defence.');
  else if(!rule)msg=T('Wybierz strzałkę na planszy. Sprawdź, jak '+p+' odpowie na różne ruchy.','Choose an arrow on the board to see how '+p+' responds to different moves.');
  else{
   msg=reason==='win'?T('Ten ruch kończy partię.','This move ends the game.'):reason==='forced'?T('Tylko ten ruch gwarantuje wygraną.','Only this move guarantees a win.'):T('To jedna z wygrywających kolumn. Wybraliśmy najszybszą gwarantowaną wygraną.','Several moves win. We selected the fastest guaranteed win.');
   msg+='<br><span class="small">'+T('Kolumna i wynik przy optymalnej grze','Column and perfect-play result')+' · '+ex.choices[u].map(([c,v,r])=>'<b>'+(c+1)+' → '+(['','A','B','='][v])+'</b>').join(' &nbsp; ')+ (ex.choices[u].some(x=>x[1]===3)?T(' &nbsp; (= remis)',' &nbsp; (= draw)'):'')+'</span>'
  }
  html('sheetRead',msg);
  $('sheetUndo').disabled=$('sheetReset').disabled=!path.length;
  $('sheetApply').hidden=!rule;
  if(rule){text('sheetApply',T('Zagraj w kolumnie ','Play column ')+(pick+1));$('sheetApply').onclick=()=>play(pick)}
  text('sheetPath',T('Start ','Start ')+ex.moves.map(c=>c+1).join(' → ')+(path.length?T(' · dalej ',' · then ')+path.map(c=>c+1).join(' → '):''));
  html('sheetProof','<b>'+fmt(st.states)+T(' pozycji → ',' positions → ')+fmt(st.plans)+T(' planów',' plans')+'</b><br>'+T('Sprawdziliśmy wszystkie odpowiedzi rywala. Od wybranego startu '+p+' wygrywa we wszystkich '+st.paths+' przebiegach. Liczba ruchów wynosi od '+st.minPlies+' do '+st.maxPlies+'.','We checked every opponent reply. From this start '+p+' wins all '+st.paths+' continuations in '+st.minPlies+' to '+st.maxPlies+' moves.'));
  const twins=ex.members[ex.plan[u]],shared=twins.length>1&&!s.winner;
  text('sheetTwin',shared?T('Inna plansza · ten sam plan ','Another board · same plan ')+'P'+ex.plan[u]:T('Pokaż przykład wspólnego planu','Show a shared plan'));
  $('sheetTwin').onclick=()=>jump(shared?twins[(twins.indexOf(u)+1)%twins.length]:ex.sample);
  text('sheetCompare',shared?T('Liczba pozycji z tym planem w ćwiczeniu · ','Positions with this plan in the exercise · ')+twins.length+T('. Zmień planszę i porównaj strzałki.','. Switch boards and compare the arrows.'):'');
  $('sheetGraph').onclick=()=>BridgeGame.fromSheet(ex.moves.concat(path))
 }
 $('sheetReset').onclick=()=>reset();
 $('sheetUndo').onclick=()=>{if(path.length){path.pop();ids.pop();render()}};
 return {render}
})();

// Deep links from Methods use zero-based node IDs and a small shared graph.
// Ordinary visits fetch only the archive for the requested board.
const lessonAnchors = new Set(['#blearn', '#sheet', '#bdata', '#bsources']);
const boardAnchor = () => /^#(?:bridges|classic|free|board-[4-8]x[4-6])$/.test(location.hash);
const params = new URLSearchParams(location.search);
const lesson = window.FourLesson;
const node = Number(params.get('lesson'));
const useLesson = !!lesson && params.has('lesson') && Number.isSafeInteger(node) &&
  node>=0 && node<lesson.states.length && !boardAnchor();
let lastBoard = boardAnchor() ? location.hash : (useLesson ? '' : '#bridges');

function replaceUrl(url){
  if(location.protocol!=='file:') history.replaceState(null,'',url);
}
function rememberBoard(anchor){
  lastBoard = '#'+anchor;
  const url = new URL(location.href);
  for(const key of ['lesson','view','radius','bins']) url.searchParams.delete(key);
  if(!lessonAnchors.has(location.hash)) url.hash = lastBoard;
  replaceUrl(url);
}
function openBoard(next){
  LabShell.setMode(next);
  window.scrollTo(0,0);
}
function translate(){
  document.title = T('Cztery w linii','Four in a line')+' · Visualization Lab';
  document.querySelectorAll('#bridges [data-t],footer [data-t]').forEach(el=>{
    el.textContent = el.dataset.t.split('|')[+en]
  });
  $('beditsizes').setAttribute('aria-label',T('Wymiary planszy','Board dimensions'));
  Sheet.render();
}
function changeMode(next){
  screenMode = next;
  $('bridges').dataset.screen = next;
  if(next!=='learn' && lessonAnchors.has(location.hash)){
    const url = new URL(location.href);
    url.hash = lastBoard;
    replaceUrl(url);
  }
  BridgeGame.refresh();
}
function goToSection(){
  const target = location.hash;
  if(!lessonAnchors.has(target))return;
  if(screenMode!=='learn') LabShell.setMode('learn');
  requestAnimationFrame(() => $(target.slice(1)).scrollIntoView({block:'start'}));
}
function start(){
  const initial = lessonAnchors.has(location.hash) ? 'learn' :
    useLesson && !params.has('mode') ? 'explore' : undefined;
  translate();
  LabShell.bind({
    initial,
    changeLang:()=>{translate();BridgeGame.refresh()},
    changeMode
  });
  if(useLesson){
    const view = params.get('view');
    const which = ['graph','pca','mapper','ball','adj'].includes(view) ? view : 'adj';
    const radius = params.has('radius') ? Number(params.get('radius')) : 2;
    BridgeGame.fromLesson(lesson,node,which,Number.isFinite(radius) ? radius : 2);
  }else BridgeGame.byHash();
  goToSection();
  window.addEventListener('hashchange',()=>{
    if(lessonAnchors.has(location.hash)){goToSection();return}
    if(boardAnchor()){
      if(lastBoard!==location.hash) BridgeGame.byHash();
      if(screenMode==='learn') LabShell.setMode('explore');
      window.scrollTo(0,0);
    }
  });
}
try {start()} catch(err) {
  console.error(err);
  $('bnotice').hidden=false;
  text('bnotice',T('Nie udało się otworzyć gry. Odśwież stronę.','Unable to open the game. Reload the page.'));
}
})();
