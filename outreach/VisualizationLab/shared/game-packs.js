// A game file is data only. Private imports never write to the server or local storage.
const GamePacks=(()=>{
 const entries=new Map(),builtin=window.TeachingPacks||[];
 const fixedOptions=$('mExample').length;
 let serial=0;
 const tr=t=>t[en?'en':'pl'];
 const local=key=>key.startsWith('local-');
 const get=key=>entries.get(key);
 const label=key=>tr(get(key).name)+(local(key)?T(' · lokalna ',' · local ')+key.slice(6):'');
 const nstates=n=>count(n,'stan|stany|stanów','state');
 const clip=(s,n)=>Array.from(s).length<=n?s:Array.from(s).slice(0,n-1).join('')+'…';
 const esc=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
 for(const p of builtin)entries.set('game-'+p.slug,p);
 function options(){
   const picker=$('mExample');
   while(picker.length>fixedOptions)picker.remove(fixedOptions);
   for(const [key] of entries)picker.add(new Option(clip(label(key),80),key))
 }
 function save(key){
   const pack=get(key),a=document.createElement('a');
   const url=URL.createObjectURL(new Blob([JSON.stringify(pack)],{type:'application/json'}));
   a.href=url;a.download=pack.slug+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
 }
 function notebook(){
   getBook('Game_generator.ipynb')
 }
 function visit(key){
   if($('gamePicker').open)$('gamePicker').close();$('gpText').value='';
   if(LabShell.mode==='learn')LabShell.setMode('explore');
   Viewer.pick(key);window.scrollTo(0,0)
 }
 function open(){
   if(window.Hanoi){Hanoi.stop();Viewer.redraw()}
   $('gpMessage').hidden=true;
   const list=$('gpList');list.replaceChildren();
   for(const [key,pack] of entries){
     const row=document.createElement('div'),b=kb(label(key),()=>visit(key));
     b.className='linkbtn';
     const hint=document.createElement('small');hint.textContent=nstates(pack.bits.length);
     const saveB=kb('JSON',()=>save(key));saveB.setAttribute('aria-label',T('Pobierz ','Download ')+label(key)+' JSON');
     row.append(b,hint,saveB);list.append(row)
   }
   $('gamePicker').showModal()
 }
 const maxBytes=4*1024*1024;
 function error(e){
   const reason=e instanceof SyntaxError?'JSON':String(e.message||'');
   $('gpMessage').hidden=false;
   text('gpMessage',T('Nie udało się otworzyć gry. Wybierz JSON wygenerowany w Game_generator.ipynb.','Could not open the game. Choose JSON created with Game_generator.ipynb.')+(/^[A-Z_0-9]+$/.test(reason)?' ('+reason+')':''))
 }
 function load(s){
   if(new TextEncoder().encode(s).length>maxBytes)throw Error('LIMIT_4_MIB');
   const game=GameFile.validate(JSON.parse(s.replace(/^\uFEFF/,'')));
   const key='local-'+(++serial);
   entries.set(key,game);visit(key)
 }
 if($('gamePicker')){
 $('gpOpen').onclick=open;
 if($('gpStart'))$('gpStart').onclick=open;
 $('gpClose').onclick=()=>$('gamePicker').close();
 $('gpMore').onclick=open;
 $('gpBook').onclick=$('gpNotebook').onclick=notebook;
 $('gpLoad').onclick=()=>$('gpFile').click();
 $('gpFile').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  try{if(file.size>maxBytes)throw Error('LIMIT_4_MIB');const s=await file.text();if($('gamePicker').open)load(s)}catch(err){error(err)}
 };
 $('gpAccept').onclick=()=>{try{load($('gpText').value)}catch(err){error(err)}};
 }
 function grid(pack,i){
   const b=pack.boards[i],h=b.length,w=b[0].length,n=34;
   const parts=['<svg role="img" aria-label="'+T('Stan ','State ')+(i+1)+' · '+esc(tr(pack.labels[i]))+'" viewBox="0 0 '+(n*w)+' '+(n*h+15)+'">'];
   for(let x=0;x<w;x++){
    parts.push('<text text-anchor="middle" fill="#64878e" font-size="12" x="'+(x*n+17)+'" y="'+(h*n+12)+'">'+(x+1)+'</text>');
    for(let y=0;y<h;y++){
     const v=b[y][x],size=Math.min(22,Math.max(3,36/Math.max(1,Array.from(v).length)));
     parts.push('<rect x="'+(x*n+1)+'" y="'+(y*n+1)+'" width="32" height="32" rx="6" fill="'+(v?'#c2f0e2':'#dfebe9')+'"/>');
     if(v)parts.push('<text x="'+(x*n+17)+'" y="'+(y*n+17)+'" font-size="'+size+'" text-anchor="middle" dominant-baseline="central" fill="#11645c" font-weight="700">'+esc(v)+'</text>')
    }
   }
   return parts.join('')+'</svg>'
 }
 function actions(pack,now,pick){
   const list=$('packMoves');list.replaceChildren();
   pack.graph.edges.forEach(([u,v],k)=>{
     if(now!==u&&(pack.directed||now!==v))return;
     const dest=now===u?v:u;
     const b=kb(tr(pack.graph.moves[k]),()=>pick(dest));
     b.title=T('Stan ','State ')+(dest+1);list.append(b)
   });
   text('packTurn',list.childElementCount?T('Wybierz ruch','Choose a move'):T('Brak dalszych ruchów','No further moves'));
   const group=pack.classes[now];
   return tr(pack.labels[now])+(group?T(' · Klasa ',' · Class ')+group:'')
 }
 function captions(pack){
  return [pack.directed?T('Strzałka prowadzi do stanu po jednym legalnym ruchu. Kliknięcie dowolnego wierzchołka pozwala zbadać inną pozycję.','An arrow leads to the state after one legal move. Select any vertex to inspect another position.'):T('Każda linia oznacza jeden legalny ruch w obu kierunkach.','Each line is a legal move in either direction.'),
   T('Punkty to rzuty wektorów na dwie osie. Dwa różne stany mogą trafić w to samo miejsce.','Dots are vectors projected onto two axes. Different states can land at the same point.'),
   T('W każdym oknie wzdłuż PC1 szukamy spójnych grup stanów. Dwie grupy łączy wspólny stan.','Within each PC1 window we find connected groups of states. Groups are linked by a shared state.'),
   T('Kula obejmuje stany odległe o najwyżej ε krawędzi. Pomijamy kierunek. Dwie kule łączy wspólny stan.','A ball covers states up to ε edges away, ignoring direction. Balls are linked by a shared state.')];
 }
 function guide(pack){
   const v=pack.pca.variance,split=new Set(pack.classes).size>1;
   text('mIntroText',tr(pack.encoding)+' '+T('Odległość Hamminga to liczba różniących się bitów. Zmiany po wybraniu innego stanu zaznaczamy na pomarańczowo.','Hamming distance counts the bits that differ. Changed bits are outlined in orange when you switch states.'));
   const items=[
    [T('Które stany są dostępne?','Which states can we reach?'),esc(tr(pack.scope)),T('Przyciski ruchów korzystają z listy krawędzi. Wybór punktu na wykresie oraz „Wstecz” służą do eksploracji. Odległość na ekranie zależy od ułożenia rysunku.','The move buttons follow the edge list. Picking a point and using “Back” are ways to explore. Screen distances depend on the layout.')],
    [T('Co tracimy przy rzutowaniu?','What gets lost in projection?'),T('Analiza głównych składowych centruje wektory i wybiera prostopadłe osie największego rozrzutu. Bliskość w rzucie nie gwarantuje legalnego przejścia.','Principal component analysis centres the vectors and finds perpendicular axes of greatest spread. Proximity in projection does not guarantee a legal move.'),v[0]+v[1]===0?T('Wszystkie wektory są identyczne. Nie ma zmienności do wyjaśnienia.','All vectors are identical. There is no variance to explain.'):'PC1 · '+perc(v[0])+'  /  PC2 · '+perc(v[1])],
    [T('Jak powstają grupy?','Where do the groups come from?'),T('Uporządkuj stany według pierwszej składowej PCA. Podziel ich rangi na zachodzące na siebie okna. W każdym połącz sąsiadów z grafu ruchów bez uwzględniania kierunku. Każda spójna składowa daje węzeł.','Sort the states by PC1 and cover their ranks with overlapping windows. Within each window connect neighbours in the move graph, ignoring direction. Each connected component becomes a node.'),T('Liczba okien to górna granica dla każdej klasy. Krawędź między grupami oznacza wspólny stan.','The window count is an upper bound per class. An edge between groups means they share a state.')],
    [T('Jak mierzymy odległość?','How do we measure distance?'),T('Liczba krawędzi na najkrótszej drodze po pominięciu kierunku definiuje odległość. Wybieramy środki kul, aż pokryją wszystkie stany. Zwiększ promień i porównaj liczby węzłów.','Distance counts edges on a shortest path after ignoring direction. We choose ball centres until they cover all states. Increase the radius and compare the node counts.'),split?T('W obu metodach grupujących każdą klasę analizujemy osobno. Kule nie przekraczają granic klas.','Both grouping methods process each class separately. No ball spans classes.'):T('Dwie kule łączy wspólny stan. Odległość między rozłącznymi składowymi jest nieskończona.','Two balls are linked by a shared state. Distances between disconnected components are infinite.')]
   ];
   return items
 }
 return {get,options,grid,actions,guide,captions,tr,nstates,label,local}
})();
