/* StateAtlas | finite graphs, covers and layouts. Indices in members are global
   before goal identification. Every drawing uses a single set of visible states. */
const Maps = (()=>{
 const adj=(d,i)=>d.neighbors.subarray(d.offsets[i],d.offsets[i+1]);
 const label=(d,i)=>+(d.dist[i]>=0);
 const route=(d,i)=>{
   const p=[i];
   while(d.dist[i]>0){i=adj(d,i).find(j=>d.dist[j]===d.dist[i]-1);p.push(i)}
   return p
 };
 function hamming(a,b){
   let i=0,j=0,m=0;
   while(i<a.length&&j<b.length){
     if(a[i]===b[j]){i++;j++;m++}else if(a[i]<b[j])i++;else j++
   }
   return a.length+b.length-2*m
 }
 function view(d,current,engine){
   let ids;
   if(d.states.length<=2500)ids=d.states.map((_,i)=>i);
   else {
     const group=new Set();
     for(const seed of d.roots){
       let center=label(d,seed)===label(d,current)?current:seed;
       for(const i of engine.slice(d,center,760))group.add(i);
       for(const i of route(d,center))group.add(i)
     }
     ids=[...group].sort((a,b)=>a-b)
   }
   const index=new Map(ids.map((u,i)=>[u,i])), edges=[];
   for(let i of ids)for(let j of adj(d,i))if(i<j&&index.has(j))edges.push([i,j]);
   const pca=engine.pca(d.n,ids.map(i=>d.states[i]));
   return {d,ids,index,edges,pca}
 }
 function components(m,edges){
   const f=Array.from({length:m},(_,i)=>i);
   function root(x){while(f[x]!==x){f[x]=f[f[x]];x=f[x]}return x}
   for(let [i,j] of edges)f[root(i)]=root(j);
   return new Set(f.map((_,i)=>root(i))).size
 }
 function nerve(groups){
   let owner=new Map(),edges=[],counts=[],joint=new Map(),m=groups.length;
   for(let i=0;i<m;i++)for(let v of groups[i]){
     if(!owner.has(v))owner.set(v,[]);
     for(let j of owner.get(v)){
       let key=j*m+i;
       if(!joint.has(key)){joint.set(key,edges.length);edges.push([j,i]);counts.push(0)}
       counts[joint.get(key)]++
     }
     owner.get(v).push(i)
   }
   return {members:groups,edges,counts,owner,cc:components(m,edges)}
 }
 function mapper(V,k){
   const {d,ids,pca,index}=V,groups=[],bounds=[],xy=[],tags=[];
   const pc=i=>pca.xy[index.get(i)][0];
   for(let tag of [1,0]){
     const sorted=ids.filter(i=>label(d,i)===tag).sort((a,b)=>pc(a)-pc(b)||a-b);
     let n=sorted.length;if(!n)continue;
     const count=Math.min(k,Math.max(1,Math.floor(n/2)));
     for(let j=0;j<count;j++){
       const lo=Math.floor(j*(n-1)/count),hi=Math.ceil((j+1)*(n-1)/count);
       const cell=sorted.slice(lo,hi+1);
       // Equivalently: for this rank window, cluster at d_label < 1.
       // Same-label points form a clique, cross-label pairs have no edge.
       groups.push(cell);bounds.push([lo,hi]);tags.push(tag);
       xy.push([count>1?j/(count-1):.5,tag?.25:.75])
     }
   }
   if(new Set(tags).size===1)xy.forEach(p=>p[1]=.5);
   return {...nerve(groups),tags,bounds,xy}
 }
 function ball(V,eps,metric='graph'){
   if(!Number.isFinite(eps)||eps<0)throw RangeError('FINITE_RADIUS_REQUIRED');
   if(metric!=='ham'&&metric!=='graph')throw RangeError('INVALID_METRIC');
   const {d,ids,index}=V,nearest=new Float64Array(ids.length).fill(Infinity);
   let centers=[],groups=[],q=[],steps=new Int32Array(ids.length);
   for(;;){
     let worst=eps,j=-1;
     for(let i=0;i<ids.length;i++)if(nearest[i]>worst){worst=nearest[i];j=i}
     if(j===-1)break;
     const c=ids[j],group=[];centers.push(c);
     if(metric==='graph'){
       // Shortest paths in the induced visible graph.
       steps.fill(-1);q.length=0;steps[j]=0;q.push(j);
       for(let h=0;h<q.length;h++){
         let v=q[h];for(let z of adj(d,ids[v])){
           let r=index.get(z);if(r!=null&&steps[r]<0&&label(d,z)===label(d,c)){steps[r]=steps[v]+1;q.push(r)}
         }
       }
     }
     for(let i=0;i<ids.length;i++){
       let distance=label(d,c)!==label(d,ids[i])?Infinity:metric==='graph'?(steps[i]<0?Infinity:steps[i]):hamming(d.states[c],d.states[ids[i]]);
       if(distance<=eps)group.push(ids[i]);
       nearest[i]=Math.min(nearest[i],distance)
     }
     groups.push(group)
   }
   const g=nerve(groups);g.centers=centers;g.metric=metric;
   g.xy=layoutNetwork(g,centers.map(i=>V.pca.xy[index.get(i)]));
   const tags=centers.map(i=>label(d,i));
   if(new Set(tags).size>1){
     for(const tag of [0,1]){
       const indices=tags.flatMap((t,i)=>t===tag?[i]:[]);
       const pts=normalize(indices.map(i=>g.xy[i]));
       indices.forEach((i,j)=>g.xy[i]=[pts[j][0],(tag?0:.61)+.39*pts[j][1]])
     }
     g.bands=tags
   }
   return g
 }
 function normalize(xy){
   let ax=Math.min(...xy.map(x=>x[0])),ay=Math.min(...xy.map(x=>x[1])),
    bx=Math.max(...xy.map(x=>x[0])),by=Math.max(...xy.map(x=>x[1]));
   return xy.map(([x,y])=>[bx-ax<1e-10?.5:(x-ax)/(bx-ax),by-ay<1e-10?.5:(by-y)/(by-ay)])
 }
 function layoutNetwork(g,pc){
   let p=normalize(pc),m=p.length;
   if(m===1)return [[.5,.5]];
   if(m===2)return [[.2,.5],[.8,.5]];
   let l=1/Math.sqrt(m),f=p.map(()=>[0,0]);
   p.forEach((v,i)=>{v[0]+=.001*Math.cos(i*2.4);v[1]+=.001*Math.sin(i*2.4)});
   for(let t=0;t<(m>400?22:78);t++){
     for(let i=0;i<m;i++){
       let a=p[i],b=f[i];b[0]=(.5-a[0])*.25;b[1]=(.5-a[1])*.25;
       for(let j=0;j<i;j++){
         let dx=a[0]-p[j][0],dy=a[1]-p[j][1],w=l*l/(dx*dx+dy*dy+0.000002);
         b[0]+=dx*w;b[1]+=dy*w;f[j][0]-=dx*w;f[j][1]-=dy*w
       }
     }
     for(let [i,j] of g.edges){
       let dx=p[i][0]-p[j][0],dy=p[i][1]-p[j][1],w=Math.sqrt(dx*dx+dy*dy)/l;
       f[i][0]-=dx*w;f[i][1]-=dy*w;f[j][0]+=dx*w;f[j][1]+=dy*w
     }
     for(let i=0;i<m;i++){
       let [u,v]=f[i],r=Math.min(1,.12*Math.pow(m>400?.85:.951,t)/Math.max(1e-9,Math.hypot(u,v)));
       p[i][0]+=u*r;p[i][1]+=v*r
     }
   }
   return normalize(p)
 }
 function graph(V){
   let {d,ids}=V,edges=[],members=[],goal=-1,of=new Map();
   for(let i of ids){
     let j;
     if(!d.dist[i]&&goal>=0){j=goal;members[j].push(i)}
     else {j=members.length;members.push([i]);if(!d.dist[i])goal=j}
     of.set(i,j)
   }
   let seen=new Set(),nb=members.map(()=>[]);
   for(let [u,v] of V.edges){
     let i=of.get(u),j=of.get(v);if(i===j)continue;
     if(i>j)[i,j]=[j,i];
     const k=i*members.length+j;if(seen.has(k))continue;
     seen.add(k);edges.push([i,j]);nb[i].push(j);nb[j].push(i)
   }
   const xy=members.map(()=>[.5,.5]),levels=members.map(m=>d.dist[m[0]]),hasBoth=new Set(ids.map(i=>label(d,i))).size>1;
   let bands=[];
   for(let win of [true,false]){
     const part=members.map((m,i)=>i).filter(i=>(d.dist[members[i][0]]>=0)===win);
     if(!part.length)continue;
     if(!win){
       // Layers for the unsolvable part use length from its own local root.
       let start=of.get(d.roots.find(i=>d.dist[i]<0))??part[0];
       const q=[start];levels[start]=0;
       for(let j=0;j<q.length;j++)for(let i of nb[q[j]])if(levels[i]<0){levels[i]=levels[q[j]]+1;q.push(i)}
     }
     const from=hasBoth?(win?0:.5):0, height=hasBoth?.5:1;
     const rows=[];for(let i of part){(rows[levels[i]]??=[]).push(i)}
     const place=(r)=>{r.forEach((i,j)=>{xy[i][1]=(j+.5)/r.length})};
     rows.forEach(place);
     for(let t=0;t<7;t++)for(let h=0;h<rows.length;h++){
       const a=t%2?rows.length-1-h:h, r=rows[a];if(!r)continue;
       let ranks=new Map();for(let i of r){
         let z=nb[i].filter(j=>levels[j]===a+(t%2?1:-1));
         ranks.set(i,z.length?z.reduce((s,j)=>s+xy[j][1],0)/z.length:xy[i][1])
       }
       r.sort((i,j)=>ranks.get(i)-ranks.get(j));place(r)
     }
     const peak=Math.max(...rows.filter(Boolean).map(r=>r.length));
     for(let i of part){
       const c=levels[i],x=rows.length===1?.5:(win?1-c/(rows.length-1):c/(rows.length-1));
       // Give large layers small horizontal offsets, while preserving layer order.
       let jitter=rows[c].length>=10?Math.sin(2.4*i)*.20/(rows.length-1||1):0;
       if(x===0)jitter=Math.abs(jitter);if(x===1)jitter=-Math.abs(jitter);
       xy[i]=[x+jitter,from+height*(.5+(xy[i][1]-.5)*.81*Math.pow(rows[c].length/peak,.30))]
     }
     bands.push({win,from,height,count:part.length})
   }
   return {members,edges,goal,of,xy,bands,nb}
 }
 // Squared Euclidean distance to mean, scaled by m and omitting the common term.
 function centroid(states,indices) {
   if(!indices.length)throw Error('EMPTY_GROUP');
   const freq=[];
   for(const i of indices)for(const bit of states[i])freq[bit]=(freq[bit]||0)+1;
   let id=-1,best=Infinity;
   for(const i of indices){
     let score=indices.length*states[i].length;
     for(const bit of states[i])score-=2*freq[bit];
     if(score<best||score===best&&i<id){best=score;id=i}
   }
   return id
 }
 // A disjoint Voronoi partition on the original slide graph. Seed order
 // fixes all equal-distance ties; the multi-source queue visits each ID once.
 function quotient(V,ball){
   if(ball.metric&&ball.metric!=='graph')throw RangeError('MOVE_METRIC_REQUIRED');
   const {ids,d,index}=V,nearest=new Int32Array(d.states.length).fill(-1);
   const queue=ball.centers.slice();
   queue.forEach((v,j)=>nearest[v]=j);
   for(let h=0;h<queue.length;h++){
     const v=queue[h];
     for(let u of adj(d,v))if(index.has(u)&&nearest[u]<0&&label(d,v)===label(d,u)){
       nearest[u]=nearest[v];queue.push(u)
     }
   }
   if(ids.some(i=>nearest[i]<0))throw Error('UNCOVERED_COMPONENT');
   // Remove exits before taking connected pieces, so a group never relies
   // on a path through a terminal state. Collect all exits in one sink.
   const members=[],parts=[],exits=[],owner=new Map(),of=new Map();
   for(const i of ids.slice().sort((a,b)=>a-b)){
     if(!d.dist[i]){exits.push(i);continue}
     if(of.has(i))continue;
     const m=[i],j=members.length;members.push(m);parts.push(ball.centers[nearest[i]]);of.set(i,j);
     for(let k=0;k<m.length;k++)for(let v of adj(d,m[k])){
       if(d.dist[v]&&label(d,v)===label(d,i)&&nearest[v]===nearest[i]&&!of.has(v)){of.set(v,j);m.push(v)}
     }
     m.sort((a,b)=>a-b)
   }
   let goal=-1;
   if(exits.length){
     goal=members.length;members.push(exits);parts.push(null);
     for(const i of exits)of.set(i,goal)
   }
   for(const [u,j] of of)owner.set(u,[j]);
   const edges=[],counts=[],witness=[],seen=new Map(),boundary=[],inside=members.map(()=>0);
   for(const i of ids)for(const j of adj(d,i)){
     if(j<=i||!index.has(j))continue;
     if(label(d,i)!==label(d,j))throw Error("INCONSISTENT_SLIDE");
     let a=of.get(i),b=of.get(j);
     if(a===b){inside[a]++;continue}
     const forward=a<b;if(!forward)[a,b]=[b,a];
     const pair=forward?[i,j]:[j,i],key=a*members.length+b;
     if(!seen.has(key)){
       seen.set(key,edges.length);edges.push([a,b]);counts.push(0);witness.push(pair);boundary.push([])
     }
     const k=seen.get(key);counts[k]++;boundary[k].push(pair)
   }
   // The compressed view inherits its two bands and its orientation
   // from the original move graph. No force computation is needed.
   const layout=d.layout||graph(V);
   const xy=members.map(m=>{
     let x=0,y=0;
     for(const i of m){const p=layout.xy[layout.of.get(i)];x+=p[0];y+=p[1]}
     return [x/m.length,y/m.length]
   });
   return {members,edges,counts,witness,boundary,inside,goal,of,owner,xy,parts,
           cc:components(members.length,edges),compressed:true,
           bands:new Set(members.map(m=>label(d,m[0]))).size>1?members.map(m=>label(d,m[0])):null}
 }
 // Reach a neighbour using only moves internal to the selected part,
 // followed by exactly one crossing. No reverse travel out of the sink.
 function crossing(V,g,source,destination){
   const start=g.of.get(source);
   if(start==null||start===g.goal||destination===start)return [];
   const q=[source],prev=new Map([[source,-1]]);
   for(let k=0;k<q.length;k++){
     const u=q[k];
     for(const v of adj(V.d,u)){
       if(g.of.get(v)===destination){
         const path=[v];
         for(let i=u;i!==-1;i=prev.get(i))path.push(i);
         return path.reverse()
       }
       if(g.of.get(v)===start&&!prev.has(v)){prev.set(v,u);q.push(v)}
     }
   }
   return []
 }
 function assertClasses(d,g){
   const tags=g.members.map(m=>label(d,m[0]));
   if(g.members.some((m,k)=>m.some(u=>label(d,u)!==tags[k]))||
      g.edges.some(([a,b])=>tags[a]!==tags[b]))throw Error('MIXED_CLASSES');
   return g
 }
 return {adj,route,hamming,graph,view,ball,mapper,components,centroid,nerve,layoutNetwork,quotient,crossing,assertClasses}
})();
