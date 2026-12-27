/* Shared game viewer. All state, including imported files, stays in this tab. */
'use strict';
const pageName=$('labHeader').dataset.page;
const lessonRoot=pageName==='methods'?'../':'../../';
function getBook(name){
  const a=document.createElement('a');
  a.href=lessonRoot+'generators/'+name;a.download=name.split('/').pop();a.click();
}
function saveFile(obj,name){
  const url=URL.createObjectURL(new Blob([JSON.stringify(obj)],{type:'application/json'}));
  const a=document.createElement('a');
  a.href=url;a.download=name.split('/').pop();a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function rememberExample(source){
  // The URL must never contain a private game or the user's file name.
  if(location.protocol==='file:'||!['hanoi','methods'].includes(pageName))return;
  try{
    const u=new URL(location.href);
    if(pageName==='hanoi')u.searchParams.set('disks',GamePacks.get(source).hanoi.n);
    else if(GamePacks.local(source))u.searchParams.delete('example');
    else u.searchParams.set('example',source);
    if(/^#(game-|methods)/.test(u.hash))u.hash='';
    history.replaceState(null,'',u.href);
  }catch{}
}

// All layouts and groups are computed offline. The methods page supplies
// two extra teaching examples. Game pages need only their own boards.
// Every view uses the same canonical board IDs. No edges are inferred from the picture.
const Viewer=(()=>{
 const data=window.TeachingViews||{},raw={cars:window.CarsLesson,bridges:window.FourLesson};
 const desc=v=>[T('Nieustalony','Unknown'),T('Wygrywa A','A wins'),T('Wygrywa B','B wins'),T('Remis','Draw')][v];
 let source=null,now=0,played=0,trail=[],bins=5,radius=2;
 const pack=()=>GamePacks.get(source);
 const d=()=>pack()||data[source],cars=()=>source==='cars';
 const hanoi=()=>!!d().hanoi;
 const directed=()=>pack()?d().directed:!cars();
 const start=()=>pack()?d().start:0;

 const items=n=>pack()?GamePacks.nstates(n):boards(n);
 const kind=['graph','pca','mapper','ball'];
 const names=()=>[T('Graf ruchów','Move graph'),'PCA','Mapper','Ball Mapper'];
 const result=i=>cars()?'':(['','A','B','='][d().results[i]]);
 const tag=i=>'#'+(i+1);
 // The bit lists are strictly increasing. Count differences in linear time.
 function hamming(a,b){
   let i=0,j=0,m=0;
   while(i<a.length&&j<b.length){
     if(a[i]===b[j]){i++;j++;m++}else if(a[i]<b[j])i++;else j++
   }
   return a.length+b.length-2*m
 }
 const delta=(i,j)=>hamming(d().bits[i],d().bits[j]);
 const choices=i=>d().graph.edges.flatMap(([a,b])=>a===i?[b]:!directed()&&b===i?[a]:[]);
 const route=()=>{
   if(pack())return;
   const p=d().path,k=p.indexOf(now);
   if(k!==-1)return p[k+1];
   const options=choices(now);
   if(cars()){
     const dist=raw.cars.dist;
     if(!dist[now])return;
     return options.find(j=>dist[j]===dist[now]-1)
   }
   return options[0]
 };
 function mini(i,small=false){
   if(hanoi())return Hanoi.board(d(),i,small);
   if(source==='game-nim'&&window.NimView)return NimView.board(d(),i);
   if(pack())return GamePacks.grid(d(),i);
   const {w,h,boards}=d(),b=boards[i],a=32;
   let pic='<svg role="img" aria-label="'+T('Plansza ','Board ')+tag(i)+'" viewBox="-4 -4 '+(w*a+12)+' '+(h*a+8)+'">';
   pic+='<rect x="-3" y="-3" width="'+(w*a+6)+'" height="'+(h*a+6)+'" rx="8" fill="#c6d9d8"/>';
   for(let j=0;j<w*h;j++){
    const x=(j%w)*a,y=Math.floor(j/w)*a;
    pic+='<rect x="'+(x+1)+'" y="'+(y+1)+'" width="30" height="30" rx="4" fill="#f3f8f6"/>';
    if(!cars()&&b[j]===1)pic+='<circle cx="'+(x+16)+'" cy="'+(y+16)+'" r="11.5" fill="#0b8d78" stroke="#006a59" stroke-width="1.5"/>';
    if(!cars()&&b[j]===2)pic+='<rect x="-9" y="-9" width="18" height="18" rx="3" transform="translate('+(x+16)+' '+(y+16)+') rotate(45)" fill="#8d62c7" stroke="#5d3c8c" stroke-width="1.5"/>';
   }
   if(cars()){
    pic+='<rect x="'+(w*a-1)+'" y="65" width="6" height="30" fill="#feaa65" rx="3"/>';
    b.forEach(([r,c,o,l],k)=>{
     const v=o==='V',target=k===b.length-1,ww=(v?1:l)*a-5,hh=(v?l:1)*a-5;
     const fill=target?'#cb493e':v?'#147a75':'#41698a';
     pic+='<g transform="translate('+(c*a+2.5)+' '+(r*a+2.5)+')"><rect width="'+ww+'" height="'+hh+'" rx="6" fill="'+fill+'"/>';
     for(let z of [0,1])pic+='<rect x="'+(v?4:z?ww-13:5)+'" y="'+(!v?4:z?hh-13:5)+'" width="'+(v?ww-8:8)+'" height="'+(!v?hh-8:8)+'" fill="#fff" opacity=".58" rx="2.6"/>';
     if(target)pic+='<path d="M25 14h10m-4-4 4 4-4 4" stroke="white" fill="none" stroke-width="2.3" stroke-linecap="round"/>';
     pic+='</g>'
    })
   }
   return pic+'</svg>'
 }
 function selectState(i,gameMove=false){
   if(i===now||i==null)return;
   if(hanoi()&&!gameMove)window.Hanoi?.stop();
   trail.push([now,played]);played=gameMove?played+1:0;now=i;update()
 }
 function net(k){return k===2?d().mapper[bins]:k===3?d().ball[radius]:d()[kind[k]]}
 function draw(k){
   if(hanoi()&&k<2){Hanoi.graphView(d(),k,now,selectState);return}
   const a=net(k),group=k>1,unit=k===1,graph=k===0,dir=graph&&directed(),nodes=a.xy.length;
   let xy=a.xy.map(([x,y])=>[20+x*380,20+y*120]),body='';
   if(unit){
     const xs=a.xy.map(p=>p[0]),ys=a.xy.map(p=>p[1]);
     const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
     const scale=Math.min(368/(x1-x0||1),123/(y1-y0||1));
     const loc=([x,y])=>[210+(x-(x0+x1)/2)*scale,80-(y-(y0+y1)/2)*scale];
     xy=a.xy.map(loc);
     const [u,v]=loc([0,0]);
     body+='<path d="M15 '+v+'H405 M'+u+' 8V151" stroke="#b3caca" stroke-dasharray="4 4" fill="none"/><g fill="#4a666f" font-size="12"><text x="383" y="'+(v-7)+'">PC1</text><text x="'+(u+7)+'" y="14">PC2</text></g>';
   }else if(k===2&&cars()){
     body+='<g font-size="12" fill="#537078"><text x="13" y="32">'+T('Okna wzdłuż PC1','Windows along PC1')+'</text><text x="13" y="137">'+T('Niższa ranga','Lower rank')+'</text><text x="407" text-anchor="end" y="137">'+T('Wyższa ranga','Higher rank')+'</text></g>'
   }
   if(dir)body+='<defs><marker id="mArr" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0 0L5 2.5L0 5Z" fill="#648a92"/></marker></defs>';
   const active=i=>group?a.members[i].includes(now):i===now;
   const size=i=>group?Math.min(nodes>55?6:nodes>18?9:16,7+Math.sqrt(a.members[i].length)*1.3):active(i)?5.6:unit?3.9:4.7;
   for(const [a0,b] of a.edges||[]){
     const [x,y]=xy[a0],[u,v]=xy[b],h=active(a0)||active(b),r=dir?((size(b)+2)/(Math.hypot(u-x,v-y)||1)):0;
     body+='<line x1="'+x+'" y1="'+y+'" x2="'+(u-(u-x)*r)+'" y2="'+(v-(v-y)*r)+'" stroke="'+(h?'#d85c2c':'#73969f')+'" stroke-opacity="'+(h?1:group||dir?.68:.45)+'" stroke-width="'+(h?2.1:group?1.8:1.2)+'"'+(dir?' marker-end="url(#mArr)"':'')+'/>'
   }
   const order=xy.map((_,i)=>i).sort((a,b)=>+active(a)-+active(b));
   for(const i of order){
     const [x,y]=xy[i],r=size(i),hot=active(i),m=group?a.members[i]:[i];
     let color=k===3?'#3f6382':k===2?'#704da4':unit?'#147c83':'#1d646c';
     if(source==='bridges'&&k===2)color=['','#007361','#71409b','#995811'][d().results[m[0]]];
     let title=group?T('Grupa ','Group ')+(i+1)+' · '+items(m.length)+' · '+T('reprezentant ','representative ')+tag(a.rep[i])+(k===2&&source==='bridges'?' · '+result(m[0]):''):(pack()?T('Stan ','State '):T('Plansza ','Board '))+tag(i);
     body+='<g data-index="'+i+'" transform="translate('+x+' '+y+')"><title>'+title+'</title><circle r="'+Math.max(7,r)+'" fill="transparent"/>';
     if(hanoi()&&group&&m.includes(d().hanoi.goal))body+='<circle r="'+(r+(hot?6:2))+'" fill="none" stroke="#996000" stroke-dasharray="3 2" stroke-width="1.8"/>';
     if(hot)body+='<circle r="'+(r+3)+'" fill="#fff7ed" stroke="#d55017" stroke-width="2.6"/>';
     body+='<circle class="mDot" r="'+r+'" fill="'+(hot&&!group?'#bd4413':color)+'" stroke="#fff" stroke-width=".9"/>';
     if(group)body+='<text text-anchor="middle" y="3.7" fill="#fff" style="font:600 10.5px system-ui">'+m.length+'</text>';
     body+='</g>'
   }
   const svg=$('mPlot'+k);svg.innerHTML=body;
   svg.setAttribute('aria-label',names()[k]+' · '+tag(now)+' · '+(group?nodesText(nodes):items(nodes)));
   svg.onclick=e=>{
     const node=e.target.closest('[data-index]');if(!node)return;
     const i=+node.dataset.index;
     if(!unit){selectState(group?a.rep[i]:i);return}
     const near=xy.map((p,j)=>j).filter(j=>Math.hypot(xy[i][0]-xy[j][0],xy[i][1]-xy[j][1])<5);
     const t=near.indexOf(now);selectState(t>=0?near[(t+1)%near.length]:i)
   };
   const rec=unit&&a.variance[0]+a.variance[1]===0?T('Brak zmienności','No variation'):unit?T('Zachowana wariancja · ','Variance retained · ')+perc(a.variance[0]+a.variance[1]):
    graph?vertices(nodes)+' · '+edges(a.edges.length):nodesText(nodes)+' · '+edges(a.edges.length);
   text('mRead'+k,rec);
   if(group){
     const ids=order.filter(active).sort((a,b)=>a-b);
     text('mMember'+k,tag(now)+T(' w grupach ',' in groups ')+ids.map(j=>j+1).join(', '))
   }else if(unit)text('mMember'+k,tag(now)+' · ('+frac(a.xy[now][0])+' / '+frac(a.xy[now][1])+')');
   else text('mMember'+k,tag(now)+T(' · możliwe ruchy ',' · legal moves ')+choices(now).length)
 }
 function nodesText(x){return count(x,'węzeł|węzły|węzłów','node')}
 function update(){
   const b=d(),prev=trail.at(-1)?.[0],bits=b.bits[now];
   $('mState').value=now;html('mBoard',mini(now));$('mBack').disabled=!trail.length;
   $('mStep').disabled=route()==null;$('mReset').disabled=now===start()&&!trail.length;
   const info=hanoi()?Hanoi.controls(b,now,choices(now),selectState,update,played):pack()?GamePacks.actions(b,now,selectState):cars()?T('Ruchy do wyjazdu · ','Moves to the exit · ')+raw.cars.dist[now]:choices(now).length?desc(b.results[now])+T(' przy optymalnej grze',' with perfect play'):T('Koniec gry · ','Game over · ')+desc(b.results[now]);
   if(source==='game-nim'&&window.NimView)NimView.controls(b,now,selectState);
   text('mDistance',info+(prev!=null&&LabShell.mode!=='play'?T(' · Zmienione bity ',' · Changed bits ')+delta(prev,now):''));
   text('mVectorTitle',T('Wektor · liczba jedynek ','Vector · ones ')+bits.length+' / '+b.dim);
   $('mVector').style.gridTemplateColumns='repeat('+(pack()?Math.min(b.dim, b.dim<=12?12:20):cars()?25:21)+',1fr)';
   html('mVector',Array.from({length:b.dim},(_,i)=>{
     const yes=bits.includes(i),diff=prev!=null&&b.bits[prev].includes(i)!==yes;
     return '<i class="'+(yes?'on ':'')+(diff?'diff':'')+'" title="'+T('Bit ','Bit ')+(i+1)+' = '+(+yes)+'">'+(pack()&&b.dim<=12?+yes:'')+'</i>'
   }).join(''));
   $('mVector').setAttribute('role','img');$('mVector').setAttribute('aria-label',T('Bity równe jeden · ','Bits set to one · ')+bits.map(i=>i+1).join(', '));
   // Play mode avoids building SVG graphs that cannot currently be seen.
   if(LabShell.mode==='explore')for(let k=0;k<4;k++)draw(k);
   if(!b.pair)return;
   const j=b.pair[0]===now?b.pair[1]:b.pair[0];
   text('mPairSwitch',(pack()?T('Pokaż stan ','Show state '):T('Pokaż planszę ','Show board '))+tag(j)+T(' na wykresach',' in all views'));
   for(let el of $('mPair').children)el.setAttribute('aria-pressed',+el.dataset.pos===now)
 }
 function compare(i){selectState(i);LabShell.setMode('explore');$('methods').scrollIntoView({block:'start'})}
 function show(){
   const a=d(),car=cars(),extra=!!pack();
   GamePacks.options();
   $('methods').toggleAttribute('data-pack',extra);
   for(const id of ['packRules','packTurn','packMoves'])$(id).hidden=!extra;
   for(const id of ['mPair','mPairSwitch','mPairOff'])$(id).hidden=!a.pair;
   $('mPlay').hidden=extra;
   $('mStep').hidden=extra;
   document.querySelector('label[for=mState]').textContent=extra?T('Wybrany stan','Selected state'):T('Wybrana plansza','Selected board');
   document.querySelector('.mUnder span').textContent=extra?T('Kliknięcie punktu wybiera stan. Liczba w grupie podaje liczbę stanów. Kliknięcie grupy wybiera jej reprezentanta.','A dot selects one state. The number in each group counts states. Clicking a group selects its representative.'):document.querySelector('.mUnder span').dataset.t.split('|')[+en];
   $('mExample').value=source;
   text('mTitle',extra?T('Jak pokazać dane w '+a.dim+'D?','How can we see '+a.dim+'D data?'):T('Jak zobaczyć '+a.dim+' wymiary?','How can we see '+a.dim+' dimensions?'));
   html('mState',a.boards.map((p,i)=>opt(i,tag(i)+' / '+a.boards.length,now)).join(''));
   if(extra){
     text('packName',GamePacks.label(source));text('packRule',GamePacks.tr(a.rules));
     text('mCode',GamePacks.tr(a.encoding));text('mCount',GamePacks.tr(a.scope))
   }else{
   text('mCode',car?T('Jasne pola to jedynki. Każda oznacza jedno zajęte położenie auta. Przesunięcie wyłącza jeden bit i włącza drugi.','Bright cells are ones. Each marks an occupied car placement. A slide turns one bit off and a second one on.'):T('Po 42 bity dla A i B. Jedynka oznacza pionek danego gracza na danym polu. Ruch zmienia jeden bit.','42 bits each for A and B. A one marks a counter belonging to that player at that cell. One move flips one bit.'));
   text('mCount',car?T('Pokazujemy wszystkie 70 ustawień osiągalnych z jednego startu. Każde pozwala wyjechać.','All 70 positions reachable from one start are shown. Every position has a path to the exit.'):T('Pokazujemy wszystkie 34 pozycje od końcówki po 36 ruchach, łącznie z zakończeniami.','All 34 positions from an endgame after 36 moves are shown, including all endings.'));
   }
   const captions=hanoi()?Hanoi.captions(a):extra?GamePacks.captions(a):[
    car?T('Punkt to ustawienie aut. Linia oznacza jedno legalne przesunięcie w dowolną stronę.','Each dot is a board. Each line is a legal slide in either direction.'):T('Punkt to pozycja. Strzałka oznacza jeden legalny ruch. Kilka dróg może prowadzić do tej samej planszy.','Each dot is a board. An arrow is one legal move. Several paths may reach the same board.'),
    T('Każda plansza daje jeden punkt. Dwie osie pokazują kierunki największego zróżnicowania danych.','One point per board. The two axes show the directions of greatest variation in the data.'),
    car?T('Dzielimy uporządkowane plansze na zachodzące na siebie okna. Linia oznacza wspólne plansze.','We split the ordered boards into overlapping windows. A line indicates shared boards.'):T('W kolejnych parach warstw grupujemy plansze według wyniku. Zielony oznacza wygraną A, fioletowy wygraną B.','We group each pair of move layers by outcome. Green means a win for A, purple a win for B.'),
    car?T('Węzeł to kula o promieniu ε ruchów. Dwie kule łączy linia, gdy mają wspólną planszę.','Each node is a ball of radius ε moves. Two balls are linked if they share a board.'):T('Węzeł skupia plansze różniące się od środka o najwyżej ε bitów. Linia oznacza wspólną planszę.','A node groups boards differing from its centre in at most ε bits. A line means shared boards.')
   ];
   html('mViews',names().map((name,k)=>{
     const picker=hanoi()&&k<2?Hanoi.header(k):k===2&&(car||extra)?choose('mBins',Object.keys(a.mapper).map(Number).map(x=>[x,T('Okna · ','Windows · ')+x]),bins,T('Liczba okien','Number of windows')):k===3?choose('mRadius',Object.keys(a.ball).map(Number).map(x=>[x,'ε = '+x]),radius,T('Promień kuli','Ball radius')):k===2?'<strong>'+T('Warstwy ruchów','Move layers')+'</strong>':'<strong>'+(k?'PC1 × PC2':T('Sąsiedztwo','Adjacency'))+'</strong>';
     return '<article class="mFigure"><header><h2><small>0'+(k+1)+'</small><a href="#method-'+kind[k]+'">'+name+'</a></h2>'+picker+'</header><svg role="img" viewBox="0 0 420 160" id="mPlot'+k+'"></svg><p>'+captions[k]+'</p><div class="mCaption"><span id="mRead'+k+'"></span><span id="mMember'+k+'"></span></div></article>'
   }).join(''));
   if($('mBins'))$('mBins').onchange=e=>{bins=+e.target.value;draw(2)};
   $('mRadius').onchange=e=>{radius=+e.target.value;draw(3)};
   if(window.Hanoi)Hanoi.show(a,source,key=>{if(key!==source)pick(key)});
   if(extra&&pageName!=='methods'){
     $('packRules').hidden=true;
     if(!hanoi())text('mTitle',GamePacks.tr(a.name));
     document.querySelector('.mIntro p').textContent=GamePacks.tr(a.rules);
   }
   if($('currentFile')&&extra)$('currentFile').onclick=()=>saveFile(a, 'game-'+a.slug+'.json');
   if($('compareMethods')&&extra&&!GamePacks.local(source)){
     const dest=new URL(lessonRoot+'methods/index.html',location.href);
     dest.searchParams.set('lang',T('pl','en'));
     dest.searchParams.set('example',source);
     $('compareMethods').href=dest.href;
   }
   if(pageName==='custom')$('importStart').hidden=true;
   $('methods').hidden=false;
   if(!a.pair){
     text('mPairText',T('W tym przykładzie każdą parę różnych stanów łączy ruch w przynajmniej jednym kierunku. Wybierz inny zbiór, aby zbadać parę niesąsiadujących stanów.','Every pair of distinct states here has a direct move in at least one direction. Switch datasets to explore non-adjacent states.'));
     $('mPair').replaceChildren();notes();update();return
   }
   const [u,v]=a.pair;
   if(hanoi()){
     $('mPair').replaceChildren(...a.pair.map(i=>{const b=kb('',()=>compare(i));b.dataset.pos=i;b.innerHTML=mini(i,true);b.append(tag(i));return b}));
     document.querySelector('.mUnder span').textContent=T('Wybór punktu rozpoczyna grę z tego stanu i zeruje licznik. Liczba w grupie podaje liczbę stanów. Złota obwódka oznacza grupę zawierającą cel.','Selecting a point starts from that state with a fresh move count. Group numbers count states. A gold outline marks a group containing the goal.');
     notes();update();return
   }
   if(extra){
     const pc=a.pca.xy,dist=Math.hypot(pc[u][0]-pc[v][0],pc[u][1]-pc[v][1]);
     text('mPairText',T('Stany '+tag(u)+' i '+tag(v)+' to najbliższa w PCA para spośród tych, których nie łączy pojedynczy ruch. Odległość na płaszczyźnie wynosi '+frac(dist,3)+', a liczba różnych bitów to '+delta(u,v)+'. Przełączaj te stany, żeby porównać wektory i ruchy.','States '+tag(u)+' and '+tag(v)+' are the closest pair in PCA among those with no direct move between them. Their distance in the plane is '+frac(dist,3)+' and '+delta(u,v)+' bits differ. Switch between them to compare their vectors and moves.'));
     $('mPair').replaceChildren(...a.pair.map(i=>{const b=kb('',()=>compare(i));b.dataset.pos=i;b.innerHTML=mini(i);b.append(tag(i)+(a.players[i]?' · '+a.players[i]:''));return b}));
     notes();update();return
   }
   text('mPairText',T('Plansze '+tag(u)+' i '+tag(v)+' różnią się na '+delta(u,v)+' współrzędnych. Nie łączy ich legalny ruch, choć ich rzuty prawie się pokrywają.','Boards '+tag(u)+' and '+tag(v)+' differ in '+delta(u,v)+' coordinates. No single legal move connects them, yet their projections nearly coincide.')+' '+(car?T('Przełączaj te plansze i porównaj, jak daleko przesuwa się obwódka na grafie i na wykresie PCA.','Switch between the two boards and watch the ring on the graph and in PCA.'):T('Na planszy '+tag(u)+' gracz '+result(u)+' już wygrał. Na '+tag(v)+' gracz '+result(v)+' ma jeden legalny ruch, który daje mu wygraną. Wybierz tę planszę i kliknij „Jeden ruch”.','On board '+tag(u)+', '+result(u)+' has already won. On '+tag(v)+', '+result(v)+' has one legal move and it wins the game. Select that board and click “One move”.')));
   $('mPair').replaceChildren(...a.pair.map(i=>{const b=kb('',()=>compare(i));b.dataset.pos=i;b.innerHTML=mini(i)+tag(i)+(car?'':' · '+desc(a.results[i]));return b}));
   notes();update()
 }
 const savedSettings=new Map();
 function pick(s){
  if(source!==s){
    if(window.Hanoi)Hanoi.reset();played=0;
    savedSettings.set(source,[bins,radius]);source=s;now=start();trail=[];
    const settings=savedSettings.get(s),m=Object.keys(d().mapper).map(Number),r=Object.keys(d().ball).map(Number);
    bins=settings?.[0]??(m.includes(5)?5:m[0]);radius=settings?.[1]??(r.includes(2)?2:r[0])
  }
  show();
  rememberExample(source);
 }
 $('mExample').onchange=e=>pick(e.target.value);
 $('mState').onchange=e=>selectState(+e.target.value);
 $('mStep').onclick=()=>selectState(route());
 $('mReset').onclick=()=>{window.Hanoi?.stop();played=0;now=start();trail=[];update()};
 $('mBack').onclick=()=>{if(trail.length){window.Hanoi?.stop();[now,played]=trail.pop();update()}};
 $('mPairSwitch').onclick=()=>compare(d().pair[now===d().pair[0]?1:0]);
 $('mPairOff').onclick=()=>{$('mReset').click();compare(start())};
 if(pageName==='methods'){
   $('mBookCar').onclick=()=>getBook('cars/Autka_generator.ipynb');
   $('mBookSample').onclick=()=>getBook('VisualizationLab_generator.ipynb');
   $('mBookFour').onclick=()=>getBook('Bridges_generator.ipynb');
   $('mJsonCar').onclick=()=>saveFile(raw.cars,'autka.json');
   $('mJsonFour').onclick=()=>saveFile(raw.bridges,'graf.json');
   $('mPlay').onclick=()=>openExample(cars()?'pca':'adj');
 }
 function openExample(view){
   const q=new URLSearchParams({lang:T('pl','en'),mode:'explore',lesson:now,view,radius,bins});
   location.href='../games/'+(cars()?'cars':'four')+'/index.html?'+q;
 }
 function notes(){
   if(pack()){explanations(hanoi()?Hanoi.guide(d()):GamePacks.guide(d()));return}
   const car=cars(),p=d().pca.variance;
   text('mIntroText',(car?T('Skąd 74 wymiary? Krótkie auto ma 5 × 4 położeń poziomych i tyle samo pionowych. Długie ma po 5 × 3. Czerwone auto wyróżniamy osobno, dodając 4 położenia. Łącznie 40 + 30 + 4 = 74. ','Why 74 dimensions? A short car has 5 × 4 horizontal placements and just as many vertical ones. A long car has 5 × 3 in each direction. The red car has 4 separate placements. In total, 40 + 30 + 4 = 74. '):T('Skąd 84 wymiary? Każde z 7 × 6 pól opisujemy dwoma bitami. Para (1, 0) oznacza pionek A, (0, 1) pionek B, a (0, 0) puste pole. Pierwsze 42 bity dotyczą A, kolejne 42 dotyczą B. ','Why 84 dimensions? Each of the 7 × 6 cells uses two bits. The pair (1, 0) marks A, (0, 1) marks B, and (0, 0) marks an empty cell. The first 42 bits refer to A, the next 42 to B. '))+T('Planszę zapisujemy jako listę zer i jedynek. Każde miejsce na liście to osobny wymiar. Odległość Hamminga liczy miejsca, w których dwie listy się różnią. Dla wektorów binarnych odległość euklidesowa jest pierwiastkiem z tej liczby. Kliknij „Jeden ruch” i policz pola z pomarańczową ramką.','We write the board as a list of zeros and ones. Each entry is one dimension. Hamming distance counts the entries where two lists differ. For binary vectors the Euclidean distance is the square root of that count. Click “One move” and count the cells outlined in orange.'));
   const list=[
   [T('Czy da się przejść z jednej planszy do drugiej?','Can we get from one board to another?'),
    car?T('Każda plansza to wierzchołek. Przesunięcie jednego auta o dowolną dozwoloną liczbę pól daje krawędź. Odległość w grafie mierzymy liczbą ruchów na najkrótszej drodze. Położenie kropek na ekranie dobieramy dla czytelności.','Each board is a vertex. Sliding a single car by any legal number of cells gives an edge. Graph distance counts moves on a shortest path. We arrange the dots to make connections easy to see.'):T('Strzałka prowadzi do planszy z jednym dodatkowym pionkiem. Szukając drogi, musisz podążać za strzałkami. Cofnięcie w interfejsie pozwala badać historię. W samej grze ruch jest nieodwracalny.','An arrow leads to a board with one more counter. To find a path you must follow the arrows. Undo lets you explore the history. In the actual game a move is irreversible.'),
    car?T('Od startu do wyjazdu wystarczy 10 przesunięć. Tu widzisz oddzielnie wszystkie ustawienia przy wyjeździe. W grze zbieramy je w jeden wierzchołek celu.','The shortest solution takes 10 slides. Here you see each exit position separately. The game merges them into one goal vertex.'):T('Sprawdź, gdzie dwie strzałki prowadzą do jednego punktu. Różne kolejności ruchów mogą dać ten sam układ pionków.','Find two arrows entering the same point. Different move sequences can produce the same board.')],
   [T('Jak zmieścić wiele wymiarów na kartce?','How can many dimensions fit on a page?'),
    T('Analiza głównych składowych (PCA) odejmuje średni wektor. Następnie szuka osi, na której rzuty plansz mają największą wariancję, czyli rozrzut. Drugą oś wybiera tak samo, prostopadle do pierwszej. Położenie punktu wyznaczają dwa rzuty.','Principal component analysis (PCA) subtracts the mean vector and finds the axis along which the projected boards have the greatest variance, or spread. It finds a second such axis perpendicular to the first. The two projections give the point’s coordinates.'),
    'PC1 · '+perc(p[0])+'  /  PC2 · '+perc(p[1])+T('. Razem wyjaśniają ','. Together they explain ')+perc(p[0]+p[1])+T(' wariancji. W pozostałych wymiarach mogą kryć się istotne różnice. Wypróbuj parę z eksperymentu powyżej.',' of the variance. Important differences may be hidden in the other dimensions. Try the pair in the experiment above.')],
   [T('Jak zmieniają się grupy wzdłuż wybranej cechy?','How do groups change along a chosen feature?'),
    T('Mapper przypisuje planszom wartość wybranej cechy, zwanej filtrem. Zakres dzielimy na częściowo pokrywające się przedziały. W każdym grupujemy plansze. Grupa staje się węzłem, a wspólna plansza dwóch grup daje krawędź.','Mapper assigns each board a value of a chosen feature, called a lens. We cover the range with overlapping intervals and cluster the boards in each interval. Each cluster becomes a node. Two nodes share an edge if their groups share a board.'),
    car?T('W obrębie każdej klasy kolejność wyznacza PC1. W oknie odległość wynosi 0 dla tej samej klasy rozwiązywalności i 1 dla różnych klas. Grupujemy przy odległości poniżej 1. Rozdział klas wynika z definicji. W tym przykładzie każda plansza pozwala wyjechać czerwonym autem. W grze włącz porównanie obu klas.','PC1 orders boards within each class. Inside a window, distance is 0 for equal solvability labels and 1 otherwise. We group at distances below 1. The separation is built in. Here every board is solvable. Turn on the two-class comparison in the game.'):T('Każde okno obejmuje dwie kolejne liczby wykonanych ruchów. W nim łączymy w grupę pozycje o tym samym wyniku przy optymalnej grze. Wynik obliczyliśmy wcześniej. To dlatego wygrane A i B tworzą osobne grupy.','Each window covers two consecutive move counts. Within it, boards with the same perfect-play outcome form one group. We calculated the outcome in advance. This is why wins for A and B form separate groups.')],
   [T('Co widać, gdy poszerzymy sąsiedztwo?','What changes as we widen the neighbourhood?'),
    T('Ball Mapper wybiera plansze jako środki kul, aż kule pokryją cały zbiór. Kula zawiera wszystkie plansze w odległości co najwyżej ε od środka. Łączymy dwie kule, jeśli zawierają choć jedną wspólną planszę. Zmień ε z 1 na 3 i porównaj liczbę węzłów.','Ball Mapper picks boards as centres until the balls cover the dataset. A ball contains every board at distance at most ε from its centre. Two balls are linked if they share at least one board. Change ε from 1 to 3 and compare the node counts.'),
    car?T('Tu promień liczymy w ruchach przed scaleniem celów. Między rozłącznymi składowymi odległość jest nieskończona, więc żadna kula o skończonym promieniu nie łączy plansz rozwiązywalnych z nierozwiązywalnymi.','Here we count moves before merging goals. Disconnected components have infinite distance, so a finite ball cannot mix solvable and unsolvable boards.'):T('Tu promień liczymy w różniących się bitach. Kula może zawierać pozycje wygrywające dla różnych graczy. Wynik nie wchodzi do odległości Hamminga.','Here the radius counts differing bits. One ball can contain wins for different players. The outcome plays no part in Hamming distance.')]
   ];
   explanations(list)
 }
 function explanations(list){
   html('mNotes',list.map(([q,a,b],k)=>'<article id="method-'+kind[k]+'"><h3>'+names()[k]+' · '+q+'</h3><p>'+a+'</p><p>'+b+'</p><button class="linkbtn">'+(pack()?T('Wróć do wykresu','Back to the plot'):T('Zobacz w grze','Explore in game'))+'</button></article>').join('')+
   '<p style="grid-column:1/-1">'+T('Po kliknięciu grupy w Mapperze lub Ball Mapperze wybieramy rzeczywistą planszę najbliższą średniej wektorów grupy w odległości euklidesowej. Sama średnia może zawierać ułamki. Wybrana plansza zawsze należy do grupy.','Selecting a Mapper or Ball Mapper group picks the member board closest in Euclidean distance to the mean of the group’s vectors. The mean may contain fractions. The chosen board is always a group member.')+'</p>');
   $('mNotes').querySelectorAll('button').forEach((el,k)=>el.onclick=()=>{
     if(pack()){LabShell.setMode('explore');$('mPlot'+k).scrollIntoView({block:'center'})}
     else openExample(kind[k]);
   });
 }
 return {pick,refresh(){if(source)show()},redraw(){if(source)update()}}
})();

function translateViewer(){
  for(const el of document.querySelectorAll('[data-t]'))el.textContent=el.dataset.t.split('|')[+en];
  for(const el of document.querySelectorAll('[data-label]'))el.setAttribute('aria-label',el.dataset.label.split('|')[+en]);
  for(const el of document.querySelectorAll('a[data-local]')){
    const target=new URL(el.dataset.local,location.href);
    target.searchParams.set('lang',T('pl','en'));el.href=target.href;
  }
}
function initialExample(){
  const q=new URLSearchParams(location.search),hash=location.hash.slice(1);
  if(pageName==='custom')return null;
  if(pageName==='nim')return 'game-nim';
  if(pageName==='hanoi'){
    const n=q.get('disks')||hash.match(/^game-hanoi-([24])$/)?.[1];
    return n==='2'||n==='4'?'game-hanoi-'+n:'game-hanoi';
  }
  const key=q.get('example')||hash;
  if(GamePacks.get(key))return key;
  return ['bridges','four','methods-four'].includes(key)?'bridges':'cars';
}
function lessonAnchor(hash){
  return /^#(experiment|guide|labfiles|method-(graph|pca|mapper|ball))$/.test(hash);
}
function switchScreen(mode){
  $('methods').dataset.screen=mode;
  // A stale article anchor should not silently reopen Learn after a reload.
  if(mode!=='learn'&&lessonAnchor(location.hash)){
    try{history.replaceState(null,'',location.href.split('#')[0])}catch{}
  }
  if(mode==='learn')window.Hanoi?.stop();
  if($('importStart'))$('importStart').dataset.screen=mode;
  Viewer.redraw();
}
translateViewer();
const firstExample=initialExample();
LabShell.bind({
  modes:pageName==='methods'?['explore','learn']:['play','explore','learn'],
  initial:lessonAnchor(location.hash)?'learn':undefined,
  changeLang:()=>{translateViewer();Viewer.refresh()},
  changeMode:switchScreen
});
if(firstExample)Viewer.pick(firstExample);
if($('gpEmptyBook'))$('gpEmptyBook').onclick=()=>getBook('Game_generator.ipynb');
$('methods').addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]');
  if(a&&lessonAnchor(a.hash)&&LabShell.mode!=='learn')LabShell.setMode('learn');
});
addEventListener('hashchange',()=>{
  if(lessonAnchor(location.hash)){
    if(LabShell.mode!=='learn')LabShell.setMode('learn');
    $(location.hash.slice(1))?.scrollIntoView();
  }
});

if(lessonAnchor(location.hash))requestAnimationFrame(()=>$(location.hash.slice(1))?.scrollIntoView());
