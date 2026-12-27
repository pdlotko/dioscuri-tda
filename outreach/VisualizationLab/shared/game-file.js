/*
 * Browser and build-time structural checks for a parsed vislab.game/1 file.
 * The caller limits the file size before parsing and renders labels as text.
 * Coordinates, legal moves and coverings are produced by the notebook.
 * These checks cannot certify the rules of an unfamiliar game.
 */
const GameFile=(()=>{
 'use strict';
 function check(ok,code){if(!ok)throw new Error(code)}
 const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const integer=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
 const list=(v,lo,hi=lo)=>Array.isArray(v)&&integer(v.length,lo,hi);
 const chars=(v,max)=>typeof v==='string'&&v.length<=2*max&&Array.from(v).length<=max;
 const bilingual=v=>record(v)&&['pl','en'].every(k=>chars(v[k],2048)&&v[k].trim().length>0);
 const index=(i,n)=>integer(i,0,n-1);
 const edgeCode=(a,b,n)=>Math.min(a,b)*n+Math.max(a,b);
 function coordinates(xy,n,dim=0){
  check(list(xy,n),'LAYOUT_SIZE');
  for(const p of xy){
   check(list(p,2),'COORDINATES');
   for(const v of p){
    // A centred binary vector has norm at most sqrt(dim).
    check(Number.isFinite(v)&&(dim?Math.abs(v)<=Math.sqrt(dim)+1e-6:v>=0&&v<=1),'COORDINATES');
   }
  }
 }
 function edges(pairs,n,directed){
  check(list(pairs,0,n*(n-1)/(directed?1:2)),'EDGE_COUNT');
  const seen=new Set();
  for(const p of pairs){
   check(list(p,2)&&index(p[0],n)&&index(p[1],n)&&p[0]!==p[1],'EDGE');
   const [a,b]=p, key=directed?a*n+b:edgeCode(a,b,n);
   check(!seen.has(key),'DUPLICATE_EDGE');
   seen.add(key);
  }
  return seen;
 }
 function graph(g,n,directed,pair){
  check(record(g),'GRAPH');
  const arcs=edges(g.edges,n,directed);
  coordinates(g.xy,n);
  check(list(g.moves,g.edges.length),'MOVE_COUNT');
  for(const m of g.moves)check(bilingual(m),'MOVE');
  // Ignore direction only for the PCA comparison of non-neighbours.
  const adjacent=directed?new Set(g.edges.map(([a,b])=>edgeCode(a,b,n))):arcs;
  if(pair===null)check(adjacent.size===n*(n-1)/2,'MISSING_PAIR');
  else check(list(pair,2)&&index(pair[0],n)&&index(pair[1],n)&&pair[0]!==pair[1]&&
             !adjacent.has(edgeCode(pair[0],pair[1],n)),'PAIR');
  return adjacent;
 }
 // Optional metadata for the Hanoi teaching activity. Check the supplied
 // edges and a local optimality certificate without a shortest-path search.
 function hanoi(pack,size,adjacent){
  const h=pack.hanoi;
  check(record(h)&&integer(h.n,2,4),'HANOI_DISKS');
  const {n,goal,rods,dist,next,spread}=h;
  check(!pack.directed&&size===3**n&&pack.dim===3*n&&
        pack.boards[0].length===n&&pack.boards[0][0].length===3,'HANOI_SHAPE');
  check(index(goal,size)&&list(rods,size)&&list(dist,size)&&list(next,size),'HANOI_DATA');
  coordinates(spread,size,pack.dim);
  const ids=new Set(),corners=[];
  for(let i=0;i<size;i++){
   const state=rods[i],bits=pack.bits[i],board=pack.boards[i];
   check(list(state,n)&&state.every(x=>index(x,3))&&!ids.has(state.join('')),'HANOI_STATE');
   ids.add(state.join(''));
   check(bits.length===n&&state.every((r,j)=>bits[j]===3*j+r),'HANOI_BITS');
   for(let r=0;r<3;r++){
    let row=n;
    for(let j=n-1;j>=0;j--)if(state[j]===r)
     check(board[--row][r]===String(j+1),'HANOI_BOARD');
    while(row)check(board[--row][r]==='','HANOI_BOARD');
   }
   if(state.every(r=>r===state[0]))corners[state[0]]=i;
   check(integer(dist[i],i===goal?0:1,i===goal?0:2**n-1),'HANOI_DISTANCE');
  }
  check(pack.start===corners[0]&&goal===corners[2],'HANOI_ENDPOINTS');
  // All states except the three corners have degree 3. Checking every
  // distinct edge and the exact edge count also proves completeness.
  check(adjacent.size===3*(size-1)/2,'HANOI_EDGES');
  for(const [u,v] of pack.graph.edges){
   const a=rods[u],b=rods[v],k=a.findIndex((r,j)=>r!==b[j]);
   check(k>=0&&a.every((r,j)=>j===k||r===b[j]&&(j>k||r!==a[k]&&r!==b[k])),'HANOI_MOVE');
   check(Math.abs(dist[u]-dist[v])<=1,'HANOI_DISTANCE');
  }
  // 1-Lipschitz distances are lower bounds. A legal descending step
  // from every non-goal provides a matching path to the unique zero.
  for(let i=0;i<size;i++){
   const j=next[i];
   check(i===goal?j===null:index(j,size)&&adjacent.has(edgeCode(i,j,size))&&
         dist[j]===dist[i]-1,'HANOI_NEXT');
  }
  check(pack.pca.variance.every(x=>Math.abs(x-.5/n)<1e-8),'HANOI_VARIANCE');
  // Verify the two tied PCA planes up to rotation/reflection. The three
  // corner vectors have the Gram matrix of scaled equilateral contrasts.
  for(const [xy,mix] of [[pack.pca.xy,false],[spread,true]]){
   const scale=mix?(2**n-1)/Math.sqrt((4**n-1)/3):1;
   const basis=corners.map(i=>xy[i]);
   for(let a=0;a<3;a++)for(let b=0;b<=a;b++){
    const dot=basis[a][0]*basis[b][0]+basis[a][1]*basis[b][1];
    check(Math.abs(dot-(a===b?2:-1)*scale**2/3)<1e-7,'HANOI_PLANE');
   }
   for(let i=0;i<size;i++)for(let axis=0;axis<2;axis++){
    const expected=mix?rods[i].reduce((x,r,j)=>x+2**j*basis[r][axis],0)/(2**n-1)
                       :basis[rods[i][n-1]][axis];
    check(Math.abs(expected-xy[i][axis])<1e-7,'HANOI_PLANE');
   }
  }
 }
 function centroidMember(pack,group,rep){
  // Multiplying squared distance by the group size and omitting the common
  // norm of the mean gives exact integer scores, including all tied minima.
  const freq=new Uint16Array(pack.dim);
  for(const i of group)for(const j of pack.bits[i])freq[j]++;
  function score(i){
   let total=0;
   for(const j of pack.bits[i])total+=group.length-2*freq[j];
   return total;
  }
  const claimed=score(rep);
  for(const i of group)check(claimed<=score(i),'CENTROID');
 }
 function net(v,pack,isBall){
  const n=pack.bits.length;
  // Each position lies in at most two consecutive rank windows. Each
  // ball centre is a different position. Neither control needs more nodes.
  check(record(v)&&list(v.members,1,isBall?n:2*n),'GROUP_COUNT');
  const k=v.members.length;
  check(list(v.rep,k),'REP_COUNT');
  coordinates(v.xy,k);
  const links=edges(v.edges,k,false);
  const owners=Array.from({length:n},()=>[]);
  for(let j=0;j<k;j++){
   const group=v.members[j];
   check(list(group,1,n),'GROUP_SIZE');
   const unique=new Set();
   for(const i of group){
    check(index(i,n)&&!unique.has(i),'MEMBER');
    check(pack.classes[i]===pack.classes[group[0]],'MIXED_CLASSES');
    unique.add(i);owners[i].push(j);
   }
   check(unique.has(v.rep[j]),'REP_MEMBER');
   centroidMember(pack,group,v.rep[j]);
  }
  // An edge exists exactly when some state belongs to both groups.
  const witnessed=new Set();
  for(const ids of owners){
   check(ids.length>0,'UNCOVERED_STATE');
   for(let j=0;j<ids.length;j++)for(let i=0;i<j;i++){
    const key=edgeCode(ids[i],ids[j],k);
    check(links.has(key),'MISSING_LINK');
    witnessed.add(key);
   }
  }
  check(witnessed.size===links.size,'EXTRA_LINK');
 }
 function views(values,pack,isBall){
  check(record(values),'VIEW');
  const keys=Object.keys(values);
  check(integer(keys.length,1,12),'SETTINGS_COUNT');
  for(const key of keys){
   const value=Number(key);
   check(integer(value,isBall?0:1,150)&&String(value)===key,'SETTING');
   net(values[key],pack,isBall);
  }
 }
 function validate(pack){
  check(record(pack)&&pack.format==='vislab.game/1','FORMAT');
  check(typeof pack.slug==='string'&&/^[a-z][a-z0-9-]{0,31}$/.test(pack.slug),'SLUG');
  for(const k of ['name','rules','encoding','scope'])check(bilingual(pack[k]),'DESCRIPTION');
  check(typeof pack.directed==='boolean','DIRECTION');
  check(integer(pack.dim,1,256),'DIMENSION');
  check(list(pack.bits,1,150),'STATE_COUNT');
  const n=pack.bits.length;
  check(index(pack.start,n),'START');
  for(const k of ['boards','labels','players','classes'])check(list(pack[k],n),'STATE_DATA');
  const first=pack.boards[0];
  check(list(first,1,12)&&list(first[0],1,12),'BOARD_SHAPE');
  const h=first.length,w=first[0].length;
  for(let i=0;i<n;i++){
   const row=pack.bits[i],board=pack.boards[i];
   check(list(row,0,pack.dim),'BITS');
   let last=-1;
   for(const j of row){
    check(index(j,pack.dim)&&j>last,'BITS');
    last=j;
   }
   check(list(board,h),'BOARD_SHAPE');
   for(const line of board){
    check(list(line,w),'BOARD_SHAPE');
    for(const t of line)check(chars(t,12),'TOKEN');
   }
   check(bilingual(pack.labels[i]),'LABEL');
   check(chars(pack.classes[i],64)&&chars(pack.players[i],64),'STATE_TAG');
  }
  const adjacent=graph(pack.graph,n,pack.directed,pack.pair);
  const pc=pack.pca;
  check(record(pc)&&list(pc.variance,2),'PCA');
  coordinates(pc.xy,n,pack.dim);
  for(const x of pc.variance)check(Number.isFinite(x)&&x>=0&&x<=1+1e-9,'VARIANCE');
  check(pc.variance[0]+pc.variance[1]<=1+1e-9,'VARIANCE');
  if(Object.prototype.hasOwnProperty.call(pack,'hanoi'))hanoi(pack,n,adjacent);
  views(pack.mapper,pack,false);
  views(pack.ball,pack,true);
  return pack;
 }
 return {validate}
})();
