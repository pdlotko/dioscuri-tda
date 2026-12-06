/* Game of Trees / Game of Graphs — catalogue-driven interface. © Paweł Dłotko. */
(function () {
  'use strict';
  const SETTINGS=window.GAME_SETTINGS, IS_TREE=SETTINGS.game==='trees';
  const MATH=IS_TREE?window.GoTMath:window.GoGMath;
  function initialize(DATA){
  const TASKS=DATA.tasks;
  const $=id=>document.getElementById(id);
  const STORAGE_KEY='pawel-dlotko-'+SETTINGS.game+'-catalogues-v2';
  const taskKey=t=>[SETTINGS.game,t.requiresConnected?'connected':'any',t.n,t.m,t.signature.join(',')].join('|');
  const WORDS={
    pl:{
      signature:'Sygnatura', signatureCaption:'Sygnatura zadania i Twojego grafu według długości ścieżki',
      conventionBrief:'Różne końce · bez powtarzania krawędzi', length:'Długość', target:'Cel', now:'Teraz', liveCounts:'Licz na bieżąco',
      previous:'Poprzednie', next:'Następne', chooseChallenge:'Wybierz zadanie', task:'Zadanie', points:'Punkty', connect:'Połącz', erase:'Usuń',
      undo:'Cofnij', redo:'Ponów', clear:'Wyczyść', check:'Sprawdź', emptyBoard:'Dotknij planszy, aby dodać punkt.',
      gestures:'Klik: punkt · Przeciągnij: połącz / przesuń · Dwuklik: usuń', resourcesLabel:'Pozostałe punkty i krawędzie',
      remainingPoints:'Pozostałe punkty', remainingEdges:'Pozostałe krawędzie', edgeLabel:'Krawędź', boardLabel:'Plansza do budowania grafu', pointLabel:'Punkt',
      pointLimit:'Wykorzystano punkty dostępne w tym zadaniu. Możesz je przesuwać lub usuwać.',
      edgeLimit:'Wykorzystano krawędzie dostępne w tym zadaniu. Usuń krawędź, aby dodać inną.',
      duplicate:'Te punkty są już połączone.', selfLoop:'Wybierz dwa różne punkty.', emptyCheck:'Dodaj punkty i połącz je.',
      invalid:'Sprawdź połączenia.', disconnected:'Połącz wszystkie części grafu.', correct:'Poprawny graf!', pointCount:'Punkty', edgeCount:'Krawędzie',
      howToPlay:'Jak grać', rules:'Zbuduj połączony graf o sygnaturze z wiersza „Cel”. Cykle są dozwolone. Każda para punktów może być połączona jedną krawędzią; punktu nie łączymy z nim samym.',
      signatureRule:'Kolumna 0 podaje liczbę punktów, 1 — krawędzi, a dalsze kolumny — ścieżek danej długości. Długość mierzymy liczbą użytych krawędzi.',
      pathRule:'Ścieżka łączy dwa różne punkty. Każdą krawędź wykorzystuje najwyżej raz; punkty mogą się powtarzać. Ścieżkę i jej odwrócenie liczymy raz. Różne ścieżki mogą wykorzystywać te same krawędzie.',
      gestureRule:'Kliknij lub dotknij pustego miejsca, aby dodać punkt. Przeciągnij punkt na drugi punkt, aby dodać krawędź, lub w puste miejsce, aby go przesunąć. Dwuklik lub podwójne dotknięcie usuwa punkt wraz z jego krawędziami albo wybraną krawędź. Liczniki pokazują, ile elementów pozostało.',
      geometryRule:'Możesz też przesunąć całą krawędź, przeciągając ją. Położenie i nazwy punktów nie wpływają na wynik; skrzyżowanie linii nie tworzy punktu.',
      pairTip:'Wybierz parę różnych punktów i znajdź wszystkie ścieżki między nimi bez powtarzania krawędzi. Zlicz je według długości. Powtórz dla każdej pary, każdą tylko raz. Zamkniętych ścieżek nie doliczamy. W matematyce taki przebieg nazywa się otwartym szlakiem.',
      hint:'Podpowiedź do zadania', nextHint:'Kolejna podpowiedź', allHints:'Podpowiedzi wyświetlone', keyboardTitle:'Klawiatura i przyciski',
      keyboardHelp:'Dodaj punkt przyciskiem i wybierz końce krawędzi z list. Klawiszem Tab wybierz punkt lub krawędź. Strzałki przesuwają punkt, a Delete lub Backspace usuwa wybrany element. Escape przerywa przeciąganie.',
      addPoint:'Dodaj punkt', firstPoint:'Pierwszy punkt', secondPoint:'Drugi punkt', exampleSolutions:'Rozwiązania',
      exampleNote:'Przesunięcie punktów lub zmiana ich nazw nie tworzy nowego rozwiązania. Wstawiony przykład możesz usunąć przyciskiem „Cofnij”, przywracając swoją planszę.',
      exampleLabel:'Rozwiązanie', loadSolution:'Wstaw na planszę', solutionLoaded:'Przykład jest na planszy. „Cofnij” przywróci poprzedni układ.',
      currentSolution:'Twój obecny graf', degreeLabel:'Stopnie punktów', simpleCycles:'Cykle proste', cycleRankLabel:'Cykle niezależne',
      scrollSignature:'Przesuń tabelę w bok, aby zobaczyć dalsze długości.', catalogueHeading:'O zadaniach',
      catalogueNote:'',
      cycleNote:'Liczby cykli są podpowiedzią o pokazanym przykładzie, a nie dodatkowym warunkiem zadania. Cykl prosty ma co najmniej 3 krawędzie; wraca do początku, a pozostałe punkty odwiedza tylko raz. Liczba cykli niezależnych wynosi krawędzie − punkty + liczba spójnych części; nie musi być równa liczbie wszystkich cykli prostych.',
      lengthZero:'0 — liczba punktów', lengthOne:'1 — liczba krawędzi'
    },
    en:{
      signature:'Signature', signatureCaption:'Target and current graph signatures by trail length',
      conventionBrief:'Different endpoints · no repeated edges', length:'Length', target:'Target', now:'Now', liveCounts:'Live counts',
      previous:'Previous', next:'Next', chooseChallenge:'Choose a challenge', task:'Challenge', points:'Points', connect:'Connect', erase:'Delete',
      undo:'Undo', redo:'Redo', clear:'Clear', check:'Check', emptyBoard:'Tap the board to add a point.',
      gestures:'Tap: point · Drag: connect / move · Double tap: delete', resourcesLabel:'Remaining points and edges',
      remainingPoints:'Points remaining', remainingEdges:'Edges remaining', edgeLabel:'Edge', boardLabel:'Graph building board', pointLabel:'Point',
      pointLimit:'All points for this challenge are in use. You can move or delete them.',
      edgeLimit:'All edges for this challenge are in use. Delete an edge to add another.',
      duplicate:'These points are already connected.', selfLoop:'Choose two different points.', emptyCheck:'Add points and connect them.',
      invalid:'Check the connections.', disconnected:'Connect all parts of the graph.', correct:'Correct graph!', pointCount:'Points', edgeCount:'Edges',
      howToPlay:'How to play', rules:'Build a connected graph matching the Target signature. Cycles are allowed. Each pair of points can have one edge; a point cannot connect to itself.',
      signatureRule:'Column 0 gives the number of points, 1 the edges, and later columns the trails of that length. Length is the number of edges used.',
      pathRule:'A trail joins two different points. It uses each edge at most once; points may repeat. Count a trail and its reverse once. Different trails may use the same edges.',
      gestureRule:'Click or tap an empty space to add a point. Drag a point onto another point to add an edge, or into an empty space to move it. Double-click or double-tap a point to delete it and its edges, or an edge to delete it. The counters show how many elements remain.',
      geometryRule:'You can also drag an entire edge to move it. Point positions and names do not affect the result; crossing lines do not create a point.',
      pairTip:'Choose two different points and find every trail between them without repeating an edge. Count them by length. Repeat for every pair, considering each pair once. Do not count closed trails.',
      hint:'Hint for this challenge', nextHint:'Next hint', allHints:'Hints shown', keyboardTitle:'Keyboard and buttons',
      keyboardHelp:'Add a point with the button and choose edge endpoints from the lists. Use Tab to focus a point or edge. Arrow keys move a point; Delete or Backspace removes the focused item. Escape cancels a drag.',
      addPoint:'Add a point', firstPoint:'First point', secondPoint:'Second point', exampleSolutions:'Solutions',
      exampleNote:'Moving or renaming points does not create a new solution. After loading an example, use Undo to restore your own board.',
      exampleLabel:'Solution', loadSolution:'Load onto board', solutionLoaded:'Example loaded. Undo restores your previous board.',
      currentSolution:'Your current graph', degreeLabel:'Point degrees', simpleCycles:'Simple cycles', cycleRankLabel:'Independent cycles',
      scrollSignature:'Scroll the table sideways to see the remaining lengths.', catalogueHeading:'About the challenges',
      catalogueNote:'',
      cycleNote:'Cycle counts describe the example shown; they are a hint, not an extra target. A simple cycle has at least 3 edges; it returns to its start and visits every other point once. The number of independent cycles is edges − points + connected components; this need not equal the total number of simple cycles.',
      lengthZero:'0 — number of points', lengthOne:'1 — number of edges'
    }
  };
  if(IS_TREE){
    Object.assign(WORDS.pl,{
      signatureCaption:'Sygnatura zadania i Twojego drzewa według długości ścieżki',conventionBrief:'Bez powtarzania punktów',boardLabel:'Plansza do budowania drzewa',
      correct:'Poprawne drzewo!',cycle:'Usuń cykl — drzewo nie może zawierać cyklu.',disconnected:'Połącz wszystkie części drzewa.',
      rules:'Zbuduj połączone drzewo bez cykli. Jego sygnatura ma być taka jak w wierszu „Cel”.',
      pathRule:'Ścieżka nie powtarza punktów. Jej długość to liczba krawędzi. Ścieżkę i jej odwrócenie liczymy raz. Różne ścieżki mogą wykorzystywać te same krawędzie.',
      pairTip:'W drzewie każdą parę różnych punktów łączy dokładnie jedna ścieżka. Jaka jest jej długość? Sprawdź każdą parę tylko raz i zlicz ścieżki każdej długości.'
    });
    Object.assign(WORDS.en,{
      signatureCaption:'Target and current tree signatures by path length',conventionBrief:'No repeated points',boardLabel:'Tree building board',
      correct:'Correct tree!',cycle:'Remove the cycle — a tree cannot contain one.',disconnected:'Connect all parts of the tree.',
      rules:'Build a connected tree with no cycles. Match the signature in the Target row.',
      pathRule:'A path never repeats a point. Its length is its number of edges. Count a path and its reverse once. Different paths may use the same edges.',
      pairTip:'Every pair of different points in a tree has exactly one path between them. How long is it? Check each pair once and count the paths of each length.'
    });
  }else if(!DATA.connectedOnly){
    WORDS.pl.rules='Zbuduj graf o sygnaturze z wiersza „Cel”. W tym zestawie graf może mieć kilka niepołączonych części i izolowane punkty. Cykle są dozwolone. Każda para różnych punktów może być połączona jedną krawędzią.';
    WORDS.en.rules='Build a graph matching the Target signature. This set allows disconnected parts and isolated points. Cycles are allowed. Each pair of different points can have one edge.';
  }
  const referenceCount=TASKS.reduce((sum,t)=>sum+t.solutions.length,0);
  const allComplete=TASKS.every(t=>t.complete);
  WORDS.pl.catalogueNote='Liczba zadań w wczytanym katalogu: '+TASKS.length+'. Liczba rysunków rozwiązań: '+referenceCount+'. '+(allComplete?'Każde zadanie ma pełną listę nieizomorficznych rozwiązań.':'Dla części zadań katalog podaje tylko znane rozwiązania; ich listy są odpowiednio oznaczone.')+' Gra akceptuje każdy graf spełniający zasady zestawu i całą zadaną sygnaturę. Położenie punktów nie wpływa na wynik.';
  WORDS.en.catalogueNote='Challenges in the loaded catalogue: '+TASKS.length+'. Solution drawings: '+referenceCount+'. '+(allComplete?'Every challenge has a complete list of non-isomorphic solutions.':'Some challenges list known solutions only; their lists are labelled accordingly.')+' The game accepts every graph satisfying the set rules and the full target signature. Point positions do not affect the result.';
  let saved={};
  try{saved=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}')||{};}catch(_){}
  if(!saved||typeof saved!=='object'||Array.isArray(saved))saved={};
  // Migrate prior built-in catalogues only; new files are keyed by mathematics.
  if(!Object.keys(saved).length&&DATA.catalogueId.startsWith(SETTINGS.game+'-original-')){
    const legacyKey=IS_TREE?'pawel-dlotko-trees-simple-v2':'pawel-dlotko-graphs-open-trails-v1';
    try{
      const legacy=JSON.parse(localStorage.getItem(legacyKey)||'{}');
      if(legacy&&typeof legacy==='object'){
        saved={lang:legacy.lang,boards:{},progress:{}};
        TASKS.forEach(t=>{if(legacy.boards?.[t.id])saved.boards[taskKey(t)]=legacy.boards[t.id];if(legacy.progress?.[t.id])saved.progress[taskKey(t)]=true;});
        if(Number.isInteger(legacy.index)&&TASKS[legacy.index])saved.selectedTaskKey=taskKey(TASKS[legacy.index]);
      }
    }catch(_){}
  }
  const params=new URLSearchParams(location.search);
  let lang=params.get('lang')==='en'?'en':params.get('lang')==='pl'?'pl':saved.lang==='en'?'en':'pl';
  const requestedTask=Number(params.get('task'));
  const restoredIndex=TASKS.findIndex(t=>taskKey(t)===saved.selectedTaskKey);
  let index=params.has('task')&&Number.isInteger(requestedTask)&&requestedTask>=1&&requestedTask<=TASKS.length?requestedTask-1:Math.max(0,restoredIndex);
  const boards=saved.boards&&typeof saved.boards==='object'&&!Array.isArray(saved.boards)?saved.boards:{};
  const progress=saved.progress&&typeof saved.progress==='object'&&!Array.isArray(saved.progress)?saved.progress:{};
  let nodes=[],edges=[],helpLevel=0,solutionUsed=false,live=false,checked=false;
  let undoStack=[],redoStack=[],gesture=null,preview=null,analysis=null,lastTap=null,lastAnalysisKey=null,lastNavigationKey=null;
  const board=$('board'),tr=k=>WORDS[lang][k]||k,target=()=>TASKS[index],key=()=>taskKey(target());
  const clamp=n=>Math.max(0,Math.min(1,n)),copy=v=>JSON.parse(JSON.stringify(v));
  const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const snapshot=()=>({nodes:copy(nodes),edges:copy(edges)});
  function notice(text){$('notice').textContent=text;}
  function cancelGesture(){if(gesture)finishPointer({pointerId:gesture.pointer},true);}
  function store(){
    cancelGesture();boards[key()]={...snapshot(),helpLevel,solutionUsed,live};
    try{localStorage.setItem(STORAGE_KEY,JSON.stringify({lang,selectedTaskKey:key(),boards,progress}));}catch(_){}
  }
  function loadBoard(){
    const state=boards[key()];nodes=[];edges=[];helpLevel=0;solutionUsed=false;live=false;
    if(state&&typeof state==='object'&&Array.isArray(state.nodes)&&Array.isArray(state.edges)){
      const valid=state.nodes.length<=target().n&&state.edges.length<=target().m&&state.nodes.every(n=>n&&Number.isSafeInteger(n.id)&&Number.isFinite(n.x)&&Number.isFinite(n.y));
      if(valid&&MATH.analyze(state.nodes,state.edges).errors.length===0){
        nodes=state.nodes.map(n=>({id:n.id,x:clamp(n.x),y:clamp(n.y)}));edges=copy(state.edges);helpLevel=Number.isInteger(state.helpLevel)?Math.max(0,Math.min(2,state.helpLevel)):0;solutionUsed=state.solutionUsed===true;live=state.live===true;
      }
    }
    checked=false;undoStack=[];redoStack=[];gesture=null;preview=null;lastTap=null;
    $('examples').open=false;$('solution-panel').innerHTML='';$('result').hidden=true;notice('');renderAll();
  }
  function recalc(){
    const structuralKey=JSON.stringify([nodes.map(n=>n.id),edges]);
    if(structuralKey!==lastAnalysisKey){analysis=MATH.analyze(nodes,edges);lastAnalysisKey=structuralKey;}
  }
  function finishChange(before){
    if(JSON.stringify(before)===JSON.stringify(snapshot()))return false;
    undoStack.push(before);if(undoStack.length>80)undoStack.shift();redoStack=[];lastTap=null;checked=false;$('result').hidden=true;notice('');recalc();store();renderAll();return true;
  }
  function commit(change){cancelGesture();const before=snapshot();change();return finishChange(before);}
  function addPoint(p){
    if(nodes.length>=target().n){notice(tr('pointLimit'));return false;}
    let id=0;while(nodes.some(n=>n.id===id))id++;
    return commit(()=>nodes.push({id,x:p.x,y:p.y}));
  }
  function addEdge(a,b){
    if(a===b){notice(tr('selfLoop'));return false;}
    if(!nodes.some(n=>n.id===a)||!nodes.some(n=>n.id===b)){notice(tr('invalid'));return false;}
    if(edges.some(e=>(e[0]===a&&e[1]===b)||(e[0]===b&&e[1]===a))){notice(tr('duplicate'));return false;}
    if(edges.length>=target().m){notice(tr('edgeLimit'));return false;}
    return commit(()=>edges.push([a,b]));
  }
  function removeNode(id){return commit(()=>{nodes=nodes.filter(n=>n.id!==id);edges=edges.filter(e=>!e.includes(id));});}
  function removeEdge(a,b){return commit(()=>{edges=edges.filter(e=>!((e[0]===a&&e[1]===b)||(e[0]===b&&e[1]===a)));});}
  function renderResources(){
    const t=target();
    $('empty-state').textContent=t.n===0?(lang==='pl'?'To zadanie wymaga pustego grafu. Naciśnij „Sprawdź”.':'This challenge needs an empty graph. Press Check.'):tr('emptyBoard');
    [['points',nodes.length,t.n],['edges',edges.length,t.m]].forEach(([name,used,total])=>{
      $(name+'-remaining').textContent=Math.max(0,total-used);$(name+'-total').textContent=total;
      const excess=$(name+'-excess');excess.hidden=used<=total;excess.textContent=used>total?(lang==='pl'?`Nadmiar: ${used-total}`:`Extra: ${used-total}`):'';
    });
    $('resources').setAttribute('aria-label',tr('resourcesLabel'));
    $('gesture-instruction').textContent=tr('gestures');board.setAttribute('aria-label',tr('boardLabel'));$('editor').setAttribute('aria-label',tr('boardLabel'));
  }
  function bounds(){const r=board.getBoundingClientRect();return{w:Math.max(100,r.width),h:Math.max(100,r.height),left:r.left,top:r.top,pad:26};}
  function pixels(n,b){return{x:b.pad+n.x*(b.w-2*b.pad),y:b.pad+n.y*(b.h-2*b.pad)};}
  function point(event){const b=bounds();return{x:clamp((event.clientX-b.left-b.pad)/(b.w-2*b.pad)),y:clamp((event.clientY-b.top-b.pad)/(b.h-2*b.pad))};}
  function edgeKey(a,b){return a<b?`${a}-${b}`:`${b}-${a}`;}
  function renderBoard(){
    const active=document.activeElement,focusNode=active?.getAttribute('data-node'),focusEdge=active?.getAttribute('data-edge-key');
    const b=bounds();board.setAttribute('viewBox',`0 0 ${b.w} ${b.h}`);
    const positions=new Map(nodes.map(n=>[n.id,pixels(n,b)])),labels=new Map(nodes.map((n,i)=>[n.id,String.fromCharCode(65+i)]));let html='';
    edges.forEach((e,i)=>{const a=positions.get(e[0]),c=positions.get(e[1]);if(!a||!c)return;html+=`<g class="graph-edge" data-edge="${i}" data-edge-key="${edgeKey(...e)}" role="button" tabindex="0" aria-label="${esc(tr('edgeLabel'))} ${labels.get(e[0])}–${labels.get(e[1])}"><line class="edge-hit" x1="${a.x}" y1="${a.y}" x2="${c.x}" y2="${c.y}" stroke="transparent" stroke-width="44" pointer-events="stroke"/><line class="edge-visible" x1="${a.x}" y1="${a.y}" x2="${c.x}" y2="${c.y}"/></g>`;});
    if(preview){const a=pixels(preview.from,b),c=pixels(preview.to,b);html+=`<line class="edge-preview" x1="${a.x}" y1="${a.y}" x2="${c.x}" y2="${c.y}"/>`;}
    nodes.forEach((n,i)=>{const p=positions.get(n.id),letter=String.fromCharCode(65+i),classes='graph-node'+(preview?.target===n.id?' connection-target':'')+(gesture?.id===n.id&&gesture.moved?' dragging':'');html+=`<g class="${classes}" data-node="${n.id}" transform="translate(${p.x} ${p.y})" role="button" tabindex="0" aria-label="${esc(tr('pointLabel'))} ${letter}"><circle class="node-halo" r="23"/><circle class="node-circle" r="15"/><text class="node-label" text-anchor="middle" dominant-baseline="central">${letter}</text></g>`;});
    board.innerHTML=html;$('empty-state').hidden=nodes.length>0;
    if(focusNode!==null&&focusNode!==undefined)board.querySelector(`[data-node="${focusNode}"]`)?.focus({preventScroll:true});
    else if(focusEdge!==null&&focusEdge!==undefined)board.querySelector(`[data-edge-key="${focusEdge}"]`)?.focus({preventScroll:true});
  }
  function renderNavigation(){
    const navigationKey=JSON.stringify([index,lang,progress]);
    if(navigationKey===lastNavigationKey)return;lastNavigationKey=navigationKey;
    $('puzzle-select').innerHTML=TASKS.map((t,i)=>`<option value="${i}"${i===index?' selected':''}>${i+1} / ${TASKS.length}${progress[taskKey(t)]?' ✓':''}</option>`).join('');
    $('previous').disabled=index===0;$('next').disabled=index===TASKS.length-1;$('challenge-navigation').setAttribute('aria-label',tr('chooseChallenge'));
  }
  function renderSignature(){
    const t=target(),cols=Math.max(t.m+1,live?analysis.signature.length:0),values=[...t.signature,...(live?analysis.signature:[])];
    const digits=Math.max(1,...values.map(v=>String(v).length)),table=$('signature-table');
    table.style.setProperty('--cols',cols);table.style.setProperty('--cell-width',Math.max(28,digits*13+10)+'px');table.dataset.compact=String(cols>=7);
    $('signature-columns').innerHTML='<col>'+Array(cols).fill('<col>').join('');
    $('signature-head').innerHTML=`<tr><th scope="col">${tr('length')}</th>${Array.from({length:cols},(_,k)=>`<th scope="col"${k<2?` title="${esc(tr(k===0?'lengthZero':'lengthOne'))}"`:''}>${k}</th>`).join('')}</tr>`;
    $('signature-rows').innerHTML=`<tr class="target-row"><th scope="row">${tr('target')}</th>${Array.from({length:cols},(_,k)=>`<td data-target-length="${k}">${t.signature[k]||0}</td>`).join('')}</tr>`+(live?`<tr class="current-row"><th scope="row">${tr('now')}</th>${Array.from({length:cols},(_,k)=>{const a=analysis.signature[k]||0,v=t.signature[k]||0;return`<td data-current-length="${k}" class="${a===v?'good':'off'}">${a}</td>`;}).join('')}</tr>`:'');
    $('live-counts').checked=live;
    requestAnimationFrame(updateSignatureOverflow);
  }
  function updateSignatureOverflow(){
    const scroller=$('signature-scroll');
    $('signature-scroll-hint').hidden=scroller.scrollWidth<=scroller.clientWidth+2;
  }
  function miniGraph(solution,number){
    const t=target(),layout=solution.layout,xy=Array.from({length:t.n},(_,i)=>{
      const p=layout&&layout[i];
      return p&&p.length===2?{x:30+clamp(p[0])*300,y:25+clamp(p[1])*220}:{x:180+130*Math.cos(i*2*Math.PI/t.n),y:135+95*Math.sin(i*2*Math.PI/t.n)};
    });
    const label=tr('exampleLabel')+' '+number+'; '+tr('task')+' '+(index+1);
    let drawing='<svg class="mini-graph" viewBox="0 0 360 270" role="img" aria-label="'+esc(label)+'"><title>'+esc(label)+'</title>';
    drawing+=solution.edges.map(e=>'<line x1="'+xy[e[0]].x+'" y1="'+xy[e[0]].y+'" x2="'+xy[e[1]].x+'" y2="'+xy[e[1]].y+'" stroke="#367b54" stroke-width="3"/>').join('');
    drawing+=xy.map((p,i)=>'<circle cx="'+p.x+'" cy="'+p.y+'" r="13" fill="#17362b" stroke="white" stroke-width="2"/><text x="'+p.x+'" y="'+p.y+'" text-anchor="middle" dominant-baseline="central" fill="white" font-size="13" font-weight="700">'+String.fromCharCode(65+i)+'</text>').join('');
    if(t.n===0)drawing+='<text x="180" y="135" text-anchor="middle" fill="#52695d" font-size="18">'+(lang==='pl'?'Graf pusty':'Empty graph')+'</text>';
    return drawing+'</svg>';
  }
  function matchingSolution(){
    const t=target();
    if(!MATH.matches(analysis,t,SETTINGS.game))return -1;
    const renumber=new Map(nodes.map((n,i)=>[n.id,i]));
    const current=edges.map(e=>e.map(id=>renumber.get(id)));
    return t.solutions.findIndex(s=>MATH.isomorphic(t.n,current,s.edges));
  }
  function loadSolution(number){
    const solution=target().solutions[number];
    if(!solution)return;
    const changed=commit(()=>{
      nodes=Array.from({length:target().n},(_,id)=>({id,x:clamp(solution.layout[id][0]),y:clamp(solution.layout[id][1])}));
      edges=copy(solution.edges);
    });
    solutionUsed=true;store();renderHelp();
    if(changed)notice(tr('solutionLoaded'));
    $('board-wrap').scrollIntoView({behavior:'smooth',block:'center'});
    board.focus({preventScroll:true});
  }
  function renderHelp(){
    const t=target(),panel=$('hint-panel'),example=t.solutions[0];panel.hidden=helpLevel===0;
    $('hint').textContent=tr(helpLevel===0?'hint':helpLevel===1?'nextHint':'allHints');$('hint').disabled=helpLevel>=2;
    let text='';
    if(helpLevel>=1){
      if(IS_TREE){
        const longest=t.signature.length-1;
        text=t.n===1?(lang==='pl'?'To drzewo składa się z jednego punktu.':'This tree consists of one point.'):(lang==='pl'?'Najdłuższa ścieżka ma długość '+longest+'. Zacznij od takiej ścieżki.':'The longest path has length '+longest+'. Start with a path of that length.');
      }else{
        const cycles=example.cycleCount,triangles=example.cycleSignature[3]||0;
        text=lang==='pl'?'W jednym z rozwiązań liczba cykli prostych to '+cycles+', a liczba trójkątów to '+triangles+'.':'In one solution, the number of simple cycles is '+cycles+' and the number of triangles is '+triangles+'.';
      }
    }
    if(helpLevel>=2)text+=' '+(lang==='pl'?'Stopnie punktów w tym rozwiązaniu: ':'Point degrees in that solution: ')+(example.degrees.join(', ')||'—')+'.';
    panel.textContent=text;
    $('solutions-count').textContent='('+t.solutions.length+')';
    if(t.complete){
      $('example-label').textContent=lang==='pl'?
        (t.solutions.length===1?'To zadanie ma dokładnie jedno rozwiązanie, z dokładnością do izomorfizmu.':'Pełna lista nieizomorficznych rozwiązań. Liczba rozwiązań: '+t.solutions.length+'.'):
        (t.solutions.length===1?'This challenge has exactly one solution, up to isomorphism.':'Complete list of non-isomorphic solutions. Number of solutions: '+t.solutions.length+'.');
    }else{
      $('example-label').textContent=lang==='pl'?'Znane rozwiązania z katalogu: '+t.solutions.length+'. Lista nie jest oznaczona jako kompletna.':'Known solutions in this catalogue: '+t.solutions.length+'. This list is not marked as complete.';
    }
    if($('examples').open){
      const found=matchingSolution();
      $('solution-panel').innerHTML=t.solutions.map((solution,i)=>{
        const selected=i===found;
        return '<article class="solution-card'+(selected?' solution-current':'')+'"><div class="solution-card-heading"><h3>'+tr('exampleLabel')+' '+(i+1)+'</h3>'+(selected?'<span class="current-badge">'+tr('currentSolution')+'</span>':'')+'</div>'+miniGraph(solution,i+1)+'<p class="solution-facts">'+tr('degreeLabel')+': '+(solution.degrees.join(', ')||'—')+'<br>'+tr('simpleCycles')+': '+solution.cycleCount+' · '+tr('cycleRankLabel')+': '+solution.cycleRank+'</p><button type="button" data-load-solution="'+i+'">'+tr('loadSolution')+'</button></article>';
      }).join('');
      $('solution-panel').querySelectorAll('[data-load-solution]').forEach(button=>button.addEventListener('click',()=>loadSolution(Number(button.dataset.loadSolution))));
    }else $('solution-panel').innerHTML='';
  }
  function renderEndpoints(){
    const a=$('endpoint-a'),b=$('endpoint-b'),oldA=a.value,oldB=b.value,opts=nodes.map((n,i)=>`<option value="${n.id}">${String.fromCharCode(65+i)}</option>`).join('');a.innerHTML=opts;b.innerHTML=opts;
    if(nodes.some(n=>String(n.id)===oldA))a.value=oldA;
    if(nodes.some(n=>String(n.id)===oldB))b.value=oldB;else if(nodes.length>1)b.selectedIndex=1;
    updateEndpointButtons();
  }
  function updateEndpointButtons(){
    const a=Number($('endpoint-a').value),b=Number($('endpoint-b').value);
    $('connect-points').disabled=nodes.length<2||a===b||edges.length>=target().m||edges.some(e=>(e[0]===a&&e[1]===b)||(e[0]===b&&e[1]===a));$('add-point').disabled=nodes.length>=target().n;
  }
  function renderAll(){
    recalc();document.documentElement.lang=lang;document.title=IS_TREE?'Game of Trees':'Game of Graphs';
    document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=tr(el.dataset.i18n));
    ['pl','en'].forEach(l=>$('lang-'+l).setAttribute('aria-pressed',String(lang===l)));
    $('undo').disabled=undoStack.length===0;$('redo').disabled=redoStack.length===0;$('reset').disabled=nodes.length===0;
    renderNavigation();renderSignature();renderResources();renderBoard();renderHelp();renderEndpoints();
  }
  function check(record=true){
    notice('');recalc();checked=true;const t=target();let message='',success=false;
    if(!nodes.length&&t.n>0)message=tr('emptyCheck');
    else if(analysis.errors.length)message=tr('invalid');
    else if(IS_TREE&&analysis.hasCycle)message=tr('cycle');
    else if(t.requiresConnected&&!analysis.isConnected)message=tr('disconnected');
    else if(nodes.length!==t.n)message=`${tr('pointCount')}: ${nodes.length} / ${t.n}.`;
    else if(edges.length!==t.m)message=`${tr('edgeCount')}: ${edges.length} / ${t.m}.`;
    else if(MATH.matches(analysis,t,SETTINGS.game)){success=true;message=tr('correct');const found=matchingSolution();if(t.solutions.length>1&&found>=0)message+=' '+tr('exampleLabel')+' '+(found+1)+' / '+t.solutions.length+'.';if(record){progress[key()]=true;store();renderNavigation();}}
    else{const max=Math.max(t.signature.length,analysis.signature.length);let k=2;while(k<max&&(t.signature[k]||0)===(analysis.signature[k]||0))k++;message=lang==='pl'?`Ścieżki długości ${k}: ${analysis.signature[k]||0} / ${t.signature[k]||0}.`:`${IS_TREE?'Paths':'Trails'} of length ${k}: ${analysis.signature[k]||0} / ${t.signature[k]||0}.`;}
    $('result').hidden=false;$('result').className='result'+(success?' success':'');$('result').textContent=message;renderSignature();renderHelp();
  }
  function switchPuzzle(next){const destination=Math.max(0,Math.min(TASKS.length-1,next));if(destination===index)return;cancelGesture();store();index=destination;loadBoard();store();}
  function undo(){cancelGesture();lastTap=null;if(!undoStack.length)return;redoStack.push(snapshot());const p=undoStack.pop();nodes=p.nodes;edges=p.edges;preview=null;checked=false;$('result').hidden=true;notice('');store();renderAll();}
  function redo(){cancelGesture();lastTap=null;if(!redoStack.length)return;undoStack.push(snapshot());const p=redoStack.pop();nodes=p.nodes;edges=p.edges;preview=null;checked=false;$('result').hidden=true;notice('');store();renderAll();}
  function hitNode(event,ignore=null,radius=28){
    const b=bounds();let closest=null,best=radius;
    for(const n of nodes){if(n.id===ignore)continue;const p=pixels(n,b),d=Math.hypot(event.clientX-b.left-p.x,event.clientY-b.top-p.y);if(d<best){best=d;closest=n.id;}}
    return closest;
  }
  function updateGesture(event){
    const g=gesture;if(!g||g.pointer!==event.pointerId)return;
    g.moved=g.moved||Math.hypot(event.clientX-g.cx,event.clientY-g.cy)>6;
    if(!g.moved)return;
    lastTap=null;
    if(g.kind!=='node'&&g.kind!=='move-edge')return;
    const p=point(event),initial=g.before.nodes.filter(n=>g.ids.includes(n.id));
    let dx=p.x-g.start.x,dy=p.y-g.start.y;
    dx=Math.max(-Math.min(...initial.map(n=>n.x)),Math.min(dx,1-Math.max(...initial.map(n=>n.x))));
    dy=Math.max(-Math.min(...initial.map(n=>n.y)),Math.min(dy,1-Math.max(...initial.map(n=>n.y))));
    nodes=g.before.nodes.map(n=>g.ids.includes(n.id)?{...n,x:n.x+dx,y:n.y+dy}:{...n});
    if(g.kind==='node'){
      const other=hitNode(event,g.id),original=g.before.nodes.find(n=>n.id===g.id);
      if(other!==null){nodes=copy(g.before.nodes);preview={from:original,to:nodes.find(n=>n.id===other),target:other};}
      else preview={from:original,to:nodes.find(n=>n.id===g.id),target:null};
    }
    renderBoard();
  }
  board.addEventListener('pointerdown',event=>{
    if(event.button!==0||event.isPrimary===false||gesture)return;event.preventDefault();
    const nodeEl=event.target.closest('[data-node]'),edgeEl=event.target.closest('[data-edge]');
    const id=nodeEl?Number(nodeEl.dataset.node):hitNode(event,null,23),edgeIndex=id===null&&edgeEl?Number(edgeEl.dataset.edge):null;
    const focusEl=id!==null?board.querySelector(`[data-node="${id}"]`):edgeEl||board;focusEl.focus({preventScroll:true});
    gesture={pointer:event.pointerId,start:point(event),cx:event.clientX,cy:event.clientY,moved:false,before:snapshot(),id,edgeIndex,kind:id!==null?'node':edgeIndex!==null?'move-edge':'blank'};
    if(id!==null)gesture.ids=[id];else if(edgeIndex!==null)gesture.ids=edges[edgeIndex].slice();else lastTap=null;
    board.setPointerCapture(event.pointerId);
  });
  board.addEventListener('pointermove',event=>{if(!gesture||gesture.pointer!==event.pointerId)return;event.preventDefault();updateGesture(event);});
  function tapEntity(g,event){
    const e=g.edgeIndex!==null?g.before.edges[g.edgeIndex]:null,identity=g.id!==null?`node:${g.id}`:e?`edge:${edgeKey(...e)}`:null;
    if(!identity){lastTap=null;return;}
    const time=performance.now(),pointerType=event.pointerType||'mouse';
    if(lastTap&&lastTap.identity===identity&&lastTap.pointerType===pointerType&&time-lastTap.time<=420&&Math.hypot(event.clientX-lastTap.x,event.clientY-lastTap.y)<=24){
      lastTap=null;if(g.id!==null)removeNode(g.id);else removeEdge(...e);board.focus({preventScroll:true});
    }else lastTap={identity,time,x:event.clientX,y:event.clientY,pointerType};
  }
  function finishPointer(event,cancelled){
    if(!gesture||gesture.pointer!==event.pointerId)return;
    if(!cancelled)updateGesture(event);
    const g=gesture,other=preview?.target??null;gesture=null;preview=null;
    if(board.hasPointerCapture(event.pointerId))board.releasePointerCapture(event.pointerId);
    if(cancelled){lastTap=null;nodes=g.before.nodes;edges=g.before.edges;renderBoard();return;}
    if(g.moved){
      lastTap=null;
      if(g.kind==='node'&&other!==null){nodes=g.before.nodes;edges=g.before.edges;addEdge(g.id,other);renderBoard();}
      else if(g.kind==='node'||g.kind==='move-edge'){if(!finishChange(g.before))renderBoard();}
      else renderBoard();
      return;
    }
    if(g.kind==='blank')addPoint(point(event));else tapEntity(g,event);
  }
  board.addEventListener('pointerup',e=>finishPointer(e,false));board.addEventListener('pointercancel',e=>finishPointer(e,true));board.addEventListener('lostpointercapture',e=>finishPointer(e,true));
  // Use semantic pointer taps: the SVG children are redrawn while dragging.
  board.addEventListener('dblclick',event=>{event.preventDefault();event.stopPropagation();});
  board.addEventListener('keydown',event=>{
    const el=event.target.closest('[data-node]'),edgeEl=event.target.closest('[data-edge]');
    if(!el&&!edgeEl)return;
    if(event.key==='Delete'||event.key==='Backspace'){
      event.preventDefault();if(el)removeNode(Number(el.dataset.node));else{const e=edges[Number(edgeEl.dataset.edge)];if(e)removeEdge(...e);}board.focus({preventScroll:true});
    }else if(el&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)){
      event.preventDefault();const id=Number(el.dataset.node),step=event.shiftKey ? .06 : .02;
      commit(()=>{const n=nodes.find(n=>n.id===id);n.x=clamp(n.x+(event.key==='ArrowLeft'?-step:event.key==='ArrowRight'?step:0));n.y=clamp(n.y+(event.key==='ArrowUp'?-step:event.key==='ArrowDown'?step:0));});board.querySelector(`[data-node="${id}"]`)?.focus({preventScroll:true});
    }
  });
  ['pl','en'].forEach(l=>$('lang-'+l).addEventListener('click',()=>{cancelGesture();const hadResult=!$('result').hidden;lang=l;notice('');store();renderAll();if(hadResult)check(false);}));
  $('puzzle-select').addEventListener('change',e=>switchPuzzle(Number(e.target.value)));
  $('previous').addEventListener('click',()=>switchPuzzle(index-1));$('next').addEventListener('click',()=>switchPuzzle(index+1));
  $('check').addEventListener('click',()=>{cancelGesture();check();});$('undo').addEventListener('click',undo);$('redo').addEventListener('click',redo);$('reset').addEventListener('click',()=>commit(()=>{nodes=[];edges=[];}));
  $('live-counts').addEventListener('change',e=>{live=e.target.checked;store();renderSignature();});
  $('hint').addEventListener('click',()=>{helpLevel=Math.min(2,helpLevel+1);store();renderHelp();});
  $('examples').addEventListener('toggle',()=>{if($('examples').open){solutionUsed=true;store();}renderHelp();});
  $('add-point').addEventListener('click',()=>{const i=nodes.length,a=i*2.399963;addPoint(i===0?{x:.5,y:.5}:{x:.5+.27*Math.cos(a),y:.5+.27*Math.sin(a)});});
  $('connect-points').addEventListener('click',()=>addEdge(Number($('endpoint-a').value),Number($('endpoint-b').value)));
  ['endpoint-a','endpoint-b'].forEach(id=>$(id).addEventListener('change',updateEndpointButtons));
  document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)){e.preventDefault();e.shiftKey?redo():undo();}if(e.key==='Escape'){cancelGesture();lastTap=null;preview=null;renderBoard();}});
  if(SETTINGS.logoDataUri)$('brand-logo').src=SETTINGS.logoDataUri;
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>{renderBoard();updateSignatureOverflow();}).observe($('board-wrap'));else window.addEventListener('resize',()=>{renderBoard();updateSignatureOverflow();});
  loadBoard();store();
  window[IS_TREE?'GameOfTrees':'GameOfGraphs']=Object.freeze({version:IS_TREE?'3.0.0':'2.0.0',getState:()=>({mode:SETTINGS.game,catalogueId:DATA.catalogueId,lang,challenge:target().id,nodes:copy(nodes),edges:copy(edges),analysis:copy(analysis),remaining:{points:Math.max(0,target().n-nodes.length),edges:Math.max(0,target().m-edges.length)},live,helpLevel,solutionUsed,solutionCount:target().solutions.length})});
  }
  window.GameCatalogue.start({game:SETTINGS.game,defaultCatalogue:SETTINGS.defaultCatalogue,initialCatalogue:SETTINGS.initialCatalogue,engine:MATH}).then(initialize).catch(error=>{
    document.getElementById('game-content').hidden=true;
    document.getElementById('catalogue-loading').hidden=false;
    const panel=document.getElementById('catalogue-error');panel.hidden=false;
    panel.textContent=(new URLSearchParams(location.search).get('lang')==='en'?'Could not start the game: ':'Nie udało się uruchomić gry: ')+error.message;
  });
})();
