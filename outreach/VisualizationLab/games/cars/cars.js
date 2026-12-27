/* Sliding cars. The catalogue and move graphs belong to this page. */
(async function startCars(){
'use strict';
// Only starting positions are stored. Bundled challenges may have precomputed distances.
const hasTables=true;
const FILE='autka-poziomy.json',hosted=new Set();
const boardKey=(n,state)=>n+'/'+state.join(',');
const checked=(n,s)=>{Engine.moves(n,s);return s.slice().sort((x,y)=>x-y)};
const sortLevels=(a,b)=>a.n-b.n||(b.moves??-2)-(a.moves??-2);
let levels=[],presets={},standard={},dirty=false,hasFile=false,initialError='';
function readPack(data){
 if(!data||data.format!=='vislab.cars/1'||!Array.isArray(data.levels)||data.levels.length>10000)throw Error('FORMAT');
 const keys=new Set(),list=[];
 for(const a of data.levels){
   const state=checked(a.n,a.state),k=boardKey(a.n,state);
   if(keys.has(k))continue;
   keys.add(k);
   list.push({n:a.n,state,moves:Number.isSafeInteger(a.moves)&&a.moves>=-1?a.moves:null})
 }
 const pairs={},catalog={};
 for(let k=3;k<=6;k++){
   const all=data.examples?.[k]??presets[k];
   if(!Array.isArray(all)||!all.length||all.length>80)throw Error('EXAMPLES');
   pairs[k]=all.map(pair=>{
     if(!Array.isArray(pair)||pair.length!==2)throw Error('PAIR');
     return pair.map(raw=>checked(k,raw))
   })
 }
 return {levels:list.sort(sortLevels),presets:pairs,standard:catalog}
}
function standardPool(k){
 if(standard[k])return standard[k];
 const unique=new Map();
 presets[k].forEach((pair,id)=>pair.forEach((state,j)=>{
   const g=Engine.solve(k,[state],2000);
   if(+(g.dist[0]<0)!==j)throw Error('CLASS');
   g.states.forEach((s,i)=>{if(g.dist[i]!==0)unique.set(s.join(','),{state:s,id,j})});
   if(unique.size>35000)throw Error('EXAMPLES')
 }));
 return standard[k]=[...unique.values()]
}
function setPack(p,real=true){
 levels=p.levels;presets=p.presets;standard=p.standard;hasFile=real;dirty=false
}
// Local disk browsers may block fetch. A simple demonstration remains available.
function miniPack(){
 const examples={};
 for(let n=3;n<=6;n++){
   const f=Engine.placements(n),red=f.length-n+1;
   const car=f.findIndex(([r,c,o,l])=>r===1&&c===2&&o==='V'&&l===2);
   const block=f.findIndex(([r,c,o,l])=>r===0&&c===2&&o==='V'&&l===3);
   const no=n<6?[block,red]:[block, f.findIndex(([r,c,o,l])=>r===3&&c===2&&o==='V'&&l===3),red];
   examples[n]=[[[car,red],no]]
 }
 return {format:'vislab.cars/1',examples,levels:[]}
}
setPack(readPack(miniPack()),false);
if(location.protocol!=='file:'){
 try{
  const r=await fetch('./'+FILE,{cache:'no-cache'});
  if(!r.ok)throw Error('HTTP '+r.status);
  const raw=await r.text();if(raw.length>2000000)throw Error('SIZE');
  setPack(readPack(JSON.parse(raw)));
  for(const a of levels)hosted.add(boardKey(a.n,a.state))
 }catch(err){initialError=err.message;console.warn('Car levels',err)}
}
function getBook(name){const a=document.createElement('a');a.href='./'+name;a.download=name.split('/').pop();a.click()}
const notice=(s='')=>{text('notice',s);$('notice').hidden=!s};
let n=5,D,V,G,A,features,mode='pca',sel=0,focus=-1,editing=false,draft,brush='H2',pin=0,pinDistances,origin=0,historyIds=[],timer=null,worker=null,workerURL=null,
  useMoves=false,radius=2,metric='graph',bins=5,lines=false,showpath=true,special='demo',bank=0,classChoice=0,custom=null,imported=null,importIndex=0,hover=null,chartBase={},highlight=[],goalCount=0,comparison=true;
const charts={graph:{z:1,x:0,y:0},viz:{z:1,x:0,y:0}};
const palette=['H2','H3','V2','V3','R','X'];
const example=(n,bank=0)=>presets[n][bank];
const vector=s=>features.map((_,i)=>+s.includes(i));
const nbrs=i=>D.next?D.next(i):Maps.adj(D,i);
const idtext=i=>T('Stan ','State ')+fmt(i+1);
const msg=i=>D.dist[i]<0?T('Bez wyjazdu','No exit'):!D.dist[i]?T('Cel osiągnięty','At the exit'):T('Ruchy do celu · ','Moves to goal · ')+D.dist[i];
const win=i=>D.dist[i]>=0;
function sliders(){
 playModeUI();
 html('sizes',[3,4,5,6].map(k=>'<button data-n="'+k+'" aria-pressed="'+(k===n)+'">'+k+' × '+k+'</button>').join(''));
 let options=[['demo',T('Przykład z wyjazdem','Solvable example')],['loss',T('Bez wyjazdu','No exit')]];
 if((n===5||n===6)&&presets[n].length>1)options.push(['long',n===5?T('Wąskie gardło','Bottleneck'):T('A + B · dwa bity','A + B · two bits')]);
 if(special==='random')options.push(['random',T('Wylosowana plansza','Random board')]);
 if(special==='mine')options.push(['mine',T('Własna plansza','Custom board')]);
 if(special==='file')options.push(['file',T('Z pliku','From file')]);
 if(special==='number')options.push(['number',T('Układ według numeru','Board by number')]);
 if(special==='atlas')options.push(['atlas',T('Katalog według ruchów','Catalogue by slides')]);
 if(special==='level')options.push(['level',T('Wyzwanie','Challenge')]);
 levelControls();CarAtlas.paint();
 html('preset',options.map(([k,x])=>opt(k,x,special)).join(''));
 $('preset').setAttribute('aria-label',T('Konfiguracja początkowa','Starting board'));
 $('compare').checked=comparison;
 $('shuffle').disabled=editing; $('pickstart').disabled=editing;$('cscope').inert=editing;
 $('shuffle').title=T('Losuj pozycję spośród przykładów podstawowych','Pick a random position from the standard examples');
 for(let el of document.querySelectorAll('#cars .topbar button:not(#edit),#cars .topbar select,#cars .topbar input,#importrow button,#importrow select'))if(el.id!=='shuffle')el.disabled=editing;
 $('edit').disabled=editing;
 $('importrow').hidden=!imported;
 if(imported){
  html('importpick',imported.states.map((s,i)=>opt(i,T('Plansza ','Board ')+(i+1)+' · '+s.length+T(' aut',' vehicles'),importIndex)).join(''))
 }
}
function language(){
 $('phoneLink').href='test-telefon.html?lang='+T('pl','en');
 document.documentElement.lang=en?'en':'pl';text('lang',T('EN','PL'));
 for(const el of document.querySelectorAll('[data-t]'))el.textContent=el.dataset.t.split('|')[+en];
 for(let id of ['graph','viz']){
  const box=$(id).parentNode.querySelector('.lensbtns');box.replaceChildren();
  for(let [s,k,label] of [['−',1/1.3,T('Pomniejsz','Zoom out')],['+',1.3,T('Powiększ','Zoom in')],['⟲',0,T('Cały widok','Fit view')]]){
   let a=kb(s,()=>zoom(id,k));a.title=label;a.setAttribute('aria-label',label);box.append(a)
  }
  $(id).setAttribute('aria-label',(id==='graph'?T('Graf ruchów','Move graph'):T('Wizualizacja','Visualisation'))+T('. Strzałki zmieniają stan.', '. Arrow keys change state.'))
 }
 sliders();descriptions();cscope.paint();setPick(pick);
 if(D){if(!playing)controls();render()}if(editing)editUI()
}
function preset(size,type='demo',i=0){
 const j=type==='long'?1:i,idx=+(type==='loss'),s=example(size,j);
 loadData(size,s[idx],s[1-idx],type,j)
}
// Coordinates, aggregations and CSV exports use the visible induced graph.
// Distances, classification and paths always use the complete component.
function updateWindow(){
 D.views.clear();V=Maps.view(D,sel,Engine);G=D.layout=Maps.graph(V);
 resetChart('graph');project()
}
function project(){
 if(runningCrossing)stop();
 targetPart=-1;focus=-1;resetChart('viz');
 const key=[mode,mode==='ball'?metric+radius:mode==='mapper'?bins:''].join('/');
 const compressed=mode==='ball'&&metric==='graph'&&useMoves;
 if(compressed){
   const code='quotient/'+radius;
   if(!D.views.has(code)){
     if(!D.views.has(key))D.views.set(key,Maps.ball(V,radius,'graph'));
     D.views.set(code,Maps.quotient(V,D.views.get(key)))
   }
   A=D.views.get(code)
 }else if(D.views.has(key))A=D.views.get(key);
 else if(mode==='pca')A={members:V.ids.map(i=>[i]),xy:V.pca.xy,edges:V.edges.map(([a,b])=>[V.index.get(a),V.index.get(b)])};
 else if(mode==='mapper')A=Maps.mapper(V,bins);
 else A=Maps.ball(V,radius,metric);
 Maps.assertClasses(D,A);
 if(!compressed)D.views.set(key,A);
 controls()
}
function stop(){runningCrossing=false;if(timer){clearInterval(timer);timer=null}}
function select(i,group=-1,auto=false){
 if(editing||!D||!unsigned(i)||i>=D.states.length)return;
 if(!auto)stop();
 if(i!==sel){historyIds.push(sel);sel=i}
 if(!playing&&(!V.index.has(i)||(V.ids.length<D.states.length&&(nbrs(i).some(j=>!V.index.has(j))||Maps.route(D,i).some(j=>!V.index.has(j)))))){
   updateWindow();group=-1
 }
 
 focus=group;hover=null;
 if(D.dist[sel]===0)stop();render()
}
function step(auto=false){if(D.dist[sel]>0)select(nbrs(sel).find(i=>D.dist[i]===D.dist[sel]-1),-1,auto)}
function travel(){if(timer){stop();render();return}if(D.dist[sel]>0){timer=setInterval(()=>step(true),760);render()}}
function resetChart(id){Object.assign(charts[id],{z:1,x:0,y:0});$(id).parentNode.querySelector('.tip').hidden=true;hover=null}
function controls(){
 let pca=mode==='pca',mp=mode==='mapper';for(let b of $('views').children)b.setAttribute('aria-pressed',b.dataset.mode===mode);
 $('groupCSV').hidden=pca;
 $('crossCSV').hidden=!A.compressed;
 const picker=$('edgetype');
 picker.hidden=mode!=='ball'||metric!=='graph';
 for(const el of picker.children)el.setAttribute('aria-pressed',(el.dataset.kind==='moves')===useMoves);
 picker.onclick=e=>{if(e.target.dataset.kind){useMoves=e.target.dataset.kind==='moves';project();render()}};
 if(pca){
  const vari=V.pca.variance;
  html('vtools','<span><b>'+perc(vari[0]+vari[1])+'</b> '+T('wariancji','variance')+'</span><label><input id="lines" type="checkbox" '+(lines?'checked':'')+'>'+T('Krawędzie','Edges')+'</label>');
  $('lines').onchange=e=>{lines=e.target.checked;draw()}
 }else if(mp){
   html('vtools','<span>'+T('Filtr · ranga PC1','Lens · PC1 rank')+'</span>'+choose('bins',[1,2,3,4,5,6,8,10].map(i=>[i,i===1?T('1 przedział','1 window'):i+T(' przedz.',' windows')]),bins,T('Przedziały','Windows')));
   $('bins').onchange=e=>{bins=+e.target.value;project();render()}
 }else{
   html('vtools',choose('metric',[['ham',T('Hamming w klasie','Within-class Hamming')],['graph',T('Liczba ruchów','Move count')]],metric,T('Odległość','Distance'))+choose('radius',[0,1,2,3,4,5,6,8,10,12,16,24,36].map(i=>[i,'ε = '+i]),radius,T('Promień','Radius')));
   $('metric').onchange=e=>{metric=e.target.value;project();render()};$('radius').onchange=e=>{radius=+e.target.value;project();render()}
 }
 text('counts',count(G.members.length,'wierzchołek|wierzchołki|wierzchołków','vertex','vertices')+' · '+edges(G.edges.length));
 text('graphnote',T('Krawędź to jedno przesunięcie auta. Kliknij punkt lub przeciągnij tło. Pomarańczowa linia przerywana oznacza przebyte ruchy w widoku.','One edge is one slide. Click a dot or drag the background. Dashed orange lines mark your moves in view.')+(G.goal>=0?T(' Flaga łączy stany wygrane.',' The flag merges all wins.'):''));
 text('dataset',boards(D.states.length)+' · '+edges(D.edgeCount)+T(' przed scaleniem · ',' before merging · ')+boards(goalCount)+T(' w celu',' at the exit'));
 text('localnote',T('Wyzwania · ','Challenges · ')+levels.filter(v=>v.n===n).length);
}
function report(){
 const pca=mode==='pca',map=mode==='mapper',box=$('cluster');box.replaceChildren();
 $('nearExit').hidden=pca;$('crossings').hidden=true;
 if(pca){
  const [x,y]=V.pca.xy[V.index.get(sel)];
  html('cluster','<b>PC1 · '+frac(x)+'</b><b>PC2 · '+frac(y)+'</b>');
  text('method',T('Każdy punkt jest rzutem jednego wektora. Nałożone punkty możesz wybierać kolejnymi kliknięciami.','Each dot projects one vector. Click again to cycle through overlapping points.'))
 }else{
   const options=A.owner.get(sel);if(!options.includes(focus))focus=options[0];
   const group=A.members[focus],length=group.length;
   html('cluster','<b>'+(A.compressed?partName(focus):T('Węzeł ','Node ')+(focus+1))+' · '+boards(length)+'</b>');
   text('nearExit',moveBadge(group));
   const rep=Maps.centroid(D.states,group);
   box.append(kb(T('Start przy centroidzie · ','Start near centroid · ')+(rep+1),()=>setStart(rep,focus)));
   if(length>1)box.append(kb(T('Kolejna w grupie','Next in group'),()=>select(group[(group.indexOf(sel)+1)%length],focus)));
   if(options.length>1)box.append(kb(T('Inny węzeł','Other node'),()=>select(sel,options[(options.indexOf(focus)+1)%options.length])));
   if(A.compressed){
     crossingReport();
     text('method',T('Liczby to numery grup. Grubsza krawędź oznacza więcej legalnych przejść. Między klasami d = ∞.','Numbers identify groups. A thicker edge represents more crossings. Between classes d = ∞.'));
     return
   }
   text('method',map?T('Grupujemy tylko według rozwiązywalności. Flaga oznacza grupę zawierającą cel.','Groups use solvability alone. A flag marks a group containing a goal.'):T('Krawędź oznacza wspólną planszę. Między klasami d = ∞ przy każdym promieniu.','An edge means a shared board. Between classes d = ∞ for every radius.'))
 }
}
// The quotient by distance to ANY win is a path with possible loops.
// This chart includes every solvable position in the active component,
// independently of the drawing window, comparison mode and play history.
const MoveLayers=(()=>{
 const chart=$('dlChart'),pane=$('dlInspector'),pick=$('dlPick'),field=$('dlIndex');
 let current=null,last=-1,rows,counts=[],total=0,chosen=0,top=0,x0=0,dx=0,edgeCounts=null;
 function indexComponent(){
   current=D;rows=D.allSteps||D.dist;counts=[];total=0;edgeCounts=null;
   for(const v of rows)if(v>=0){counts[v]=(counts[v]||0)+1;total++}
   top=counts.length-1;
   pick.replaceChildren();
   for(let i=0;i<counts.length;i++)if(counts[i])pick.add(new Option(String(i),String(i)));
   last=-1
 }
 function show(open){
   pane.hidden=!open;$('dlToggle').setAttribute('aria-expanded',String(open))
 }
 // One pass over CSR on demand, even if the user later opens every layer.
 // down[k] counts undirected edges from k to k-1. Equal-layer edges are
 // collected only at their lower-index endpoint. Comparison losses are skipped.
 function showEdges(){
   const e=$('dlEdges');
   e.hidden=pane.hidden||!D.offsets||!D.neighbors;
   if(e.hidden)return;
   if(!edgeCounts){
     const down=new Uint32Array(top+2),within=new Uint32Array(top+1);
     const {dist,offsets,neighbors}=D;
     for(let i=0;i<dist.length;i++){
       const d=dist[i];if(d<0)continue;
       for(let j=offsets[i];j<offsets[i+1];j++){
         const v=neighbors[j],other=dist[v];
         if(other===d-1)down[d]++;
         else if(other===d&&i<v)within[d]++
       }
     }
     edgeCounts={down,within}
   }
   const {down,within}=edgeCounts,d=chosen;
   text('dlEdgeTitle',T('Krawędzie warstwy ','Edges at distance ')+d);
   const fields=$('dlEdgeNumbers');fields.replaceChildren();
   function cell(other,value){
     const item=document.createElement('div'),num=document.createElement('b');
     item.dataset.layer=String(other);
     item.append(d+' ↔ '+other,num);num.textContent=fmt(value);
     fields.append(item)
   }
   if(d<top)cell(d+1,down[d+1]);
   cell(d,within[d]);
   if(d>0)cell(d-1,down[d])
 }
 function inspect(d,reset=true){
   chosen=d;pick.value=String(d);field.max=String(counts[d]);
   if(reset)field.value='1';
   $('dlError').hidden=true;
   text('dlRange','/ '+fmt(counts[d]));
   chart.setAttribute('aria-valuemax',String(top));
   chart.setAttribute('aria-valuenow',String(d));
   chart.setAttribute('aria-valuetext',moveCount(d)+' · '+boards(counts[d]));
   showEdges();paint()
 }
 function paint(){
   const w=Math.min(440,Math.max(244,Math.round(chart.clientWidth||300)));
   const peak=Math.max(1,...counts);
   const here=D.dist[sel],centers=Math.max(top,1);
   dx=Math.min(48,(w-26)/centers);x0=(w-top*dx)/2;
   const bw=Math.min(30,dx*.8),step=Math.ceil(25/dx);
   const start=D.dist[origin],lit=new Set();
   for(const id of historyIds)if(D.dist[id]>=0)lit.add(D.dist[id]);
   const cx=d=>x0+(top-d)*dx;
   let svg='<svg aria-hidden="true" viewBox="0 0 '+w+' 70" preserveAspectRatio="none">';
   svg+='<path d="M'+Math.max(2,cx(top)-bw/2)+' 49H'+Math.min(w-2,cx(0)+bw/2)+'" stroke="#88a8ac"/>';
   for(let d=0;d<=top;d++){
     const x=cx(d),h=4+31*Math.sqrt(counts[d]/peak);
     const fill=d===here?'#b6481a':lit.has(d)?'#00695d':'#83b7b2';
     if(d===chosen&&!pane.hidden)svg+='<rect x="'+(x-bw/2-1.6)+'" y="12" width="'+(bw+3.2)+'" height="39" rx="2.5" fill="#d5efea" stroke="#00695d" stroke-width="1.2"/>';
     svg+='<g><title>'+moveCount(d)+' · '+boards(counts[d])+'</title>';
     svg+='<rect x="'+(x-bw/2)+'" y="'+(48-h)+'" width="'+bw+'" height="'+h+'" rx="'+Math.min(2,bw/3)+'" fill="'+fill+'"/>';
     if(d===0||d===top||(d%step===0&&(top-d)*dx>=24)){
       svg+='<text x="'+x+'" y="64" fill="'+(d===here?'#a23c11':'#395e61')+'" font-size="11.5" font-weight="'+(d===here?750:500)+'" text-anchor="middle">'+d+'</text>'
     }
     svg+='</g>'
   }
   if(start>=0&&start!==here)svg+='<circle cx="'+cx(start)+'" cy="7" r="3.3" fill="white" stroke="#00695d" stroke-width="1.6"/>';
   svg+='<path d="M'+cx(here)+' 11l-5 -7h10z" fill="#b6481a"/></svg>';
   chart.innerHTML=svg
 }
 function focusLayer(d){
   if(!D||!win(sel))return;
   show(true);inspect(Math.min(top,Math.max(0,d)))
 }
 chart.onclick=e=>{
   const rect=chart.getBoundingClientRect();
   const local=(e.clientX-rect.x)*chart.firstChild.viewBox.baseVal.width/rect.width;
   focusLayer(top-Math.round((local-x0)/dx))
 };
 chart.onkeydown=e=>{
   const d=({ArrowLeft:chosen+1,ArrowRight:chosen-1,ArrowUp:chosen+1,ArrowDown:chosen-1,Home:0,End:top,Enter:chosen,' ':chosen})[e.key];
   if(typeof d!=='number')return;
   e.preventDefault();focusLayer(d)
 };
 $('dlToggle').onclick=()=>{show(pane.hidden);inspect(D.dist[sel])};
 pick.onchange=()=>inspect(+pick.value);
 $('dlRandom').onclick=()=>{
   const limit=counts[chosen],a=new Uint32Array(1);
   do{crypto.getRandomValues(a)}while(a[0]>=2**32-2**32%limit);
   field.value=String(1+a[0]%limit);$('dlError').hidden=true
 };
 field.oninput=()=>{$('dlError').hidden=true};
 function newStart(){
   let ordinal=field.valueAsNumber;
   if(!Number.isInteger(ordinal)||ordinal<1||ordinal>counts[chosen]){
     text('dlError',T('Wpisz numer od 1 do ','Enter a number from 1 to ')+fmt(counts[chosen])+'.');
     $('dlError').hidden=false;field.focus();return
   }
   for(let i=0;i<rows.length;i++)if(rows[i]===chosen&&--ordinal===0){
     const id=D.idAt?D.idAt(i):i;
     if(D.dist[id]!==chosen)throw Error('DISTANCE_LAYER');
     show(false);setStart(id);return
   }
 }
 $('dlStart').onclick=newStart;
 field.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();newStart()}};
 $('dlShow').onchange=()=>render();
 function badge(delta,short){
   const b=document.createElement('span');b.className='dlDelta';b.dataset.change=String(delta);
   b.textContent=(delta===1?'+1':delta===-1?'−1':'=')+(short?'':delta===1?T(' dalej',' farther'):delta===-1?T(' bliżej',' closer'):T(' bez zmiany',' unchanged'));
   return b
 }
 function update(possible,legal,old){
   $('distanceLayers').hidden=!win(sel);
   if(!win(sel)){current=rows=edgeCounts=null;last=-1;return}
   if(current!==D){indexComponent();show(false)}
   const d=D.dist[sel],changed=sel!==last;
   if(legal){
     const delta=d-D.dist[old],flag=badge(delta,false);
     if(delta>0)flag.textContent=T('Dalej od wyjazdu','Farther from the exit')+' · '+D.dist[old]+' → '+d+' (+1)';
     $('status').append(' ',flag)
   }
   text('dlScope',playing?
     T('Cała składowa według liczby ruchów. Wybierz „Eksploruj”, aby zobaczyć krawędzie.','Full component by slides to exit. Choose Explore to inspect edges.'):
     V.ids.length<D.states.length?
     T('Cała składowa według liczby ruchów. Graf obok pokazuje tylko wycinek.','Full component by slides to exit. The move graph shows only a subset.'):
     T('Cała składowa według liczby ruchów do wyjazdu.','Full component by slides to exit.'));
   text('dlTotal',boards(total));
   text('dlCurrent',moveCount(d)+' · '+boards(counts[d]));
   if(changed)last=sel;
   inspect(changed?d:chosen,changed);
   if($('dlShow').checked)possible.forEach((v,j)=>{
     $('neighbors').children[j].append(' ',badge(D.dist[v]-d,true))
   });
   // The recent distances help distinguish detours and moves on one layer.
   // A jump made by selecting a different point is never labelled a slide.
   const tr=$('dlTrace');tr.replaceChildren();
   const ids=[...historyIds.slice(-10),sel];
   if(ids.length>1){
     tr.append(T('Trasa · ','Trace · '));
     if(historyIds.length>10)tr.append('… ');
     ids.forEach((v,k)=>{
       if(k)tr.append(D.dist[ids[k-1]]!==0&&nbrs(ids[k-1]).includes(v)?' → ':' ⋯ ');
       const x=document.createElement(k===ids.length-1?'b':'span');
       x.textContent=win(v)?String(D.dist[v]):'∞';tr.append(x)
     })
   }
 }
 return {update}
})();
function render(){
 if(!D)return;
 text('stateNum',idtext(sel));html('status','<span class="'+(win(sel)?D.dist[sel]?'good':'done':'bad')+'">'+msg(sel)+'</span> · '+T('start ','start ')+(origin+1));
 if(!playing)scopeCars();
 else {
  text('stateNum',count(historyIds.length,'krok|kroki|kroków','step'));
  html('status','<span class="'+(win(sel)?D.dist[sel]?'good':'done':'bad')+'">'+msg(sel)+'</span>');
 }
 $('farStart').hidden=far<0||!win(sel);
 if(far>=0){
  text('farStart',T('Najtrudniejszy start w tej składowej','Hardest start in this component')+' · '+moveCount(D.dist[far]));
  $('farStart').disabled=origin===far&&sel===far
 }
 drawBoard();if(editing){editUI();return}
 const end=!D.dist[sel],valid=D.dist[sel]>0,possible=end?[]:Array.from(nbrs(sel));
 $('undo').disabled=!historyIds.length;$('reset').disabled=sel===origin&&!historyIds.length;$('hint').disabled=!valid;$('play').disabled=!valid;
 $('learnHint').disabled=$('hint').disabled;
 $('learnUndo').disabled=$('undo').disabled;
 text('play',timer?T('Pauza','Pause'):T('Trasa ▶','Path ▶'));
 $('setstart').disabled=sel===origin;$('path').disabled=!valid;
 text('instruction',!possible.length&&!end?T('Wybierz inny stan na grafie.','Inspect another state on the graph.'):end?T('Koniec trasy. Wybierz inny stan lub cofnij ruch.','End of path. Choose another state or undo.'):T('Przesuń auto wzdłuż jego osi.','Drag a vehicle along its axis.'));
 text('movetitle',end?T('Wierzchołek końcowy','Terminal vertex'):T('Dostępne ruchy · ','Legal moves · ')+possible.length);
 const rootbox=$('rootbox');rootbox.replaceChildren();rootbox.hidden=playing||D.roots.length<2;
 if(!playing)for(let r of D.roots){
   const el=kb((win(r)?T('Z wyjazdem','Solvable'):T('Bez wyjazdu','No exit'))+' · '+(r+1),()=>select(r));
   el.title=T('Zobacz stan początkowy ','Inspect starting state ')+(r+1);el.dataset.w=+win(r);el.disabled=r===sel;rootbox.append(el)
 }
 const old=historyIds.at(-1),legal=old!=null&&D.dist[old]!==0&&nbrs(old).includes(sel);
 text('lastact',old==null?'':legal?T('Ruch z ','Move from ')+(old+1):T('Podgląd','Inspect'));
 const list=$('neighbors');list.replaceChildren();
 if(!possible.length)list.textContent=end?T('Cel','Goal'):T('Brak możliwych ruchów.','No legal moves.');
 for(let u of possible){
  const a=D.states[sel].find(v=>!D.states[u].includes(v)),b=D.states[u].find(v=>!D.states[sel].includes(v));
  const [r,c,o]=features[a],[r1,c1]=features[b],span=r1-r+c1-c;
  const title=String.fromCharCode(65+c)+(r+1)+' '+(o==='H'?span>0?'→':'←':span>0?'↓':'↑')+Math.abs(span);
  let btn=kb(title,()=>select(u));btn.title=title+' · '+idtext(u)+' · '+msg(u);
  btn.onmouseenter=()=>{if(playing)return;hover={id:'graph',i:G.of.get(u)};draw()};btn.onmouseleave=()=>{hover=null;draw()};list.append(btn)
 }
 MoveLayers.update(possible,legal,old);
 if(!playing){report();vectorInfo();draw()}
}

const cscope=scopeControl('cscope',()=>{if(D){scopeCars();draw()}},40);
let pick=false;
function setPick(v){
 pick=v;stop();$('pickstart').setAttribute('aria-pressed',v);$('pickhelp').hidden=!v;
 text('pickstart',v?T('Anuluj wybór','Cancel selection'):T('Wybierz start na mapie','Pick start on map'))
}
function setStart(i,k=-1){
 setPick(false);select(i,k);pin=origin=sel;pinDistances=null;historyIds=[];render()
}
function scopeCars(){
 cscope.mark(D,sel,D.states.length,u=>D.dist[u]===0?[]:nbrs(u));
 const partial=V.ids.length<D.states.length;
 const full=cscope.local?T('Podświetlone w widoku · ','Highlighted in view · ')+fmt(V.ids.filter(i=>cscope.mask[i]).length)+' / '+fmt(V.ids.length):T('Widok lokalny · ','Local view · ')+fmt(V.ids.length)+' / '+fmt(D.states.length);
 text('cquantity',partial?full:scopeTitle(cscope,D.states.length));
 const sb=$('cscope').querySelector('button');
 if(sb)sb.textContent=partial?T('Cały widok','Full view'):T('Cały graf','Full graph');
 const cases=D.roots.length===2?T('Dwie pełne składowe · ','Two complete components · '):T('Jedna pełna składowa · ','One complete component · ');
 text('cdesc',cscope.local?T('Do '+cscope.depth+' ruchów od stanu '+(sel+1)+'. Przy celu zatrzymujemy się.','Up to '+cscope.depth+' moves from state '+(sel+1)+'. Stop at goals.'):cases+edges(D.edgeCount)+T(' przed scaleniem celów.',' before merging goals.'));
 if(partial)text('cdesc',T('Wykresy i CSV pokazują wycinek. Minimum ruchów liczymy na pełnym grafie.','Plots and CSV show a subset. Minimum slides are computed on the full graph.'));
 text('cvizcount',boards(V.ids.length)+' · '+(mode==='pca'?count(A.members.length,'punkt|punkty|punktów','point'):nodes(A.members.length)+' · '+edges(A.edges.length)+' · '+count(A.cc,'składowa|składowe|składowych','component')));
}
$('pickstart').onclick=()=>{setPick(!pick);render()};

// The cover, quotient and full board graph use the same physical IDs.
// Transition controls follow actual slides, including any needed inside a part.
let targetPart=-1, runningCrossing=false;
function partName(i){
 return i===A.goal ? T('Cel','Goal') : T('Grupa ','Group ')+(i+1)
}
function moveBadge(m){
 let done=0,next=0;
 for(const i of m){if(D.dist[i]===0)done++;else if(D.dist[i]===1)next++}
 return T('W celu · ','At exit · ')+done+T('   /   Jeden ruch do celu · ','   /   One slide away · ')+next
}
function crossingReport(){
 const box=$('crossings');box.replaceChildren();box.hidden=!A.compressed;
 if(!A.compressed)return;
 const part=A.of.get(sel);
 if(part===A.goal){
  text('crossings',T('To koniec trasy. Możesz cofnąć ostatnie przesunięcie.','End of the route. You can undo the final slide.'));return
 }
 const list=[];
 A.edges.forEach(([a,b],k)=>{if(a===part||b===part)list.push([a===part?b:a,k])});
 if(!list.length){text('crossings',T('W tej składowej wszystkie ruchy pozostają w jednej grupie.','All moves in this component stay inside one group.'));return}
 list.sort((a,b)=>a[0]-b[0]);
 if(!list.some(([j])=>j===targetPart)){
   const next=D.dist[sel]>0?Maps.route(D,sel).map(i=>A.of.get(i)).find(j=>j!==part):null;
   targetPart=next??list[0][0]
 }
 const row=document.createElement('div');row.className='qrow';
 row.innerHTML=choose('qto',list.map(([j,k])=>[j,T('Do · ','To · ')+partName(j)]),targetPart,T('Grupa docelowa','Destination group'));
 const run=kb('',()=>{});run.className='primary tiny';
 const desc=document.createElement('div');desc.className='small';
 row.append(run);box.append(row,desc);
 const field=$('qto');
 function update(){
  const target=+field.value;targetPart=target;
  const k=list.find(([j])=>j===target)[1],path=Maps.crossing(V,A,sel,target);
  const a=path[path.length-2],b=path[path.length-1],len=path.length-1;
  run.textContent=runningCrossing?T('Zatrzymaj','Stop'):T('Przejdź','Go')+' · '+count(len,'ruch|ruchy|ruchów','slide');
  desc.textContent=T('Przejścia między grupami · ','Moves between groups · ')+fmt(A.counts[k])+T('. Wybrany ruch · ','. Selected move · ')+(a+1)+' → '+(b+1)+'.';
  field.disabled=runningCrossing;
  run.onclick=()=>{
    if(runningCrossing){stop();render();return}
    stop();setPick(false);
    if(len===1){targetPart=-1;select(b);return}
    let pos=0;runningCrossing=true;
    timer=setInterval(()=>{
      if(sel!==path[pos]||!nbrs(sel).includes(path[pos+1])){stop();render();return}
      pos++;if(pos===len){stop();targetPart=-1}
      select(path[pos],-1,true)
    },570);
    render()
  }
 }
 field.onchange=update;update()
}
$('crossCSV').onclick=()=>{
 if(!A.compressed)return;
 const rows=['group_a,group_b,multiplicity,witness_from,witness_to,terminal_b'];
 A.edges.forEach(([i,j],k)=>rows.push([i+1,j+1,A.counts[k],A.witness[k][0]+1,A.witness[k][1]+1,+(j===A.goal)].join(',')));
 download(rows.join('\n'),'n'+n+'_transitions_eps'+radius+'.csv')
};

// The numbering is independent of the challenge file. First group by the
// red car's left column. Then visit cells in row order, trying an empty cell,
// H2, V2, H3, V3 in that order. Skip occupied cells and illegal placements.
const Positions=(()=>{
 'use strict';
 const cache=new Map();
 function table(n){
   if(cache.has(n))return cache.get(n);
   const f=Engine.placements(n),red=f.length-(n-1),cells=n*n;
   const options=Array.from({length:cells},()=>[]);
   for(let id=0;id<red;id++){
     const [r,c,o,len]=f[id],vertical=o==='V',step=vertical?n:1;
     let mask=0;
     for(let j=0;j<len;j++)mask|=1<<(j*step);
     options[r*n+c].push({id,mask,order:2*len+Number(vertical),
       minCol:r===2&&!vertical?c+len:0});
   }
   for(const a of options)a.sort((x,y)=>x.order-y.order);

   // Bit 0 is the next cell. The mask includes the red car and the tails
   // of earlier vehicles. At n <= 6 at most 18 bits are needed. Once past
   // row three we can reuse suffix counts across all target columns.
   const memo=new Map();
   function count(p,mask,col){
     while(mask&1){mask>>>=1;p++}
     if(p===cells)return 1;
     const key=((p<3*n?col:0)*cells+p)*262144+mask;
     const known=memo.get(key);
     if(known!==undefined)return known;
     let total=count(p+1,mask>>>1,col);
     for(const a of options[p])if(col>=a.minCol&&!(mask&a.mask)){
       total+=count(p+1,(mask|a.mask)>>>1,col)
     }
     memo.set(key,total);return total
   }
   const initial=col=>3<<(2*n+col);
   const ends=[0];
   for(let c=0;c<n-1;c++)ends.push(ends[c]+count(0,initial(c),c));
   const t={f,red,cells,options,count,initial,ends};
   cache.set(n,t);return t
 }
 function size(n){return table(n).ends[n-1]}
 function rank(n,state){
   const {f,red,cells,options,count,initial,ends}=table(n);
   // Validate against the same rules as the solver, including overlaps.
   Engine.moves(n,state);
   const col=state.find(i=>i>=red)-red;
   const at=new Int16Array(cells).fill(-1);
   for(const i of state)if(i<red){
     const [r,c,o,len]=f[i];
     if(r===2&&o==='H'&&c+len>col)return null;
     at[r*n+c]=i
   }
   let id=ends[col]+1,mask=initial(col);
   for(let p=0;p<cells;p++,mask>>>=1){
     if(at[p]<0)continue;
     id+=count(p+1,mask>>>1,col);
     for(const a of options[p])if(col>=a.minCol&&!(mask&a.mask)){
       if(a.id===at[p]){mask|=a.mask;break}
       id+=count(p+1,(mask|a.mask)>>>1,col)
     }
   }
   return id
 }
 function unrank(n,id){
   const {red,cells,options,count,initial,ends}=table(n);
   if(!Number.isSafeInteger(id)||id<1||id>ends[n-1])throw new RangeError('POSITION_ID');
   let col=0;
   while(id>ends[col+1])col++;
   id-=ends[col];
   const state=[red+col];
   let mask=initial(col);
   for(let p=0;p<cells;p++,mask>>>=1){
     if(mask&1)continue;
     const empty=count(p+1,mask>>>1,col);
     if(id<=empty)continue;
     id-=empty;
     for(const a of options[p])if(col>=a.minCol&&!(mask&a.mask)){
       const block=count(p+1,(mask|a.mask)>>>1,col);
       if(id<=block){state.push(a.id);mask|=a.mask;break}
       id-=block
     }
   }
   return state.sort((a,b)=>a-b)
 }
 function random(n){
   // The final column block contains exactly the already-won states.
   // Draw a 48-bit integer, rejecting the incomplete last modulo block.
   const m=table(n).ends[n-2],limit=2**48-2**48%m;
   const x=new Uint32Array(2);
   let v;
   do{globalThis.crypto.getRandomValues(x);v=(x[0]&65535)*2**32+x[1]}while(v>=limit);
   return 1+v%m
 }
 return Object.freeze({rank,unrank,size,random})
})();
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
   // Reverse the same mixed-radix encoding to open any board in the table.
   // Each dictionary holds <= 6 arrangements of its own lane, built lazily.
   let inverse;
   function decode(code){
     check(Number.isSafeInteger(code)&&code>=0&&code<limit);
     if(!inverse)inverse=digits.map((index,k)=>{
       const arr=[];
       for(let mask=0;mask<index.length;mask++)if(index[mask]>=0){
         const row=[];
         for(let id=0;id<p.length;id++)if(lanes[id]===k){
           const [r,c,o]=p[id],shift=2*(o==='V'?r:c);
           if((mask&(3<<shift))===symbols[id])row.push(id)
         }
         arr.push({value:index[mask],row})
       }
       return arr.sort((a,b)=>a.value-b.value)
     });
     const state=[];
     for(const list of inverse){
       state.push(...list[code%list.length].row);
       code=Math.floor(code/list.length)
     }
     return state.sort((a,b)=>a-b)
   }
   return {encode,decode,limit}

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
   const {encode,decode,limit}=codec(n,start);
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
   return Object.assign(lookup,{size,max,farthest,steps,stateAt:i=>decode(codes[i])})
 }
 return Object.freeze({path,read,make})
})();
// Play mode uses a per-component distance table and generates just the legal
// neighbours of visited boards. Graphs, covers and PCA are opt-in here.
let playing=new URLSearchParams(location.search).get('play')==='1'||
  (!location.search.includes('play=0')&&matchMedia('(max-width:760px)').matches&&location.hash!=='#moves');
let transfer=null,fetching=null;
function playModeUI(){
 $('playOnly').checked=playing;
 $('cars').classList.toggle('gameOnly',playing);
 $('playOnly').disabled=editing;
 $('catalogNumber').disabled=editing;
}
function tableGame(ns,start,find){
 const states=[],dist=[],ids=new Map(),edges=[];
 function add(s){
  const key=s.join(',');
  if(ids.has(key))return ids.get(key);
  const x=find(s);
  if(!Number.isInteger(x))throw Error('TABLE_MISS');
  const id=states.length;states.push(s);dist.push(x);ids.set(key,id);return id
 }
 function next(i){
  if(edges[i])return edges[i];
  const s=states[i];
  const out=Engine.moves(ns,s).map(([a,b])=>add(s.map(x=>x===a?b:x).sort((a,b)=>a-b)));
  if(dist[i]>0&&!out.some(j=>dist[j]===dist[i]-1))throw Error('TABLE_EDGE');
  return edges[i]=out
 }
 add(start);next(0);
 const maxId=find.farthest?add(find.farthest):-1;
 return {n:ns,states,dist,roots:[0],next,maxId,total:find.size,allSteps:find.steps,idAt:i=>add(find.stateAt(i))}
}
function switchMode(){
 if(editing)return;
 stop();setPick(false);
 if(playing){
   if(!D.next&&(!comparison||D.roots.length===2)){
     playing=false;playModeUI();updateWindow();render();return
   }
   transfer={selected:D.states[sel],origin:D.states[origin],pin:D.states[pin],history:historyIds.map(id=>D.states[id])};
   loadData(n,custom[0],custom[1],special,bank,comparison,activeLevel);
 }else{
   playing=true;playModeUI();render()
 }
}
function restoreGraph(d){
 const needed=[transfer.selected,transfer.origin,transfer.pin,...transfer.history];
 const ids=new Map(needed.map(s=>[s.join(','),-1]));
 let remaining=ids.size;
 for(let i=0;i<d.states.length&&remaining;i++){
  const k=d.states[i].join(',');if(ids.get(k)===-1){ids.set(k,i);remaining--}
 }
 const values=needed.map(s=>ids.get(s.join(',')));
 if(!remaining){[sel,origin,pin]=values;historyIds=values.slice(3)}
 else if(values[0]>=0)sel=origin=pin=values[0];
 transfer=null;playing=false
}
$('playOnly').onchange=switchMode;
function numberDialog(){
 const id=Positions.rank(n,D.states[sel]);
 const field=$('positionId'),last=Positions.size(n);
 field.value=id||1;
 text('positionTitle',T('Wszystkie układy','All layouts')+' · '+n+' × '+n);
 text('positionRange',T('Podaj numer od 1 do ','Enter a number from 1 to ')+fmt(last)+'.');
 text('positionTip',id===null?T('Bieżąca plansza ma poziome auto przed czerwonym i nie należy do tej numeracji.','The current board has a horizontal vehicle ahead of the target and is outside this numbering.'):T('Numer bieżącej planszy','Current board number')+' · '+fmt(id));
 text('positionError','');$('positions').showModal();field.select()
}
$('catalogNumber').onclick=numberDialog;
$('closePositions').onclick=()=>$('positions').close();
$('randomAll').onclick=()=>{$('positionId').value=Positions.random(n);$('positionError').textContent=''};
$('positionForm').onsubmit=e=>{
 e.preventDefault();
 const s=$('positionId').value.replace(/\s/g,''),i=Number(s);
 if(!/^\d+$/.test(s)||!Number.isSafeInteger(i)||i<1||i>Positions.size(n)){
  text('positionError',T('Wpisz liczbę całkowitą z podanego zakresu.','Enter an integer in the indicated range.'));return
 }
 const state=Positions.unrank(n,i);$('positions').close();
 const item=levels.find(a=>levelKey(a)===boardKey(n,state));
 if(item)openLevel(item);else loadData(n,state,null,'number')
};
// Complete distance catalogue. A 6x6 record stores a component, identified by
// one hardest state, and the number of boards at every distance 3..maximum.
// The tie order is the deterministic, complete BFS of createCarEngine.
const AtlasCodec=(()=>{
 'use strict';
 const check=v=>{if(!v)throw Error('ATLAS_DATA')};
 const crcTable=Uint32Array.from({length:256},(_,c)=>{
   for(let j=0;j<8;j++)c=c&1?(c>>>1)^0xedb88320:c>>>1;
   return c
 });
 function verify(a,p){
   check(a.length===p.bytes);
   let crc=-1;for(let i=0;i<a.length;i++)crc=(crc>>>8)^crcTable[(crc^a[i])&255];
   check(((~crc)>>>0).toString(16).padStart(8,'0')===p.crc)
 }
 function reader(b,pos){
   return ()=>{let value=0,x=1;
     for(let k=0;k<6;k++){
       if(pos>=b.length)throw Error('SHORT');
       const a=b[pos++];value+=(a&127)*x;if(a<128)return value;x*=128
     }
     throw Error('LONG')
   }
 }
 function lookup(b,p,d,number){
   const view=new DataView(b.buffer,b.byteOffset,b.byteLength);
   check(number>=1&&number<=weight(p,d));
   if(p.n<6){
     check(b.length===4*p.reps);
     return {rank:view.getUint32(4*(number-1),true),ordinal:1,layer:null}
   }
   check(view.getUint32(0)===0x43415236&&b[4]===p.m&&b[5]===3&&b[6]===1&&view.getUint32(8,true)===p.reps);
   const get=reader(b,12);
   let rank=0;
   for(let i=0;i<p.reps;i++){
     rank+=get();
     let layer=0;
     for(let j=3;j<=p.m;j++){
       const z=get()+1;
       if(j===d)layer=z
     }
     if(number<=layer)return {rank,ordinal:number,layer};
     number-=layer
   }
   throw Error('ATLAS_ORDINAL')
 }
 const weight=(p,d)=>p.n===6?p.counts[d-3]||0:(p.m===d?p.reps:0);
 function validate(meta){
   check(meta?.format==='vislab.atlas/1'&&Array.isArray(meta.parts)&&meta.parts.length>0&&meta.parts.length<5000);
   check(Number.isInteger(meta.minimum)&&meta.minimum>=3&&meta.minimum<=51);
   const totals={},seen=new Set();
   for(const p of meta.parts){
     check([3,4,5,6].includes(p.n)&&Number.isInteger(p.m)&&p.m>=meta.minimum&&p.m<=[0,0,0,3,7,20,51][p.n]);
     check(typeof p.file==='string'&&/^cars-[3456]-\d\d(-\d+)?\.bin$/.test(p.file)&&!seen.has(p.file));seen.add(p.file);
     check(Number.isInteger(p.reps)&&p.reps>0&&p.reps<=1000000&&Number.isInteger(p.bytes)&&p.bytes>0&&p.bytes<=5000000);
     check(Array.isArray(p.counts)&&p.counts.length===(p.n===6?p.m-2:1)&&p.counts.every(x=>Number.isSafeInteger(x)&&x>=p.reps));
     const h=totals[p.n]??={};
     for(let d=meta.minimum;d<=p.m;d++){
       const w=weight(p,d);if(!w)continue;
       h[d]=(h[d]||0)+w;check(h[d]<=40148868698)
     }
   }
   for(const [n,h] of Object.entries(totals))for(const [d,nr] of Object.entries(h))check(meta.totals[n]?.[d]===nr);
   meta.totals=totals;
   return meta
 }
 // Explicit graphs: store the sorted higher neighbours once. Reverse edges
 // are filled into CSR, avoiding a second search for an optimal path.
 function graph(b,item,start){
   const v=new DataView(b.buffer,b.byteOffset,b.byteLength);
   check(v.getUint32(0)===0x47524631);
   const N=v.getUint32(4,true),E=v.getUint32(8,true),w=b[12];
   check(N===item.vertices&&N>0&&N<=700000&&E===item.edges&&E<=N*32&&w===start.length);
   const rows=new Uint8Array(N*w),dist=new Int16Array(N),offsets=new Uint32Array(N+1),
     a=new Uint32Array(E),c=new Uint32Array(E);
   let at=13,e=0;
   for(let i=0;i<N;i++){
     check(at+w+2<=b.length);
     rows.set(b.subarray(at,at+w),i*w);at+=w;dist[i]=b[at++];
     let k=b[at++],q=i;
     check(k<=64&&dist[i]<=51);
     for(;k;k--){
       let value=0,shift=0,x;
       do{check(at<b.length&&shift<=21);x=b[at++];value+=(x&127)<<shift;shift+=7}while(x>=128);
       q+=value;check(value>0&&q<N&&e<E);
       a[e]=i;c[e]=q;offsets[i+1]++;offsets[q+1]++;e++
     }
   }
   check(at===b.length&&e===E&&start.every((id,i)=>rows[i]===id));
   for(let i=1;i<=N;i++)offsets[i]+=offsets[i-1];
   const cursor=offsets.slice(),neighbors=new Uint32Array(2*E);
   for(let j=0;j<E;j++){
     check(Math.abs(dist[a[j]]-dist[c[j]])<=1);
     neighbors[cursor[a[j]]++]=c[j];neighbors[cursor[c[j]]++]=a[j]
   }
   return Engine.expand({n:6,packed:[rows],widths:[w],dist,roots:[0],edges:null,offsets,neighbors,edgeCount:E,fromAtlas:true})
 }
 return {verify,lookup,weight,validate,graph}
})();
const CarAtlas=(()=>{
 'use strict';
 let manifest=null,local=null,controller=null,cache=new Map(),seq=0,active=null,lastN=0,waiting=false,bad=false;
 const moves=$('atMoves'),box=$('atNumber'),folder=$('atFolderPicker'),action=$('atGo');
 const counts=()=>manifest?.totals[n]||{};
 const currentD=()=>Number(moves.value),maximum=()=>counts()[currentD()]||0;
 const index=()=>/^\d+$/.test(box.value.replace(/\s/g,''))?Number(box.value.replace(/\s/g,'')):0;
 function message(x=''){$('atMessage').hidden=!x;text('atMessage',x)}
 function stopRequest(){
   seq++;if(controller)controller.abort();controller=null;waiting=false
 }
 function paint(reset=false){
   const oldD=reset||lastN!==n?0:currentD();
   if(!oldD)box.value=1;
   lastN=n;
   const keys=Object.keys(counts()).map(Number).sort((a,b)=>a-b);
   moves.replaceChildren(...keys.map(d=>new Option(moveCount(d),String(d))));
   if(keys.includes(oldD))moves.value=String(oldD);
   $('atlas').dataset.empty=String(+!keys.length);
   $('atPrev').setAttribute('aria-label',T('Poprzednia plansza','Previous board'));
   $('atNext').setAttribute('aria-label',T('Następna plansza','Next board'));
   $('atFolder').hidden=!!manifest&&!local&&!bad;
   if(!keys.length){
     text('atInfo',manifest?T('Dla tego rozmiaru nie ma plików w tym zestawie.','This collection does not cover this size.'):
       location.protocol==='file:'?T('W rozpakowanym zestawie wskaż folder „plansze”. Gra odczyta tylko potrzebne pliki.','Select the “plansze” folder from the extracted archive. Only the files needed for play are read.'):
       bad?T('Nie znaleziono indeksu. Wskaż lokalny folder „plansze”.','No index available. Choose the local “plansze” folder.'):T('Wczytuję indeks plansz…','Loading board index…'));
   }
   refresh()
 }
 function refresh(){
   const max=maximum(),i=index(),ok=!!max;
   moves.disabled=box.disabled=editing||!ok||waiting;
   for(const id of ['preset','shuffle','catalogNumber','edit','load'])$(id).disabled=editing;
   if(waiting)$('sizes').inert=true;else $('sizes').inert=false;
   for(const id of ['atGo','atPrev','atNext','atDraw'])$(id).disabled=editing||!ok||waiting;
   $('atFolder').disabled=editing||waiting;
   $('atPrev').disabled||=i<=1||i>max;
   $('atNext').disabled||=i<1||i>=max;
   if(!ok)return;
   text('atLimit','/ '+fmt(max));
   const note=waiting?T('Otwieram wybraną planszę…','Opening the selected board…'):
     active&&special==='atlas'&&active.n===n&&active.d===currentD()&&active.i===i?
       [T('Wczytano','Loaded')+' · '+moveCount(active.d)+' · '+T('nr ','no. ')+fmt(active.i),
        active.direct?T('Graf z pliku','Stored graph'):T('Graf odtworzony','Reconstructed graph'),vertices(active.size),edges(active.edges)].join(' · '):
     T('Liczba ruchów oznacza najkrótszą drogę do wyjazdu.','The slide count is the shortest distance to the exit.');
   text('atInfo',note)
 }
 async function fileMeta(map,signal){
   const name='manifest.json';
   if(map){
     const f=map.get(name);if(!f||f.size>3000000)throw Error('INDEX');
     return JSON.parse(await f.text())
   }
   const r=await fetch('./plansze/'+name,{cache:'no-cache',signal});
   if(!r.ok)throw Error('INDEX');return r.json()
 }
 async function install(map=null){
   stopRequest();message();const ticket=seq;
   controller=new AbortController();
   try{
     const meta=AtlasCodec.validate(await fileMeta(map,controller.signal));
     if(ticket!==seq)return;
     if(map&&[...meta.parts,...Object.values(meta.levels||{})].some(p=>!map.has(p.file)))throw Error('MISSING');
     manifest=meta;local=map;cache.clear();bad=false;active=null;
     paint(true);
     if((map||!['#hard','#moves'].includes(location.hash))&&special==='demo'&&!editing&&!historyIds.length&&!worker&&!fetching)initial()
   }catch(e){
     if(ticket!==seq)return;
     bad=true;paint();
     if(map)message(T('Wskaż cały folder „plansze” zawierający pliki .json i .bin.','Choose the entire “plansze” folder containing all .json and .bin files.'))
   }finally{if(ticket===seq)controller=null}
 }
 async function read(p,signal){
   if(cache.has(p.file))return cache.get(p.file);
   let data;
   if(local){
     const f=local.get(p.file);
     if(!f||f.size!==p.bytes)throw Error('FILE');
     data=await f.arrayBuffer()
   }else{
     const r=await fetch('./plansze/'+p.file,{signal});
     if(!r.ok)throw Error('FETCH');
     data=await r.arrayBuffer()
   }
   if(signal.aborted)throw Error('ABORT');
   const b=new Uint8Array(data);AtlasCodec.verify(b,p);
   if(cache.size>=4)cache.delete(cache.keys().next().value);
   cache.set(p.file,b);return b
 }
 let firstTime=true;
 function initial(){
   if(firstTime&&manifest&&!$('cars').hidden&&!editing&&!historyIds.length&&special==='demo'&&!['#hard','#moves'].includes(location.hash)){
     firstTime=false;
     if(maximum())open(1)
   }
 }
 function changeSize(size){
   firstTime=false;
   if(!manifest?.totals[size])preset(size);
   else open(1,size)
 }
 async function locate(size,d,i,signal){
   const item=manifest.levels?.[size+'-'+d];
   if(item&&item.file==='poziom-'+size+'-'+String(d).padStart(2,'0')+'.json'){
     const encoded=await read(item,signal);
     const layer=JSON.parse(new TextDecoder().decode(encoded));
     if(layer.format!=='vislab.layer/1'||layer.n!==size||layer.moves!==d||layer.total!==manifest.totals[size][d])throw Error('DISTANCE');
     const ranges=layer.blocks;
     let lo=0,hi=ranges.length;
     while(lo<hi){const mid=(lo+hi)>>1;if(ranges[mid][1]<i)lo=mid+1;else hi=mid}
     const [a,z,name]=ranges[lo];
     const part=manifest.parts.find(p=>p.file===name);
     if(!part||part.n!==size||i<a||i>z||z-a+1!==AtlasCodec.weight(part,d))throw Error('RANGE');
     return {part,k:i-a+1}
   }
   for(const p of manifest.parts){
     if(p.n!==size)continue;
     const w=AtlasCodec.weight(p,d);
     if(i<=w)return {part:p,k:i};
     i-=w
   }
   throw Error('NO_PART')
 }
 async function open(i,target=null){
   if(waiting||editing||!manifest)return;
   const prevSize=n,size=target||n,d=target?Math.min(...Object.keys(manifest.totals[size]).map(Number)):currentD(),max=manifest.totals[size][d];
   if(!Number.isSafeInteger(i)||i<1||i>max){message(T('Podaj numer od 1 do ','Enter a number from 1 to ')+fmt(max)+'.');box.focus();return}
   stop();stopRequest();message();box.value=i;
   const ticket=seq;
   controller=new AbortController();const signal=controller.signal;
   waiting=true;refresh();
   try{
     const {part,k}=await locate(size,d,i,signal);
     if(ticket!==seq)return;
     const buf=await read(part,signal);
     if(ticket!==seq)return;
     const rec=AtlasCodec.lookup(buf,part,d,k),first=Positions.unrank(size,rec.rank);
     const level={n:size,d,i,rank:rec.rank,ordinal:rec.ordinal,layer:rec.layer,m:part.m};
     const full=size===6?manifest.graphs?.[String(rec.rank)]:null;
     let direct=null;
     if(full&&full.file==='g6-'+rec.rank+'.graph'){
       try{
         const raw=await read(full,signal);
         direct=AtlasCodec.graph(raw,full,first)
       }catch(e){if(signal.aborted)return}
     }
     if(ticket!==seq||n!==prevSize||editing)return;
     if(size===n)moves.value=String(d);
     waiting=false;controller=null;refresh();
     loadData(size,first,null,'atlas',0,false,level,null,direct)
   }catch(err){
     if(ticket!==seq)return;
     bad=true;paint();
     message(T('Nie udało się odczytać danych. Sprawdź folder „plansze” lub spróbuj ponownie.','Could not read the data. Check the “plansze” folder or try again.'))
   }finally{if(ticket===seq){waiting=false;controller=null;refresh()}}
 }
 function choose(g,l){
   if(!l||l.n!==g.n||g.dist[0]!==l.m)throw Error('DISTANCE');
   let id=-1;
   if(l.layer==null)id=0;
   else{
     let seen=0;
     for(let i=0,end=g.roots[1]??g.dist.length;i<end;i++)if(g.dist[i]===l.d){
       if(++seen===l.ordinal)id=i
     }
     if(seen!==l.layer)throw Error('HISTOGRAM')
   }
   if(id<0||g.dist[id]!==l.d)throw Error('ORDINAL');
   return id
 }
 function loaded(g,l){
   active=l?{...l,size:g.roots[1]??g.dist.length,edges:(g.roots[1]?g.offsets[g.roots[1]]:g.neighbors.length)/2,direct:!!g.fromAtlas}:null
 }
 function cancel(){if(waiting){stopRequest();refresh()}}
 function draw(){
   const max=maximum();if(!max)return;
   const a=new Uint32Array(2),r=2**48,limit=r-r%max;
   let v;
   do{crypto.getRandomValues(a);v=(a[0]&65535)*2**32+a[1]}while(v>=limit);
   open(v%max+1)
 }
 moves.onchange=()=>{box.value=1;message();refresh()};
 box.oninput=()=>{message();refresh()};
 box.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();open(index())}};
 action.onclick=()=>open(index());
 $('atNext').onclick=()=>open(index()+1);$('atPrev').onclick=()=>open(index()-1);
 $('atDraw').onclick=draw;
 $('atFolder').onclick=()=>folder.click();
 folder.onchange=()=>{
   const entries=[...folder.files];folder.value='';
   if(entries.length)install(new Map(entries.map(f=>[f.name,f])))
 };
 function init(){
   const narrow=matchMedia('(max-width:760px)');
   function controls(){
     const small=narrow.matches,target=small?$('moreControls'):$('cars').querySelector('.topbar');
     for(const id of ['preset','shuffle','catalogNumber','edit','load'])target.append($(id));
     $('moreControls').hidden=!small
   }
   controls();if(narrow.addEventListener)narrow.addEventListener('change',controls);else narrow.addListener(controls);
   paint();if(location.protocol!=='file:')install()}
 return {init,paint,choose,loaded,cancel,changeSize,initial}
})();
const levelKey=a=>boardKey(a.n,a.state);
const moveCount=m=>m==null?T('Do sprawdzenia','Unchecked'):m<0?T('Bez wyjazdu','No exit'):count(m,'ruch|ruchy|ruchów','slide');
let far=-1,activeLevel=null;
const hardestLevel=()=>levels.reduce((a,b)=>b.moves>0&&(!a||b.moves>a.moves)?b:a,null);
function levelControls(){
 const menu=$('levelChoice'),top=hardestLevel();
 const here=levels.filter(a=>a.n===n);
 menu.replaceChildren(new Option(T('Wybierz zadanie','Choose a challenge')+' · '+here.length,''));
 $('drawChallenge').disabled=editing||here.length<2;
 $('drawChallenge').title=T('Losuj wyzwanie dla rozmiaru ','Random challenge for ')+n+' × '+n;
 $('levelnav').hidden=!levels.length;
 $('nextLevel').title=T('Następne zadanie','Next challenge');
 $('nextLevel').setAttribute('aria-label',$('nextLevel').title);
 let group=null,prev=0;
 levels.forEach((v,i)=>{
   if(v.n!==n)return;
   if(!group||v.moves!==prev){prev=v.moves;group=document.createElement('optgroup');group.label=moveCount(prev);menu.append(group)}
   const label=v.n+' × '+v.n+' · '+moveCount(v.moves)+' · #'+(i+1);
   const item=new Option(label,''+i);item.selected=v===activeLevel;group.append(item)
 });
 $('hardest').replaceChildren(T('Najtrudniejsza','Hardest'));
 if(top){const b=document.createElement('b');b.textContent=top.n+' × '+top.n+' · '+moveCount(top.moves);$('hardest').append(b)}
 $('hardest').disabled=editing||!top;
 menu.disabled=$('nextLevel').disabled=editing||!here.length;
 $('getLevels').disabled=editing||(!levels.length&&!hasFile);
 $('addLevel').disabled=editing||!D;
 $('unsaved').hidden=!dirty;
 $('catalogueHelp').hidden=hasFile;
 text('fileStatus',location.protocol==='file:'?
 T('Po otwarciu z dysku wybierz autka-poziomy.json, aby wczytać zestaw zadań.','When opening from disk, choose autka-poziomy.json to load the challenges.'):
 T('Nie udało się wczytać autka-poziomy.json. Sprawdź plik lub wczytaj go ręcznie.','Cannot load autka-poziomy.json. Check the file or import it manually.'));
}
function openLevel(a){
 if(!a)return;
 loadData(a.n,a.state,null,'level',0,comparison,a)
}
$('levelChoice').onchange=e=>{if(e.target.value!=='')openLevel(levels[+e.target.value]);else levelControls()};
$('nextLevel').onclick=()=>{
 const here=levels.filter(v=>v.n===n);
 openLevel(here[(here.indexOf(activeLevel)+1)%here.length])
};
$('drawChallenge').onclick=()=>{
 const here=levels.filter(v=>v.n===n&&v!==activeLevel);
 openLevel(here[Math.floor(Math.random()*here.length)])
};
$('hardest').onclick=()=>openLevel(hardestLevel());
$('openBank').onclick=()=>$('file').click();
$('farStart').onclick=()=>{if(far>=0)setStart(far)};
$('addLevel').onclick=()=>{
 if(!D||editing)return;
 const item={n,state:D.states[sel].slice(),moves:D.dist[sel]},key=levelKey(item);
 if(levels.some(a=>levelKey(a)===key)){notice(T('Ta plansza jest już w zestawie.','This board is already in the set.'));return}
 if(levels.length>=10000){notice(T('Zestaw ma już 10 000 plansz.','The set already contains 10,000 boards.'));return}
 stop();notice();levels.push(item);levels.sort(sortLevels);dirty=true;
 levelControls();render()
};
$('getLevels').onclick=()=>{
 const body='{"format":"vislab.cars/1",\n "examples":'+JSON.stringify(presets)+',\n "levels":[\n  '+levels.map(v=>JSON.stringify(v)).join(',\n  ')+'\n ]\n}\n';
 const url=URL.createObjectURL(new Blob([body],{type:'application/json'})),a=document.createElement('a');
 a.href=url;a.download=FILE;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
 dirty=false;levelControls();notice(T('Po pobraniu zastąp plik autka-poziomy.json w katalogu gry, aby udostępnić zestaw.','Once downloaded, replace autka-poziomy.json in the game folder to publish the set.'))
};
function installPack(data){
 const incoming=readPack(data),first=incoming.levels.reduce((a,b)=>a==null||(b.moves??-2)>(a.moves??-2)?b:a,null);
 // Preserve additions in this session if a second collection is imported.
 if(hasFile||dirty){
   const keys=new Set(incoming.levels.map(levelKey));
   const extras=levels.filter(a=>!keys.has(levelKey(a)));
   if(extras.length+incoming.levels.length>10000)throw Error('LIMIT');
   incoming.levels.push(...extras);incoming.levels.sort(sortLevels)
 }
 const pending=dirty;setPack(incoming);dirty=pending;activeLevel=null;sliders();
 if(first)openLevel(first);else preset(5);
}
function job(ns,first,second,comp,example){
 if(ns===6)return Engine.compactJob(first,second,comp,example);
 const d=Engine.solve(ns,[first]);
 if(!comp)return d;
 const cls=+(d.dist[0]<0);
 let g=second?Engine.solve(ns,[second]):null;
 if(!g||+(g.dist[0]<0)===cls)g=Engine.solve(ns,[example[1-cls]]);
 const l=d.states.length,k=d.neighbors.length;
 if(l+g.states.length>700000)throw RangeError('STATE_LIMIT');
 const offsets=new Uint32Array(l+g.states.length+1),neighbors=new Uint32Array(k+g.neighbors.length);
 offsets.set(d.offsets);neighbors.set(d.neighbors);
 for(let i=1;i<g.offsets.length;i++)offsets[l+i]=k+g.offsets[i];
 for(let i=0;i<g.neighbors.length;i++)neighbors[k+i]=l+g.neighbors[i];
 return {n:ns,states:d.states.concat(g.states),dist:d.dist.concat(g.dist),roots:[0,l],offsets,neighbors,edgeCount:neighbors.length/2}
}
function stopJob(){
 if(fetching){fetching.abort();fetching=null}
 if(worker)worker.terminate();worker=null;
 if(workerURL)URL.revokeObjectURL(workerURL);workerURL=null;$('busy').hidden=true
}
function loadData(ns,first,second=null,kind='mine',index=0,comp=comparison,level=null,fileSource=null,direct=null){
 CarAtlas.cancel();stopJob();setPick(false);notice();
 const args=[ns,first,second,comp&&(!playing||!!transfer),example(ns,kind==='file'?0:index)||example(ns,0)];
 function fail(error){
  transfer=null;stopJob();sliders();
  notice(String(error).includes('STATE_LIMIT')?
  T('Przekroczono limit 700 000 stanów. Nie określono wyniku. Spróbuj wyłączyć porównanie.','Over 700,000 states. No classification made. Try turning off comparison.'):
  T('Nie udało się policzyć grafu. Sprawdź ułożenie aut.','Cannot compute the graph. Check the positions.'))
 }
 function done(d){
  let selected=0;
  if(kind==='atlas'){
   try{selected=CarAtlas.choose(d,level)}catch(e){fail(e);return}
  }
  stopJob();endEdit();n=ns;special=kind;bank=index;comparison=comp;classChoice=+(d.dist[0]<0);
  custom=[first,second];D=d;D.views=new Map();features=Engine.placements(n);origin=sel=pin=selected;focus=-1;historyIds=[];pinDistances=null;hover=null;
  goalCount=0;far=-1;
  for(let i=0;i<d.dist.length;i++){
    if(d.dist[i]===0)goalCount++;
    if(d.dist[i]>0&&(far===-1||d.dist[i]>d.dist[far]))far=i
  }
  if(d.next)far=d.maxId;
  if(transfer)restoreGraph(d);
  activeLevel=kind==='level'?level:null;
  if(activeLevel&&activeLevel.moves!==D.dist[0]){
    const stale=activeLevel.moves!=null;
    activeLevel.moves=D.dist[0];levels.sort(sortLevels);dirty=true;
    if(stale)notice(T('Skorygowano liczbę ruchów w zestawie zgodnie z obliczeniami.','The move count in the set was corrected using the computed distance.'))
  }
  if(kind==='atlas')activeLevel=level;
  CarAtlas.loaded(d,kind==='atlas'?level:null);
  if(kind==='file'){
    if(fileSource){imported=fileSource;importIndex=index}
  }else imported=null;
  if(playing){V=null;G=null;A=null}
  sliders();if(!playing)updateWindow();render()
 }
 function local(){
  let d;try{d=Engine.expand(job(...args))}catch(e){fail(e);return}done(d)
 }
 if(direct&&!comp){done(direct);return}
 if(playing&&!transfer&&kind==='level'&&hosted.has(boardKey(ns,first))&&hasTables){
   const request=new AbortController();fetching=request;
   $('busy').hidden=false;
   const timeout=setTimeout(()=>{if(fetching===request)request.abort()},4000);
   fetch('./'+Distances.path(ns,first),{signal:request.signal}).then(response=>{
     if(!response.ok)throw Error('NO_TABLE');return response.json()
   }).then(obj=>{
     const lookup=Distances.read(ns,first,obj);
     if(level.moves!=null&&lookup(first)!==level.moves)throw Error('DISTANCE');
     return tableGame(ns,first,lookup)
   }).then(d=>{
     if(fetching===request)done(d)
   },()=>{
     if(fetching===request){fetching=null;compute()}
   }).finally(()=>clearTimeout(timeout));
   return
 }
 compute();
 function compute(){
 // Only the chosen large example is expanded, away from the UI thread.
 if(ns<6||kind==='random'){local();return}
 $('busy').hidden=false;
 try{
  const code=createCarEngine.toString()+'\nconst Engine=createCarEngine();\n'+job.toString()+
    '\nonmessage=e=>{try{const d=job(...e.data);postMessage({d},Engine.transfers(d))}catch(e){postMessage({error:e.message})}}';
  workerURL=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
  const w=new Worker(workerURL);worker=w;
  w.onmessage=e=>{if(worker===w)e.data.error?fail(e.data.error):done(Engine.expand(e.data.d))};
  w.onerror=e=>{e.preventDefault();if(worker===w){stopJob();local()}};
  w.postMessage(args)
 }catch(e){stopJob();local()}
}
}
// Update just the vehicle that moved. Keeping the rest of the SVG is
// particularly helpful for slower devices and after a finger drag.
let previousBoard=null;
function vehicleTransform(j){
 const [r,c,o]=features[j],v=o==='V';
 return 'translate('+(c*50+3.5+(v?43:0))+' '+(r*50+3.5)+')'+(v?' rotate(90)':'')
}
function vehicleLabel(j){
 const [r,c,o,l]=features[j];
 return (j>=features.length-n+1?T('Czerwone auto','Red car'):o+l)+' ('+(r+1)+', '+(c+1)+')'
}
function reuseVehicle(s){
 const old=previousBoard;
 previousBoard=playing&&!editing?{s,n,en}:null;
 if(!previousBoard||!old||old.n!==n||old.en!==en||old.s.length!==s.length)return false;
 const a=old.s.filter(x=>!s.includes(x)),b=s.filter(x=>!old.s.includes(x));
 if(!a.length){
   // A released or cancelled drag might still have a temporary translation.
   for(const g of $('board').querySelectorAll('[data-bit]')){
     g.setAttribute('transform',vehicleTransform(+g.dataset.bit));g.style.cursor=''
   }
   return true
 }
 if(a.length!==1||b.length!==1)return false;
 const i=a[0],j=b[0],f=features[i],t=features[j],target=features.length-n+1;
 if(f[2]!==t[2]||f[3]!==t[3]||(i>=target)!==(j>=target))return false;
 const node=$('board').querySelector('[data-bit="'+i+'"]');if(!node)return false;
 node.dataset.bit=j;node.setAttribute('transform',vehicleTransform(j));
 node.style.cursor='';node.querySelector('title').textContent=vehicleLabel(j);
 return true
}
function drawBoard(){
 let s=editing?draft:D.states[sel],side=n*50;
 if(reuseVehicle(s))return;
 let a='<svg role="img" aria-label="'+T('Plansza','Board')+' '+n+' × '+n+'" viewBox="-21 -21 '+(side+37)+' '+(side+29)+'"><rect fill="#dfe8ec" stroke="#b5c5ce" stroke-width="2" x="-4" y="-4" width="'+(side+8)+'" height="'+(side+8)+'" rx="11"/>';
 for(let r=0;r<n;r++)for(let c=0;c<n;c++)a+='<rect x="'+(c*50+1)+'" y="'+(r*50+1)+'" width="48" height="48" rx="4" fill="'+(r===2?'#fff5ed':'#f6fafb')+'"/>';
 a+='<path d="M'+(side-1)+' 102h10v46h-10" fill="#fff5ed"/><path d="M'+(side+4)+' 116l8 9-8 9" fill="none" stroke="#d33e30" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
 for(let i=0;i<n;i++)a+='<g font-size="9" fill="#445f68" font-family="system-ui" text-anchor="middle" pointer-events="none"><text x="'+(i*50+25)+'" y="-9">'+String.fromCharCode(65+i)+'</text><text x="-13" y="'+(i*50+28)+'">'+(i+1)+'</text></g>';
 let k=0;
 for(let j of s){
 let [r,c,o,l]=features[j],red=j>=features.length-n+1,w=l*50-7,vert=o==='V',hue=red?'#ed4e3d':l===3?'#367789':vert?'#577f96':'#839ca8';
 let name=(red?T('Czerwone auto','Red car'):o+l)+' ('+(r+1)+', '+(c+1)+')';
 a+='<g data-bit="'+j+'" transform="translate('+(c*50+3.5+(vert?43:0))+' '+(r*50+3.5)+')'+(vert?' rotate(90)':'')+'"><title>'+name+'</title>';
 for(let x of [11,w-25])for(let y of [0,37])a+='<rect x="'+x+'" y="'+y+'" width="15" height="6" rx="2.5" fill="#223f53"/>';
 a+='<rect x="0" y="3" width="'+w+'" height="38" rx="9" fill="#112f42"/><rect x="0" y="2" width="'+w+'" height="37" rx="9" fill="'+hue+'"/><path d="M6 6h'+(w-12)+'" stroke="#ffffff55" stroke-width="2"/>';
 if(l===2) a+='<path d="M13 9L22 11V31L13 33Q10 22 13 9ZM'+(w-25)+' 9l12 2q4 10 0 20l-12 2q3-12 0-24" fill="'+(red?'#802d34':'#24485b')+'"/><rect x="26" y="9" rx="5" width="38" height="24" fill="#ffffff1e"/>';
 else a+='<rect x="5" y="6" height="29" width="'+(w-43)+'" rx="5" fill="#ffffff22" stroke="#e8ffff4d"/><path d="M'+(w-23)+' 8l12 3q4 11 0 20l-12 2z" fill="#17394d"/><path d="M'+(w-35)+' 3v35" stroke="#245469" stroke-width="2"/>';
 for(let y of [9,26])a+='<rect x="'+(w-4)+'" y="'+y+'" width="3" height="7" rx="1.5" fill="#fff4b7"/>';
 if(red)a+='<path d="M39 14L51 21 39 28Z" fill="white"/>';
 a+='</g>';k++;
 }
 html('board',a+'</svg>');
}
let dragCar=null;
function boardPoint(e){
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform($('board').firstElementChild.getScreenCTM().inverse());
 return [p.x,p.y]
}
function editUI(){
 const tools=$('palette');tools.replaceChildren();
 for(const t of palette){
   const b=kb(({H2:'↔ 2',H3:'↔ 3',V2:'↕ 2',V3:'↕ 3',R:T('Cel','Target'),X:T('Usuń','Erase')})[t],()=>{brush=t;editUI()});
   b.setAttribute('aria-pressed',t===brush);if(t==='R'&&brush!=='R')b.style.color='#bc362c';
   tools.append(b)
 }
 text('stateNum',n+' × '+n);
 text('status',T('Edycja · ','Editing · ')+count(draft.length,'pojazd|pojazdy|pojazdów','vehicle'));
 text('edithelp',brush==='X'?T('Kliknij pojazd, aby go usunąć. Czerwone auto musi zostać.','Click to erase a vehicle. The target must remain.'):brush==='R'?T('Kliknij lewe pole czerwonego auta w trzecim wierszu.','Click the left cell of the target in row three.'):T('Kliknij lewe lub górne pole nowego auta. Strzałka i liczba oznaczają kierunek i długość.','Click the left or top cell of a new vehicle. Arrow and number indicate axis and length.'))
}
function beginEdit(){
 CarAtlas.cancel();
 stop();notice();setPick(false);editing=true;draft=D.states[sel].slice();brush='H2';
 $('work').classList.add('editing');$('acting').hidden=true;$('editor').hidden=false;
 for(let el of [$('left'),document.querySelector('.right'),$('dataCSV'),$('groupCSV'),$('crossCSV'),$('pin')])el.inert=true;
 sliders();drawBoard();editUI()
}
function endEdit(){
 editing=false;$('work').classList.remove('editing');$('acting').hidden=false;$('editor').hidden=true;
 for(let el of [$('left'),document.querySelector('.right'),$('dataCSV'),$('groupCSV'),$('crossCSV'),$('pin')])el.inert=false
}
function editCell(x,y){
 let c=Math.floor(x/50),r=Math.floor(y/50),next=draft.slice();
 if(c<0||c>=n||r<0||r>=n)return;
 const target0=features.length-n+1;
 if(brush==='X'){
   next=next.filter(i=>{
    let [a,b,o,l]=features[i];return i>=target0||!(o==='H'?a===r&&b<=c&&c<b+l:b===c&&a<=r&&r<a+l)
   })
 }else{
   const red=brush==='R',bit=features.findIndex(([a,b,o,l],i)=>a===r&&b===c&&(red?i>=target0:i<target0&&o+l===brush));
   if(bit<0){text('edithelp',red?T('Cel ma długość 2 i należy do trzeciego wiersza.','The target occupies two cells in row three.'):T('Auto wystawałoby poza planszę.','Vehicle would cross the board boundary.'));return}
   if(red)next=next.filter(i=>i<target0);next.push(bit)
 }
 try{Engine.moves(n,next)}catch(e){text('edithelp',T('Pola są zajęte. Użyj „Usuń” lub wybierz inne miejsce.','Cells are occupied. Use Erase or choose another location.'));return}
 draft=next.sort((a,b)=>a-b);drawBoard();editUI()
}
$('board').onpointerdown=e=>{
 if(e.button!==0||dragCar||!D)return;
 let p=boardPoint(e);
 if(editing){editCell(...p);return}
 const piece=e.target.closest('[data-bit]');if(!piece||D.dist[sel]===0)return;
 stop();text('play',T('Trasa ▶','Path ▶'));const a=+piece.dataset.bit;
 let [r,c,o]=features[a],coords=o==='H'?0:1,targets=new Map([[0,sel]]);
 for(let j of nbrs(sel))if(!D.states[j].includes(a)){
   let b=D.states[j].find(i=>!D.states[sel].includes(i)),[row,col]=features[b];
   targets.set(row+col-r-c,j)
 }
 if(targets.size===1){text('instruction',T('To auto jest zablokowane.','This vehicle is blocked.'));return}
 $('board').setPointerCapture(e.pointerId);
 dragCar={piece,axis:coords,from:p[coords],targets,delta:0,tx:piece.getAttribute('transform'),id:e.pointerId};
 piece.parentNode.append(piece);piece.style.cursor='grabbing';e.preventDefault()
};
function movePiece(e){
 let g=dragCar;if(!g||e.pointerId!==g.id)return;
 let z=(boardPoint(e)[g.axis]-g.from)/50;
 g.delta=Math.max(Math.min(...g.targets.keys()),Math.min(Math.max(...g.targets.keys()),z));
 let pos=g.delta*50;
 g.piece.setAttribute('transform','translate('+(g.axis?0:pos)+' '+(g.axis?pos:0)+') '+g.tx);
 let i=g.targets.get(Math.round(g.delta));
 if(!playing)hover={id:'graph',i:G.of.get(i)};
 text('instruction',(playing?'':idtext(i)+' · ')+msg(i));if(!playing)draw()
}
$('board').onpointermove=movePiece;
$('board').onpointerup=e=>{
 if(!dragCar||dragCar.id!==e.pointerId)return;movePiece(e);
 const target=dragCar.targets.get(Math.round(dragCar.delta));
 dragCar=null;hover=null;select(target)
};
$('board').onpointercancel=$('board').onlostpointercapture=e=>{
 if(dragCar&&dragCar.id===e.pointerId){dragCar=null;hover=null;render()}
};
$('edit').onclick=beginEdit;
$('cancel').onclick=()=>{endEdit();sliders();render()};
$('wipe').onclick=()=>{draft=[features.length-n+1];brush='H2';drawBoard();editUI()};
$('exportdraft').onclick=()=>download(JSON.stringify({n,states:[draft]}),'start.json','application/json');
$('build').onclick=()=>loadData(n,draft);
$('sizes').onclick=e=>{if(e.target.dataset.n)CarAtlas.changeSize(+e.target.dataset.n)};
$('preset').onchange=e=>preset(n,e.target.value);
$('shuffle').onclick=()=>{
 let pool;
 try{pool=standardPool(n)}catch(err){notice(T('Sprawdź pary w polu examples. Każda powinna mieć dwie małe plansze przeciwnych klas.','Check examples. Each pair should contain two small boards of opposite classes.'));return}
 const t=new Uint32Array(1);
 do{crypto.getRandomValues(t)}while(t[0]>=2**32-2**32%pool.length);
 const {state,id,j}=pool[t[0]%pool.length];
 loadData(n,state,example(n,id)[1-j],'random',id)
};
$('compare').onchange=e=>loadData(n,custom[0],custom[1],special,bank,e.target.checked,activeLevel);
$('abort').onclick=()=>{transfer=null;stopJob();sliders();if(!D)preset(5)};
$('views').onclick=e=>{if(e.target.dataset.mode){mode=e.target.dataset.mode;project();render()}};
$('path').onchange=e=>{showpath=e.target.checked;draw()};
$('play').onclick=travel;$('hint').onclick=()=>step();
$('undo').onclick=()=>{if(historyIds.length){let i=historyIds.pop();const track=historyIds.slice();select(i);historyIds=track;render()}};
$('reset').onclick=()=>{select(origin);historyIds=[];render()};
$('setstart').onclick=()=>setStart(sel);
$('pin').onclick=()=>{pin=sel;pinDistances=null;vectorInfo()};
$('save').onclick=()=>download(JSON.stringify({n,states:[D.states[sel]]}),'n'+n+'_start.json','application/json');
$('load').onclick=()=>$('file').click();
function loadImport(i,src=imported){
 const s=src.states;
 loadData(src.n,s[i],s.length===2?s[1-i]:null,'file',i,comparison,null,src)
}
function consumeJSON(raw){
 try{
   if(raw.length>2000000)throw Error('SIZE');
   const v=JSON.parse(raw);
   if(v.format==='vislab.cars/1'){installPack(v);$('pastebox').hidden=true;return}
   // Legacy graph files supply a seed only. Discard external edges and distances.
   let states=v.state?[v.state]:v.states;
   if(!Array.isArray(states)||states.length<1||states.length>10000)throw Error('SIZE');
   if(v.offsets)states=[states[v.roots?.[0]??0]];
   const src={n:v.n,states:states.map(s=>checked(v.n,s))};
   loadImport(0,src);$('pastebox').hidden=true
 }catch(err){
   notice(T('Sprawdź JSON. Wczytaj zestaw albo podaj n od 3 do 6 i states z listami pozycji. Auta nie mogą na siebie nachodzić. Limit 10 000 plansz i 2 MB.','Check JSON. Import a set or provide n from 3 to 6 and states with lists of positions. Vehicles must not overlap. Limit 10,000 boards and 2 MB.'))
 }
}
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 try{consumeJSON(file.size>2000000?'':await file.text())}catch{consumeJSON('')}
};
$('book').onclick=()=>getBook('../../generators/cars/Autka_generator.ipynb');
$('paste').onclick=()=>{$('pastebox').hidden=!$('pastebox').hidden;if(!$('pastebox').hidden)$('jsoninput').focus()};
$('submittext').onclick=()=>{
 const raw=$('jsoninput').value;
 consumeJSON(raw);
 if($('pastebox').hidden){
   if($('busy').hidden)LabShell.setMode('explore');
   else {showBoard(false);LabShell.sync('explore')}
 }
 window.scrollTo(0,0)
};
$('importpick').onchange=e=>loadImport(+e.target.value);
$('clearimport').onclick=()=>{imported=null;if(special==='file')special='mine';sliders()};
$('edgesCSV').onclick=()=>{
 const rows=['source,target'],id=i=>i===G.goal?'GOAL':G.members[i][0]+1;
 for(let [a,b] of G.edges)rows.push(id(a)+','+id(b));
 download(rows.join('\n'),'n'+n+'_graph.csv')
};
$('dataCSV').onclick=()=>{
 const rows=['state,graph_node,solvable,slides,PC1,PC2,'+features.map(([r,c,o,l],i)=>(i>=features.length-n+1?'R':o)+l+'_'+r+'_'+c).join(',')];
 for(let i of V.ids)rows.push([i+1,D.dist[i]===0?'GOAL':i+1,+win(i),D.dist[i],...V.pca.xy[V.index.get(i)],...vector(D.states[i])].join(','));
 download(rows.join('\n'),'n'+n+'_points.csv')
};
$('groupCSV').onclick=()=>{
 const rows=['node,state,solvable,centroid_state,center,rank_low,rank_high,slides_to_goal'];
 A.members.forEach((g,j)=>{const rep=Maps.centroid(D.states,g);g.forEach(i=>rows.push([j+1,i+1,+win(i),rep+1,A.centers?A.centers[j]+1:A.parts?.[j]!=null?A.parts[j]+1:'',...(A.bounds?A.bounds[j]:['','']),D.dist[i]].join(',')))});
 download(rows.join('\n'),'n'+n+'_'+(A.compressed?'quotient_eps'+radius:mode)+'.csv')
};

function draw(){
 if(playing||!G||!A||editing)return;
 const over=hover?.id==='graph'?G:hover?.id==='viz'?A:null;
 const hits=over?.members[hover.i];
 const linkset=hits?new Set(hits):mode!=='pca'&&focus>=0?new Set(A.members[focus]):null;
 for(const id of ['graph','viz'])paint(id,linkset)
}
// Relax screen collisions without changing ball membership or graph edges.
function spaced(g,w,h,base){
  let key=w+'|'+h;
  if(g.cache?.key===key)return g.cache.xy;
  const xy=g.xy.map(([u,v])=>[u*w,v*h]),mm=Math.max(...g.members.map(m=>m.length));
  let r=g.members.map(m=>3+base*Math.sqrt(m.length/mm)),n=xy.length;
  for(let k=0;k<(n>360?7:60);k++){
    let overlap=0;
    for(let i=0;i<n;i++){
      for(let j=0;j<i;j++){
        let dx=xy[i][0]-xy[j][0],dy=xy[i][1]-xy[j][1],q=r[i]+r[j]+(n<90?6:2);
        if(dx*dx+dy*dy>=q*q)continue;
        if(!dx&&!dy){dx=.01*Math.cos(i);dy=.01*Math.sin(i)}
        const d=Math.hypot(dx,dy),f=(q-d)*.52/d;
        overlap=Math.max(overlap,q-d);
        xy[i][0]+=dx*f;xy[j][0]-=dx*f;xy[i][1]+=dy*f;xy[j][1]-=dy*f
      }
    }
    for(const v of xy){v[0]=Math.max(0,Math.min(w,v[0]));v[1]=Math.max(0,Math.min(h,v[1]))}
    if(g.bands)xy.forEach((v,i)=>{
      const gap=Math.min(h*.18,r[i]+6);
      v[1]=g.bands[i]?Math.min(v[1],h*.5-gap):Math.max(v[1],h*.5+gap)
    });
    if(overlap<.05)break
  }
  g.cache={key,xy:xy.map(([x,y])=>[x/w,y/h])};return g.cache.xy
}
function paint(id,linked){
 const left=id==='graph',g=left?G:A,cv=$(id),ch=charts[id],c=cv.getContext('2d'),
 w=cv.clientWidth,h=cv.clientHeight,pr=Math.min(2,window.devicePixelRatio||1);
 if(!w||!h)return;
 const hw=Math.round(w*pr),hh=Math.round(h*pr);if(cv.width!==hw||cv.height!==hh){cv.width=hw;cv.height=hh}
 c.setTransform(pr,0,0,pr,0,0);c.clearRect(0,0,w,h);
 const cluster=!left&&mode!=='pca',isPCA=!left&&mode==='pca',isMap=!left&&mode==='mapper',
 N=g.members.length,pad=left?34:cluster?33:26;
 const x0=w/2+ch.x,y0=(h-14)/2+ch.y,W=(w-2*pad)*ch.z,H=(h-91)*ch.z;
 const point=(x,y)=>[x0+(x-.5)*W,y0+(y-.5)*H];
 let xy=g.xy;
 const line=(a,b,color,width)=>{
  c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=color;c.lineWidth=width;c.stroke()
 };
 const label=(s,x,y,color,size=12,weight=500,align='left')=>{
  c.font=weight+' '+size+'px system-ui';c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(s,x,y)
 };
 const dot=(x,y,r,bg,fg,l=1)=>{
   c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(bg){c.fillStyle=bg;c.fill()}
   if(fg){c.strokeStyle=fg;c.lineWidth=l;c.stroke()}
 };
 if(left){
   for(const band of G.bands){
     let top=band.from===0?16:point(0,band.from)[1]+12;
     if(band.from!==0){let a=point(0,band.from)[1];line([14,a],[w-14,a],'#547b8880',1)}
     label(band.win?T('Z WYJAZDEM','SOLVABLE'):T('BEZ WYJAZDU','NO EXIT'),17,top,band.win?'#85e8c9':'#d0b5ff',11,700);
   }
 }else if(isPCA){
   const X=xy.map(a=>a[0]),Y=xy.map(a=>a[1]);
   const L=Math.min(...X),R=Math.max(...X),B=Math.min(...Y),U=Math.max(...Y);
   const ratio=Math.min(W/Math.max(1e-8,R-L),H/Math.max(1e-8,U-B));
   const pc=([x,y])=>[x0+ratio*(x-(L+R)/2),y0-ratio*(y-(B+U)/2)];
   xy=xy.map(pc);const [sx,sy]=pc([0,0]);
   line([15,sy],[w-15,sy],'#a9bec0',1);line([sx,15],[sx,h-38],'#a9bec0',1);
   label('PC1  '+perc(V.pca.variance[0]),w-15,Math.min(h-48,Math.max(18,sy-13)),'#526971',11,550,'right');
   label('PC2  '+perc(V.pca.variance[1]),Math.min(w-87,Math.max(12,sx+8)),18,'#526971',11,550)
 }
 if(!left&&g.bands){const split=point(0,.5)[1];line([14,split],[w-14,split],'#a2babd90',1)}
 if(!isPCA)xy=xy.map(p=>point(...p));
 if(isMap){
   for(const tag of [1,0]){
     let j=g.tags.indexOf(tag);if(j<0)continue;
     label((tag?T('Z WYJAZDEM','SOLVABLE'):T('BEZ WYJAZDU','NO EXIT'))+'   ·   '+g.tags.reduce((s,t)=>s+(t===tag),0),
       16,xy[j][1]-45,tag?'#08705e':'#754eae',11,700)
   }
 }
 const maxSize=cluster?Math.max(...g.members.map(m=>m.length)):1,active=left?G.of.get(sel):null;
 const trail=(left||g.compressed)&&showpath&&D.dist[sel]>0?Maps.route(D,sel).map(i=>g.of.get(i)).filter((v,j,a)=>!j||v!==a[j-1]):[];
 const tracking=new Set(trail),highlight=hover?.id===id?hover.i:-1;
 const base=cluster?Math.max(1.3,Math.min(17,Math.sqrt((w-2*pad)*(h-91)/N)*.31,isMap?(w-50)/Math.max(1,...[1,0].map(t=>g.tags.filter(x=>x===t).length))*.37:20)):N>800?2.45:N>400?3:N>170?3.9:N>70?4.6:5.7;
 if(cluster&&!isMap)xy=spaced(g,w-2*pad,h-91,base).map(p=>point(...p));
 const points=g.members.map((m,i)=>{
   let local=!cscope.mask||m.some(u=>cscope.mask[u]);
   let current=left?active===i:m.includes(sel),hot=highlight===i,
     marked=linked&&m.some(u=>linked.has(u)),v=m.reduce((s,j)=>s+win(j),0)/m.length;
   let r=(cluster?3+base*Math.sqrt(m.length/maxSize):base)*Math.min(1.7,Math.pow(ch.z,.24));
   if(g.goal===i)r=left?10:12;
   let fill=left?(v?'#6cdebf':'#c6a5ff'):v===1?'#008674':v===0?'#8659bd':'#4a7c9f';
   return {i,p:xy[i],r,fill,current,marked,hot,v,local}
 });
 if(!isPCA||lines){
  for(const [k,[i,j]] of g.edges.entries()){
   let a=points[i],b=points[j],hit=a.hot||b.hot||a.current||b.current;
   let both=a.marked&&b.marked;
   if(g.compressed&&cscope.mask&&!g.boundary[k].some(([u,v])=>cscope.mask[u]&&cscope.mask[v])){c.globalAlpha=.07;line(a.p,b.p,'#72939c',1.5);continue}
   c.globalAlpha=a.local&&b.local?1:.085;
   if(left&&Math.abs(a.p[0]-b.p[0])<.01&&Math.abs(a.p[1]-b.p[1])>20){
     c.beginPath();c.moveTo(...a.p);
     const bend=Math.min(35,Math.abs(a.p[1]-b.p[1])*.37)*(a.p[0]>w/2?-1:1);
     c.quadraticCurveTo(a.p[0]+bend,(a.p[1]+b.p[1])/2,...b.p);
     c.strokeStyle=hit?'#f0fcffb8':'#9bc7d15e';c.lineWidth=hit?1.8:1;c.stroke();continue
   }
   line(a.p,b.p,left?(hit?'#e4f6f8b8':both?'#a1f2eb9c':N>180?'#82b2c035':'#9bc7d15e'):cluster?(hit?'#255e6e':'#7d9ca59e'):'#74999e59',
     cluster?Math.min(4,1.3+Math.log(g.counts[k]+1)*.52):hit?1.9:.95)
  }
 }
 c.globalAlpha=1;
 for(let j=1;j<trail.length;j++){
  if(cscope.mask&&!points[trail[j]]?.local)break;
  const a=xy[trail[j-1]],b=xy[trail[j]];if(!a||!b)continue;
  line(a,b,left?'#102b39':'#fff',5.1);line(a,b,left?'#fff5cd':'#cf6026',2.45)
 }
 // Highlight actual traversed edges. A chart jump has no connecting line.
 if(left&&historyIds.length){
   c.save();c.setLineDash([4,3]);
   for(let k=0;k<historyIds.length;k++){
     const u=historyIds[k],v=historyIds[k+1]??sel;
     const a=G.of.get(u),b=G.of.get(v);
     if(a==null||b==null||a===b||D.dist[u]===0||!nbrs(u).includes(v))continue;
     if(cscope.mask&&(!cscope.mask[u]||!cscope.mask[v]))continue;
     line(xy[a],xy[b],'#ff9651',2.4)
   }
   c.restore()
 }
 const priority=o=>+o.hot+2*(o.marked?1:0)+4*tracking.has(o.i)+8*o.current+16*(o.i===g.goal);
 ch.points=points.slice().sort((a,b)=>priority(a)-priority(b));
 for(const o of ch.points){
  const [x,y]=o.p,r=o.r+(o.hot||o.current?1.4:0);
  if(x< -30||y< -30||x>w+30||y>h+30)continue;
  c.globalAlpha=!o.local&&!o.hot?.12:left&&linked&&!cscope.local&&!o.marked&&!o.current&&!o.hot&&!tracking.has(o.i)?.3:1;
  dot(x,y,r,o.fill,left?(o.hot||tracking.has(o.i)?'#fff':'#102f3c'):'#fff',o.hot?2:1);
  if(o.v>0&&o.v<1){
    c.beginPath();c.moveTo(x,y);c.arc(x,y,r-.6,-Math.PI/2,2*Math.PI*o.v-Math.PI/2);c.closePath();c.fillStyle='#008674';c.fill();
    c.beginPath();c.moveTo(x,y);c.arc(x,y,r-.6,2*Math.PI*o.v-Math.PI/2,Math.PI*1.5);c.closePath();c.fillStyle='#8659bd';c.fill()
  }
  if(o.i===g.goal){
    c.fillStyle=left?'#123742':'#fff';c.fillRect(x-4,y-6,1.8,12);c.beginPath();c.moveTo(x-3,y-6);c.lineTo(x+6,y-2.5);c.lineTo(x-3,y+1);c.fill();
    label(T('CEL','GOAL'),x,y+25,left?'#c7ffef':'#006455',10,750,'center')
  }
  if(o.current){dot(x,y,r+3.4,null,left?'#102e3a':'white',5);dot(x,y,r+3.4,null,left?'#ffad72':'#cf4d21',2.5)}
  else if(o.hot||o.marked&&!cluster){dot(x,y,r+1.6,null,left?'#fff':'#174655',1.45)}
  if(cluster&&o.i===focus)dot(x,y,r+7,null,'#ec8b5a',1.2);
  if(cluster&&o.i!==g.goal){
    if(r>=10||g.compressed&&r>=7&&o.i<99)label(''+(g.compressed?o.i+1:g.members[o.i].length),x,y,'#fff',r>14?11:9,700,'center');
    if(!g.compressed&&g.members[o.i].some(i=>D.dist[i]===0)){
      const bx=x+.78*r,by=y-.78*r;
      dot(bx,by,7,'#ffcb71','#fff',1.3);c.fillStyle='#46330e';c.fillRect(bx-2.6,by-4.1,1.3,8.2);
      c.beginPath();c.moveTo(bx-2,by-4);c.lineTo(bx+4,by-2);c.lineTo(bx-2,by+.7);c.fill()
    }
   }
 }
 c.globalAlpha=1;
 if(isPCA||cluster){
   const chips=[[T('Z wyjazdem','Solvable'),'#008674'],[T('Bez wyjazdu','No exit'),'#8659bd']];
   let x=19;for(let [s,bg] of chips){dot(x,h-22,4.6,bg);label(s,x+9,h-22,'#476169',11,500);x+=c.measureText(s).width+29}
 }else label(T('Przesuwaj i powiększaj','Pan and zoom'),16,h-22,'#bcd3dc',11)
}
function zoom(id,f,dx=0,dy=0){
 let q=charts[id];if(!f)resetChart(id);else{
  let z=Math.max(.56,Math.min(15,q.z*f)),k=z/q.z;
  q.x=dx+(q.x-dx)*k;q.y=dy+(q.y-dy)*k;q.z=z
 }
 draw()
}
function bindChart(id){
 const cv=$(id),chart=charts[id],tip=cv.parentNode.querySelector('.tip');
 let drag=null;
 const coord=e=>{let b=cv.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]};
 function hit(e){
   let [x,y]=coord(e);return (chart.points||[]).map(o=>[o.i,Math.hypot(x-o.p[0],y-o.p[1]),o.r])
    .filter(([i,d,r])=>d<r+(e.pointerType==='touch'?7:4)).sort((a,b)=>a[1]-b[1]||a[0]-b[0]).map(a=>a[0])
 }
 function hide(){hover=null;tip.hidden=true}
 cv.onpointerdown=e=>{
  if(editing||e.button!==0)return;hide();cv.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,chart.x,chart.y,false]
 };
 cv.onpointermove=e=>{
   if(!D||editing)return;
   if(drag){
     let dx=e.clientX-drag[0],dy=e.clientY-drag[1];
     if(Math.hypot(dx,dy)>4)drag[4]=true;
     if(drag[4]){chart.x=drag[2]+dx;chart.y=drag[3]+dy;draw()}return
   }
   if(e.pointerType==='touch')return;
   const i=hit(e)[0];if(i==null){if(hover){hide();draw()}cv.style.cursor='grab';return}
   cv.style.cursor='pointer';if(hover?.id===id&&hover.i===i)return;
   hover={id,i};draw();
   const g=id==='graph'?G:A,m=g.members[i];
   tip.textContent=id==='graph'&&i===G.goal?T('Cel · ','Goal · ')+boards(m.length):
     id==='viz'&&mode!=='pca'?(g.compressed?partName(i):T('Węzeł ','Node ')+(i+1))+' · '+boards(m.length)+' · '+moveBadge(m):
     idtext(m[0])+' · '+msg(m[0]);
   tip.hidden=false;let [x,y]=coord(e);tip.style.left=Math.max(2,Math.min(cv.clientWidth-tip.offsetWidth-5,x+9))+'px';tip.style.top=Math.max(2,y-39)+'px'
 };
 cv.onpointerup=e=>{
   if(!drag)return;
   let moved=drag[4];drag=null;
   if(moved)return;const candidates=hit(e);if(!candidates.length)return;
   let i=candidates[0],g=id==='graph'?G:A,pt=chart.points.find(o=>o.i===i).p;
   const same=candidates.filter(j=>{let p=chart.points.find(o=>o.i===j).p;return Math.hypot(p[0]-pt[0],p[1]-pt[1])<1.6});
   let was=id==='graph'?G.of.get(sel):mode==='pca'?V.index.get(sel):focus;
   hide();
   if(pick){
     if(id==='viz'&&mode!=='pca')setStart(Maps.centroid(D.states,g.members[i]),i);
     else setStart(Maps.centroid(D.states,same.flatMap(j=>g.members[j])));
     return
   }
   i=same[(same.indexOf(was)+1)%same.length];
   if(id==='viz'&&mode!=='pca'){
     const m=g.members[i];
     select(Maps.centroid(D.states,m),i)
   }else if(id==='graph'&&i===G.goal){
     let target=Array.from(nbrs(sel)).find(j=>D.dist[j]===0&&V.index.has(j));
     select(target??G.members[i][0])
   }else select(g.members[i][0])
 };
 cv.onpointercancel=()=>{drag=null;hide();draw()};cv.onpointerleave=()=>{hide();draw()};
 cv.onwheel=e=>{if(e.metaKey||e.ctrlKey)return;e.preventDefault();const [x,y]=coord(e);hide();zoom(id,Math.exp(-.0014*e.deltaY),x-cv.clientWidth/2,y-(cv.clientHeight-14)/2)};
 cv.onkeydown=e=>{
  if(e.key.startsWith('Arrow')){e.preventDefault();let k=['ArrowDown','ArrowLeft'].includes(e.key)?-1:1;select(V.ids[(V.index.get(sel)+k+V.ids.length)%V.ids.length])}
  if(e.key==='+'||e.key==='-'||e.key==='0')zoom(id,e.key==='+'?1.3:e.key==='-'?1/1.3:0)
 }
}

function distanceFromPin(){
 if(sel===pin)return 0;
 if(win(sel)!==win(pin))return Infinity;
 if(!pinDistances){
  let x=new Int32Array(D.states.length).fill(-1),q=new Uint32Array(x.length),tail=0;
  q[tail++]=pin;x[pin]=0;
  for(let k=0;k<tail;k++)for(let v of nbrs(q[k]))if(x[v]<0){x[v]=x[q[k]]+1;q[tail++]=v}
  pinDistances=x
 }
 return pinDistances[sel]===-1?Infinity:pinDistances[sel]
}
function vectorInfo(){
 const a=D.states[pin],b=D.states[sel],h=Maps.hamming(a,b),g=distanceFromPin(),d=+(win(pin)!==win(sel));
 html('vectorText',T('Dla planszy '+n+' × '+n+' rezerwujemy <b>'+features.length+' współrzędnych</b>. Każda oznacza jedno położenie pojazdu o ustalonej długości i orientacji. Wpisujemy 1, gdy stoi tam pojazd. Kliknij bit, żeby odczytać jego znaczenie.','A '+n+' × '+n+' board uses <b>'+features.length+' coordinates</b>. Each encodes one placement for a vehicle of fixed length and orientation. A 1 means that this placement is occupied. Select a bit to see what it represents.'));
 const describe=i=>{
  const [r,c,o,l]=features[i];return (i+1)+' · '+(i>=features.length-n+1?T('Czerwone auto','Target'):o==='H'?T('Poziomo','Horizontal'):T('Pionowo','Vertical'))+' · '+T('długość ','length ')+l+' · '+String.fromCharCode(c+65)+(r+1)+' · '+(+a.includes(i))+' → '+(+b.includes(i))
 };
 let out='';
 for(let i=0;i<features.length;i++){
   let active=b.includes(i);
   out+='<button aria-label="'+describe(i)+'" title="'+describe(i)+'" data-k="'+i+'" class="'+(active?'set ':'')+(active!==a.includes(i)?'diff':'')+'">'+(+active)+'</button>'
 }
 html('bits',out);text('feature',describe(b[b.length-1]));
 $('bits').onclick=$('bits').onfocusin=e=>{if(e.target.dataset.k!=null)text('feature',describe(+e.target.dataset.k))};
 text('bitLegend',count(b.length,'jedynka|jedynki|jedynek','one')+T(' · obwódka oznacza zmianę',' · outlines indicate changes'));
 html('delta','<h3>'+T('Porównaj stany ','Compare states ')+(pin+1)+T(' i ',' and ')+(sel+1)+'</h3><p>'+T('Zapamiętaj jedną planszę, potem przesuń auto lub wybierz dowolny punkt grafu. Zobacz, które odległości się zmienią.','Pin a board, then drag a vehicle or inspect any graph vertex. See which distances change.')+'</p>');
 html('metrics',[[T('Hamminga','Hamming'),d?'∞':h],[T('Euklidesowa','Euclidean'),d?'∞':frac(Math.sqrt(h),3)],[T('W grafie','Graph'),g===Infinity?'∞':fmt(g)],[T('Klasowa','Label'),d?'∞':0]].map(([k,v])=>'<div><span>'+k+'</span><b>'+v+'</b></div>').join(''));
 text('measureNote',g===0?T('Obie plansze są identyczne. Wykonaj ruch, aby zobaczyć zmianę dwóch bitów.','Both boards are identical. Make a move to see two bits change.'):g===Infinity&&!d?T('Brak drogi między składowymi tej samej klasy.','These components have the same label but no path between them.'):g===Infinity?T('Liczba różnych bitów to '+h+'. Plansze należą do różnych klas, dlatego we wszystkich odległościach używanych do grupowania przyjmujemy ∞.','The raw bit difference is '+h+'. These boards have different labels, so all clustering distances are ∞.'):g===1?T('W jednym ruchu stara pozycja zmienia 1 na 0, a nowa 0 na 1. Odległość Hamminga wynosi 2, niezależnie od długości przesunięcia.','One move flips the former placement from 1 to 0 and the new placement from 0 to 1. Hamming distance is 2 regardless of slide length.'):T('Odległość w grafie to minimum liczby przesunięć między tymi dwiema planszami. Odległość klasowa jest zerowa w obrębie całej składowej.','Graph distance counts the shortest sequence of slides. Label distance vanishes throughout the component.'))
}
function descriptions(){
 const lessons=[
 [T('Jak wybrać dokładną trudność?', 'How do I choose an exact difficulty?'),
 T('Wybierz rozmiar, minimum ruchów i numer planszy. „Losuj planszę” wybiera z równym prawdopodobieństwem spośród wszystkich plansz o wybranym minimum. Numer dotyczy tylko tej listy. Osobna numeracja „Wszystkie układy” obejmuje też układy nierozwiązywalne i wygrane.','Choose the size, minimum slides and board number. Random board samples uniformly from all boards with that minimum. The number applies to that list only. All layouts uses a separate numbering that includes impossible and completed boards.'),
 T('Na planszy 6 × 6 zapisujemy po jednym najtrudniejszym starcie i liczebności warstw każdej składowej. Z tych danych i reguł ruchu gra odtwarza potrzebny graf. Dla wybranych składowych wczytuje też gotowe krawędzie. Wszystkie ruchy, w tym oddalające od wyjazdu, pozostają w tej samej składowej.','For 6 × 6 we store one hardest board and layer sizes per component. The game reconstructs the required graph using these data and the slide rules. Some components also have stored edges. All moves, including detours, stay in the same component.')],
 [T('Jak grać na telefonie?','How can I play on a phone?'),
 T('W trybie „Graj” widzisz planszę i warstwy odległości. Liczba ruchów przy zadaniu oznacza długość najkrótszego rozwiązania. „Krok” wybiera jedno poprawne przesunięcie w stronę celu. Wybierz „Eksploruj”, by zobaczyć wykresy.','Play shows the board and its distance layers. The number beside a challenge gives the shortest solution length. Step follows one move on a shortest path. Choose Explore to see the charts.'),
 T('„Wszystkie układy” pokazuje numer bieżącej planszy. Możesz wpisać inny numer lub wylosować go ze wszystkich pozycji przed wyjazdem, również tych bez rozwiązania. Użyj tego samego rozmiaru i numeru, żeby wrócić do planszy.','All layouts shows the current board number. Type another number or draw from all unfinished positions, including unsolvable ones. Choose the same size and number to revisit a board.')],
 [T('1. Jak powstaje wektor?','1. How is a board encoded?'),T('Współrzędne są uporządkowane w pięciu blokach. Najpierw auta poziome długości 2 i 3, potem pionowe długości 2 i 3, na końcu czerwone auto. W każdym bloku wierszami wypisujemy dopuszczalne początki pojazdów. Czerwone auto długości 2 porusza się w trzecim wierszu. Litera oznacza kolumnę, a liczba wiersz, np. A3. Przycisk A3 →2 przesuwa pojazd zaczynający się w A3 o dwa pola w prawo.','Coordinates are arranged in five blocks. Horizontal vehicles of lengths 2 and 3 come first, then vertical vehicles of lengths 2 and 3, then the red target. Each block lists possible starts in row-major order. The length-two target slides along the third row. A letter gives the column and a number the row. For example, A3 →2 moves the vehicle starting at A3 two cells to the right.'),
 T('Liczba współrzędnych to <b>2n(n − 1) + 2n(n − 2) + n − 1</b>. Kolejno dla 3, 4, 5 i 6 pól na boku dostajemy 20, 43, 74 i 113 bitów. Identyfikator stanu, liczba ruchów i rozwiązywalność nie należą do wektora.','The vector length is <b>2n(n − 1) + 2n(n − 2) + n − 1</b>. Boards of size 3, 4, 5 and 6 give 20, 43, 74 and 113 bits. IDs, move counts and solvability labels are excluded.')],
 [T('2. Ruchy, osiągalność i jeden cel','2. Moves, reachability and a single goal'),T('Przesunięcie jednego pojazdu wzdłuż jego osi przez dowolną liczbę wolnych pól to jedna krawędź. Wszystkie ruchy wewnątrz planszy są odwracalne. Z każdej planszy startowej przeszukiwanie wszerz (BFS) wylicza całą składową. Drugi BFS, rozpoczęty jednocześnie we wszystkich stanach z czerwonym autem przy prawym brzegu, wyznacza minimalną liczbę ruchów do celu. Jeżeli składowa nie ma takiego stanu, nie da się z niej wyjechać.','Sliding one vehicle any unobstructed distance along its axis gives one edge. All on-board moves are reversible. Breadth-first search (BFS) from each starting board finds its whole connected component. A second BFS from all states with the target at the right boundary gives the minimum number of slides to an exit. A component containing no such board is unsolvable.'),
 T('Na lewym rysunku wszystkie widoczne stany końcowe tworzą jeden wierzchołek z flagą. Usuwamy pętle i powtórzone krawędzie. Rozgrywanie trasy zatrzymuje się przy fladze. Odległość do celu pozostaje taka sama. Wszystkie inne odległości i projekcje liczymy przed scaleniem, bo przejście przez scalony cel mogłoby stworzyć sztuczny skrót.','On the left all visible goal states become one flag vertex. We drop loops and repeated edges and stop path playback at the flag. Distance to the goal is preserved. Pairwise distances and projections use the original states, since passing through the merged goal could introduce a shortcut.'),
 T('Górne warstwy układamy według odległości do wyjazdu, dolne według odległości od startu składowej bez wyjazdu. W widoku lokalnym warstwy dolne liczymy w pokazanym podgrafie. Kliknięcie dowolnego wierzchołka to podgląd. Tylko przyciski ruchów, przeciąganie pojazdów i odtwarzanie trasy wymuszają legalne ruchy. Cofnij przywraca poprzedni widok.','The solvable layers use distance to exit. The other layers use distance from the root of the unsolvable component, measured inside the displayed subgraph in local mode. Clicking any vertex inspects it. Only move buttons, vehicle drags and path playback enforce legal slides. Undo returns to the preceding view.')],
 [T('3. Cztery odległości i rzut PCA','3. Four distances and PCA'),T('Dla wektorów binarnych x i y odległość Hamminga H jest liczbą współrzędnych, na których x i y się różnią. Odległość euklidesowa wynosi √H. Odległość grafowa to długość najkrótszej drogi legalnych ruchów, z wartością ∞ dla różnych składowych. Te wzory stosujemy w obrębie jednej klasy. Pomiędzy klasami wszystkie odległości do grupowania wynoszą ∞. Pseudometryka klasowa w obrębie klasy wynosi 0. Różne plansze tej samej klasy mogą mieć w niej odległość zero.','For binary vectors x and y, Hamming distance H counts differing coordinates. Euclidean distance equals √H. Graph distance is the shortest number of legal moves, or ∞ across components. These formulas apply within a class. Across classes all clustering distances are ∞. The label pseudometric is 0 within a class. Distinct states within one class can be at zero label distance.'),
 T('PCA odejmuje średni wektor, a następnie rzutuje punkty na dwa prostopadłe kierunki największej wariancji. Procent nad wykresem podaje część wariancji, którą zachowano. Kolory dodajemy po obliczeniu rzutu. Spróbuj 6 × 6, „A + B · dwa bity”. Między klasami nie ma żadnej drogi, choć wektory startowe różnią się tylko dwoma bitami.','PCA subtracts the mean vector and projects onto two orthogonal directions of maximal variance. The percentage above the plot gives the variance retained. Colours are added after fitting. Try 6 × 6 and “A + B · two bits”. Their starting vectors differ in only two bits, yet no path connects the classes.')],
 [T('4. Dlaczego Mapper ma dwie składowe?','4. Why does Mapper have two components?'),T('Jedna składowa grafu ruchów może mieć tylko jedną etykietę y. Włącz „Porównaj obie klasy”, aby dodać przykład z drugą etykietą. W każdym oknie grupujemy wyłącznie według <b>d(x,z) = 0, gdy y(x) = y(z), oraz ∞ w przeciwnym razie</b>. Próg ½ łączy dokładnie punkty o tej samej etykiecie. Każda niepusta grupa jest węzłem Mappera. Dwa węzły łączy co najmniej jedna wspólna plansza.','A move component has only one label y. Enable “Compare both classes” to include an example with the other label. In each window clustering uses only <b>d(x,z) = 0 if y(x) = y(z), and ∞ otherwise</b>. A threshold of ½ joins exactly points of one label. Each nonempty cluster is a node. Two nodes are linked when they share a board.'),
 T('Filtr porządkuje punkty według PC1 wewnątrz każdej klasy, rozstrzygając remisy numerem stanu. Pozycje liczymy od 0. Dla m punktów klasy i wybranej liczby przedziałów K przyjmujemy k = min(K, max(1, ⌊m/2⌋)). Okno j od 0 do k − 1 obejmuje rangi od ⌊j(m − 1)/k⌋ do ⌈(j + 1)(m − 1)/k⌉ włącznie. Sąsiednie okna współdzielą co najmniej jedną rangę, a różne klasy nie mogą współdzielić żadnego stanu.','The lens sorts PC1 scores within each class, breaking ties by state ID. Ranks start at 0. For a class of m states and requested resolution K, use k = min(K, max(1, ⌊m/2⌋)). Window j from 0 to k − 1 includes ranks ⌊j(m − 1)/k⌋ through ⌈(j + 1)(m − 1)/k⌉. Adjacent windows share at least one rank. Different classes cannot share any state.'),
 T('<b>Podział narzucamy etykietami.</b> Przy dwóch klasach dostajemy dwie składowe, a przy jednej tylko jedną. Ustaw jeden przedział, żeby zobaczyć sam podział. PCA używamy wyłącznie do porządkowania w filtrze.','<b>Label separation is imposed by design.</b> Two represented classes give two components. One gives one. Set the resolution to one window to isolate the class split. PCA is used only for the ordering in the lens.')],
 [T('5. Ball Mapper i wybór promienia','5. Ball Mapper and the radius'),T('Pierwszy widoczny stan jest środkiem pierwszej kuli. Kolejne środki wybieramy najdalej od dotychczasowych, dopóki domknięte kule o promieniu ε nie pokryją wszystkich punktów. Każdą kulę przedstawia jeden węzeł. Krawędź oznacza, że w obu kulach leży ta sama obserwowana plansza. Rozmiar węzła rośnie z liczbą plansz, a kolor oznacza klasę.','The first displayed state is the first centre. Repeatedly take the point farthest from the current centres until closed balls of radius ε cover the data. A node represents a ball. An edge means both balls contain the same observed board. Larger nodes contain more boards, and the colour indicates the class.'),
 T('Dla różnych klas przyjmujemy d = ∞. W jednej klasie wybierz odległość grafową lub Hamminga. Ustaw 6 × 6, przykład „A + B · dwa bity” oraz największy promień. Mimo że starty różnią się tylko dwoma bitami, żadna kula nie zawiera obu. Samo rzutowanie PCA nie używa etykiet, więc punkty różnych klas mogą się nakładać.','Opposite labels have distance ∞. Within a class choose graph distance or Hamming distance. Try 6 × 6, “A + B · two bits” at the largest radius. The starts differ by only two bits, yet no ball contains both. PCA does not use class labels, so projections can overlap.')],
 [T('5a. Kiedy krawędź oznacza legalny ruch?','5a. When does an edge represent a legal slide?'),
 T('Wybierz Ball Mapper i „Liczba ruchów”. Odległość to minimalna liczba przesunięć na fizycznym grafie przed scaleniem celów. Ruch auta wzdłuż osi o dowolną liczbę wolnych pól kosztuje 1. Kula o promieniu ε obejmuje stany osiągalne ze środka w co najwyżej ε przesunięciach. Przy opcji „Przecięcia kul” łączymy węzły, jeśli ich kule zawierają wspólną planszę. Dwie rozłączne kule mogą leżeć o jeden ruch od siebie. Wtedy w Ball Mapperze brak między nimi krawędzi. Przy ε = 0 wszystkie kule są jednoelementowe i rozłączne. Złota chorągiewka oznacza grupę zawierającą przynajmniej jedną pozycję końcową.','Select Ball Mapper and Move count. Distance is the minimum number of slides on the physical graph before merging goals. One unobstructed slide of any length costs 1. An ε-ball includes states reachable in at most ε slides from its centre. Ball overlaps links groups sharing a board. Even disjoint balls can be one move apart. At ε = 0 all balls are disjoint singletons. A gold flag marks a group containing at least one goal.'),
 T('„Graf przejść” tworzy graf ilorazowy. Używamy tych samych środków co w Ball Mapperze. Każda plansza trafia do najbliższego środka, przy remisie do wybranego wcześniej. Wydzielamy wszystkie stany końcowe jako wspólny cel i dzielimy pozostałe grupy na spójne części. Dwie części łączy krawędź, jeśli istnieje pojedynczy ruch między ich planszami. Usuwamy pętle, a powtarzające się krawędzie liczymy raz. Do celu można tylko wejść. Przy ε = 0 odzyskujemy graf z lewej strony.','Move quotient uses the same centres. Assign each board to its nearest centre, breaking ties by centre order. Extract all goals into one terminal node and split the remaining groups into connected pieces. An edge represents at least one legal slide between different groups. We suppress loops and combine parallel edges. Play stops at the goal. At ε = 0 this recovers the graph on the left.'),
 T('Wybierz sąsiednią grupę i kliknij „Przejdź”. Najpierw wykonujemy najkrótszy potrzebny ciąg przesunięć w aktualnej grupie, na końcu jeden ruch przez jej granicę. Dlatego liczba krawędzi skróconej trasy może być mniejsza od liczby rzeczywistych ruchów. Pomarańczowa linia pokazuje, przez które grupy biegnie najkrótsza trasa do wyjazdu. Odległość do wyjazdu i podpowiedzi pochodzą z pełnego grafu.','Choose a neighbouring group and select Go. The board follows a shortest path inside its current group up to a crossing, then slides once across the boundary. The number of group transitions can be smaller than the true move count. The orange line shows the groups visited by a shortest solution. Distances and hints come from the full graph.')],
 [T('6. Jak wybrać start z grupy?','6. How is a start chosen from a group?'),
 T('„Losuj przykład” wybiera z podstawowych przykładów wszystkie różne stany poza celem z jednakowym prawdopodobieństwem, w tym stany bez wyjazdu. Trudniejsze zadania są w osobnym menu „Wyzwania”. Liczba przy zadaniu to najkrótsza droga do wyjazdu. Jedno przesunięcie może obejmować kilka pól.','Random example samples uniformly from distinct non-goal states of the basic examples, including unsolvable ones. The Challenges menu contains harder problems. Its numbers give the shortest paths to the exit. A slide may cover several cells.'),
 T('Po wybraniu „Najtrudniejszy start w tej składowej” gra szuka stanu o największej minimalnej odległości do wyjazdu wśród wszystkich stanów osiągalnych z aktualnej planszy. „Najtrudniejsza” wybiera zadanie z największą liczbą ruchów w zestawie.','Hardest start in this component finds a position with maximum distance to the exit among all positions reachable from the current board. Hardest selects a challenge with the largest move count in this set.'),
 T('Dla grupy liczymy średni wektor μ w oryginalnej przestrzeni bitów. Współrzędna μⱼ to odsetek plansz z danym ułożeniem auta. Średnia zwykle nie jest legalną planszą, więc wybieramy z grupy stan minimalizujący ‖x − μ‖². Remis wygrywa najmniejszy identyfikator. Dotyczy to też nałożonych punktów PCA przy wyborze startu. Środek kuli i reprezentant mogą się różnić.','For a group we take the mean μ in the original binary space. Each μⱼ is the fraction of boards containing the placement. We choose a real member minimising ‖x − μ‖², breaking ties by smallest ID. This also handles coincident PCA points when choosing a start. A ball centre can differ from this representative.')],
 [T('7. Co oznacza sąsiedztwo?','7. What is a neighbourhood?'),
 T('Sąsiedztwo podświetla stany odległe o najwyżej r ruchów, z zatrzymaniem w celu. Pełny graf obejmuje jedną składową lub dwie przy porównaniu. Do 2500 stanów rysujemy całość. Dla większych grafów pokazujemy do 760 stanów na składową oraz całą najkrótszą trasę do wyjazdu. Widok przesuwa się w miarę gry. PCA, Mapper, Ball Mapper, graf przejść i CSV dotyczą widocznego podgrafu. Do obliczania odległości do celu i wskazówek używamy całego grafu. Limit wynosi 700 000 stanów. Po jego przekroczeniu wynik pozostaje nieznany.','Neighbourhood highlights states up to r moves away, stopping at goals. The full graph consists of one component or two in comparison mode. We show all states up to 2,500. For larger graphs we display up to 760 states per component plus the shortest route to the exit. The view moves as you play. PCA, Mapper, Ball Mapper, the move quotient and CSV use the visible subgraph. Distances to exit and hints use the full graph. The limit is 700,000 states. Beyond it no verdict is given.')],
 [T('8. Jak dodać zadanie?','8. How do I add a challenge?'),
 T('Wybierz rozmiar i „Ułóż planszę”. Kliknij „Oblicz i zagraj”. Jeśli chcesz, wybierz najtrudniejszy start w tej składowej. Kliknij „Dodaj bieżącą planszę”, a potem „Pobierz zestaw”. Aby udostępnić zmiany, zastąp plik <code>autka-poziomy.json</code> w folderze gry. Dodawanie działa do odświeżenia strony. „Plansza JSON” zapisuje tylko bieżący stan.','Choose a size, then Build a board and Compute and play. Optionally select the hardest start in the component. Click Add current board, then Download set. Replace <code>autka-poziomy.json</code> in the game folder to publish changes. Additions last until reload. Board JSON saves only the current state.'),
 T('„Wczytaj JSON” przyjmuje cały zestaw, plik z notebooka lub listę startów, np. <code>{"n":3,"states":[[1,14,18],[6,14,18]]}</code>. Każdy wiersz zawiera indeksy jedynek w wektorze, licząc od zera. Dla własnych plansz graf i odległości obliczamy od nowa.','Load JSON accepts a complete set, a notebook graph, or a list of starts such as <code>{"n":3,"states":[[1,14,18],[6,14,18]]}</code>. Each row lists zero-based indices of active bits. Custom boards have their graph and distances recomputed.')]
 ];
 html('mathnotes',lessons.map(([h,...ps])=>'<details><summary>'+h+'</summary>'+ps.map(p=>'<p>'+p+'</p>').join('')+'</details>').join(''));
 html('populationNote','<p>'+T('Każdy wiersz obejmuje wszystkie układy danego rozmiaru z dowolną liczbą pojazdów długości 2 i 3, bez poziomego auta przed czerwonym. Wliczamy plansze już w celu. Osiągalny z pojedynczego startu graf u góry strony obejmuje jedynie część tej populacji.','Each row covers all boards of the given size with any number of length-two and length-three vehicles and no horizontal car ahead of the target. Boards already at the exit are included. A graph reachable from one start represents just part of this population.')+'</p>');
 html('summary','<thead><tr>'+[T('Rozmiar','Size'),T('Wymiar','Dimension'),T('Wszystkie','All'),T('Z wyjazdem','Solvable'),T('Bez wyjazdu','No exit'),T('Krawędzie','Edges')].map(a=>'<th>'+a+'</th>').join('')+'</tr></thead><tbody>'+[[5,74,10492784,7104587,33734960],[6,113,40148868698,31501652578,207198576959]].map(([k,z,a,s,e])=>'<tr><td>'+k+' × '+k+'</td>'+[z,a,s,a-s,e].map(x=>'<td>'+fmt(x)+'</td>').join('')+'</tr>').join('')+'</tbody>');
 text('oldnote',T('Osobny widok porównawczy zawiera przykłady, graf siłowy i PCA 3D. Mapper i Ball Mapper zachowują rozdział klas. Wybierz „Pełny zbiór danych”, aby przejść do statystyk całej populacji.','The reference view contains examples, force-directed graphs and 3D PCA. Mapper and Ball Mapper keep opposite classes separate. Select “Full population” to see the population statistics.'));
 const a=(url,t)=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+t+' ↗</a>';
 const sources=[
 [a('https://www.ravensburger.de/de-DE/produkte/spiele/denkspiele/rush-hour-76599','Rush Hour®'),T('Oryginalna łamigłówka Nob Yoshigahary, wydana przez ThinkFun. Zainspirowała nas zasada przesuwania pojazdów. Ilustracje i przykłady w Atlasie powstały niezależnie.','The original puzzle by Nob Yoshigahara, published by ThinkFun, inspired the sliding rule. This project uses its own illustrations and examples.')],
 [a('https://staff.fnwi.uva.nl/b.bredeweg/pdf/BSc/20132014/VanAssema.pdf','Jelle van Assema · 2014'),'<i>On the Hardness of 6x6 Rush Hour</i>. '+T('Praca z Universiteit van Amsterdam zainspirowała zliczanie konfiguracji. ','This University of Amsterdam thesis inspired the census. ')+a('https://github.com/Jelleas/RushHourGraphGenerator/blob/c4c2ae7a568fc8c02285d0b5a87de210a6076406/numBoardsPerDistance.txt',T('Dane autora','The author’s data'))+T(' potwierdzają nasz wynik dla 6 × 6. W tekście na s. 14 podano o 10 000 mniej stanów rozwiązywalnych.',' confirm our 6 × 6 result. The printed total on p. 14 is lower by 10,000 solvable states.')],
 [a('https://www.youtube.com/watch?v=YGLNyHd2w10','2swap · I Solved Klotski'),T('Film na YouTube pokazuje, jak z konfiguracji innej łamigłówki zbudować graf i rozmieścić go za pomocą symulacji sił. Ten pomysł stał się punktem wyjścia do porównania grafu z PCA i metodami topologicznymi.','This YouTube video builds a configuration graph for a different puzzle and uses a force-directed layout. It inspired our comparison of graphs, PCA and topological methods.')]
 ];
 html('inspirations',sources.map(([h,p])=>'<div><h3>'+h+'</h3><p>'+p+'</p></div>').join('')+'<div class="methods">'+a('https://doi.org/10.2312/SPBG/SPBG07/091-100','Mapper · Singh, Mémoli &amp; Carlsson (2007)')+' &nbsp; · &nbsp; '+a('https://arxiv.org/abs/1901.07410','Ball Mapper · Paweł Dłotko (2019)')+'</div>');
 if($('legacy').firstChild)legacy()
}
function legacy(){
 const iframe=document.createElement('iframe');iframe.title=T('Atlas porównawczy','Reference atlas');
 iframe.src='./StateAtlas_reference.html'+(en?'#en':''); //('setup(0);const ro=',(en?'en=true;':'')+'setup(0);const ro=');
 $('legacy').replaceChildren(iframe)
}
$('advanced').ontoggle=()=>{if($('advanced').open&&!$('legacy').firstChild)legacy()};
function openCarLesson(payload,idx,which,r,b){
 playing=false;transfer=null;
 comparison=false;mode=which==='graph'?'pca':which;metric='graph';useMoves=false;radius=r;bins=b;lines=false;
 consumeJSON(JSON.stringify(payload));
 const key=payload.states[idx].join(',');
 select(D.states.findIndex(s=>s.join(',')===key))
}

CarAtlas.init();language();bindChart('graph');bindChart('viz');
const observer=new ResizeObserver(()=>{if(D)draw()});observer.observe($('graph'));observer.observe($('viz'));
const params=new URLSearchParams(location.search);
const learnAnchors=['#learn','#population','#sources'];
const lessonId=params.get('lesson');
const hasLesson=lessonId!==null&&/^\d+$/.test(lessonId)&&!!window.CarsLesson?.states[+lessonId];
const initialMode=hasLesson||location.hash==='#moves'?'explore':
  learnAnchors.includes(location.hash)?'learn':params.get('mode');
if(initialMode)playing=initialMode==='play';
if(hasLesson){
 const view=params.get('view');
 const bounded=(name,lo,hi,d)=>Math.min(hi,Math.max(lo,parseInt(params.get(name),10)||d));
 openCarLesson(window.CarsLesson,+lessonId,['graph','pca','mapper','ball'].includes(view)?view:'graph',
               bounded('radius',1,10,2),bounded('bins',1,15,5))
}else{
 preset(5);
 if(location.hash==='#hard'&&hardestLevel())openLevel(hardestLevel());
 if(location.hash==='#moves'){mode='ball';metric='graph';useMoves=true;project();render()}
}
const boardBox=$('board').parentElement;
const boardPlace=document.createComment('Board slot in the Play and Explore tabs');
boardBox.before(boardPlace);
function showBoard(learn){
 $('cars').classList.toggle('learning',learn);
 if(learn)$('boardSlot').append(boardBox);
 else boardPlace.after(boardBox);
}
$('learnHint').onclick=()=>step();
$('learnUndo').onclick=()=>$('undo').click();
$('showGraph').onclick=()=>LabShell.setMode('explore');
LabShell.bind({
 initial:initialMode,
 changeLang:language,
 changeMode(next){
   if(editing||!$('busy').hidden){
     LabShell.sync($('cars').classList.contains('learning')?'learn':playing?'play':'explore');
     return
   }
   showBoard(next==='learn');
   if(next!=='learn'&&learnAnchors.includes(location.hash)&&location.protocol!=='file:'){
     history.replaceState(null,'',location.href.split('#')[0])
   }
   if(next==='learn')stop();
   if((next==='play')!==playing)switchMode();
   if(!playing&&D)render();
   if(next==='learn'&&learnAnchors.includes(location.hash)){
     requestAnimationFrame(()=>$(location.hash.slice(1)).scrollIntoView({block:'start'}))
   }else window.scrollTo(0,0)
 }
});
})().catch(err=>{
 console.error(err);
 const a=document.getElementById('notice');
 a.hidden=false;
 a.textContent=T('Nie można otworzyć bazy. Odśwież stronę w aktualnej przeglądarce.','Cannot open data. Please reload in a modern browser.')
});
