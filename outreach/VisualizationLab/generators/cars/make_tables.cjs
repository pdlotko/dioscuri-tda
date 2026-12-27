/* node make_tables.cjs ../../games/cars
   Precompute only local data. Run again after changing autka-poziomy.json. */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../../games/cars'));
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const lib=fs.existsSync(path.join(__dirname,'distance.js'))?path.join(__dirname,'distance.js'):path.join(root,'distance.js');
const {Engine,Distances}=eval(read('car-engine.js')+'\n'+fs.readFileSync(lib,'utf8')+'\n;({Engine,Distances})');
function* entries(){
 const pack=JSON.parse(read('autka-poziomy.json'));
 const seen=new Set();
 const all=[...pack.levels];
 for(const [n,pairs] of Object.entries(pack.examples))for(const pair of pairs)for(const state of pair)all.push({n:+n,state});
 for(const {n,state,moves} of all){
   Engine.moves(n,state);
   const rel=Distances.path(n,state);
   if(seen.has(rel))continue;
   seen.add(rel);yield {n,state,moves,rel}
 }
}
function verify(n,state,board,dist){
 const lookup=Distances.read(n,state,dist);
 if(lookup.size!==board.states.length)throw Error('Incorrect table size');
 for(let i=0;i<lookup.size;i++){
   if(lookup(board.states[i])!==board.dist[i])throw Error('Bad distance at '+i)
 }
 return lookup
}
module.exports={Engine,Distances,root,entries,verify};
if(require.main===module){
 fs.mkdirSync(path.join(root,'distances'),{recursive:true});
 let files=0,bytes=0,total=0;
 for(const {n,state,rel,moves} of entries()){
   const g=Engine.solve(n,[state]);
   const s=JSON.stringify(Distances.make(n,state,g))+'\n';
   const lookup=verify(n,state,g,JSON.parse(s));
   if(moves!=null&&moves!==lookup(state))console.warn('Incorrect move count in catalogue:',rel,'expected',lookup(state));
   const name=path.join(root,rel),tmp=name+'.tmp-'+process.pid;
   fs.writeFileSync(tmp,s);fs.renameSync(tmp,name);
   files++;bytes+=s.length;total+=lookup.size;
   if(moves===51)console.log(rel,s.length,'bytes,',lookup.size,'positions');
 }
 console.log(files,'tables,',bytes,'bytes,',total,'stored positions, counting shared components once per start')
}
