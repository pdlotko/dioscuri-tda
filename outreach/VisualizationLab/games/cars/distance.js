/* One exact table per starting board. No graph, positions or screen coordinates
   need to be reconstructed when the player is just moving the vehicles. */
const Distances=(()=>{
 'use strict';
 function sorted(s){return s.slice().sort((a,b)=>a-b)}
 function path(n,start){return 'distances/'+n+'-'+sorted(start).join('-')+'.json'}
 function check(ok){if(!ok)throw new Error('INVALID_DISTANCE_TABLE')}

 // Every legal slide preserves the ordered sequence of vehicle types within
 // each row (horizontal) and each column (vertical). A lane fits at most six
 // distinct arrangements of its own fixed sequence. Give them dense digits,
 // then combine by mixed radix. Even the bound 6^12 fits in a Uint32.
 function codec(n,start){
   Engine.moves(n,start);
   const p=Engine.placements(n),m=2*n,lanes=[],symbols=[],roots=new Uint16Array(m);
   for(let i=0;i<p.length;i++){
     const [r,c,o,l]=p[i],v=o==='V',type=i>=p.length-n+1?3:l-1;
     lanes.push(v?n+c:r);
     symbols.push(type<<(2*(v?r:c)))
   }
   for(const i of start)roots[lanes[i]]|=symbols[i];
   const digits=[];
   let limit=1;
   for(const mask of roots){
     const types=[],index=new Int32Array(1<<(2*(n-1))).fill(-1);
     for(let q=mask;q;q>>=2)if(q&3)types.push(q&3);
     let count=0;
     function visit(k,left,key){
       if(k===types.length){index[key]=limit*count++;return}
       const type=types[k],length=type===2?3:2;
       for(let x=left;x+length<=n;x++)visit(k+1,x+length,key|(type<<(2*x)))
     }
     visit(0,0,0);check(count>=1&&count<=6);
     digits.push(index);limit*=count
   }
   const masks=new Uint16Array(m);
   function encode(s){
     if(!Array.isArray(s)||s.length!==start.length)return -1;
     masks.fill(0);
     for(const i of s){
       if(!Number.isInteger(i)||i<0||i>=p.length)return -1;
       const k=lanes[i];masks[k]|=symbols[i]
     }
     let code=0;
     for(let k=0;k<m;k++){
       const value=digits[k][masks[k]];
       if(value<0)return -1;
       code+=value
     }
     return code
   }
   return {encode,limit}
 }

 // Sorted keys are stored as differences, with an interleaved slide count.
 function make(n,start,g){
   const {encode}=codec(n,start);
   const rows=g.states.map((s,i)=>[encode(s),g.dist[i]]).sort((a,b)=>a[0]-b[0]);
   let last=-1,far=-1;
   const data=[];
   for(const [key,d] of rows){
     check(key>last);
     data.push(key-last,d);last=key
   }
   for(let i=0;i<g.dist.length;i++)if(g.dist[i]>=0&&(far===-1||g.dist[i]>g.dist[far]))far=i;
   return {format:'vislab.dist/1',n,start:sorted(start),size:rows.length,
     farthest:far<0?null:g.states[far],data}
 }
 function read(n,start,obj){
   const {encode,limit}=codec(n,start);
   check(obj&&obj.format==='vislab.dist/1'&&obj.n===n&&Array.isArray(obj.start));
   const base=sorted(start);
   check(obj.start.length===base.length&&base.every((x,i)=>x===obj.start[i]));
   const {size,data,farthest}=obj;
   check(Number.isSafeInteger(size)&&size>0&&size<=700000&&Array.isArray(data)&&data.length===2*size);
   const codes=new Uint32Array(size),steps=new Int32Array(size);
   let last=-1,max=-1,min=size;
   for(let i=0;i<size;i++){
     const delta=data[i*2],d=data[i*2+1];
     check(Number.isSafeInteger(delta)&&delta>=1&&last+delta<limit);
     check(Number.isInteger(d)&&d>=-1&&d<size);
     codes[i]=last+=delta;steps[i]=d;
     if(d>max)max=d;if(d<min)min=d
   }
   check(max<0?farthest===null:min===0);
   function lookup(s){
     const target=encode(s);
     if(target<0)return undefined;
     let lo=0,hi=size;
     while(lo<hi){
       const mid=(lo+hi)>>>1;
       if(codes[mid]<target)lo=mid+1;else hi=mid
     }
     return codes[lo]===target?steps[lo]:undefined
   }
   check(lookup(start)!==undefined&&(!farthest||lookup(farthest)===max));
   if(max>=0)check(Array.isArray(farthest));
   return Object.assign(lookup,{size,max,farthest})
 }
 return Object.freeze({path,read,make})
})();
