// The graphs, their edges, memberships, PCA coordinates and shortest
// routes come from the offline dataset. Interaction reads those tables.
window.Hanoi=(()=>{
 const rods='ABC',colors=['#007765','#7252ad','#306699'],fills=['#ffc670','#69e0c3','#8ac6fb','#c6abfc'];
 const title=()=>T('Wieże Hanoi','Tower of Hanoi');
 const anchor=n=>n===3?'game-hanoi':'game-hanoi-'+n;
 let full=true,hint=false,timer=null,drag=null,active=null;
 function stop(){if(timer!==null)clearInterval(timer);timer=null;drag=null}
 function reset(){stop();hint=false;full=true;active=null}
 const moveName=([d,s,t])=>T('Krążek ','Disk ')+(d+1)+' · '+rods[s]+' → '+rods[t];
 function move(h,i,j){
  const d=h.rods[i].findIndex((p,k)=>p!==h.rods[j][k]);
  return [d,h.rods[i][d],h.rods[j][d]]
 }
 const isOn=(h,i,u,v)=>h.next[u]===v&&i.has(u)||h.next[v]===u&&i.has(v);
 function board(b,i,small=false){
  const h=b.hanoi,r=h.rods[i];
  const desc=Array.from(rods,(s,j)=>s+' '+r.flatMap((p,d)=>p===j?[d+1]:[]).join(', ')).join(' · ');
  let out='<svg viewBox="0 0 300 161" role="img" aria-label="'+title()+' · '+desc+'"><ellipse cx="150" cy="133" rx="146" ry="7" fill="#061a25" opacity=".52"/>';
  for(let t=0;t<3;t++){
   const x=50+t*100;
   out+='<rect x="'+(x-4)+'" y="12" width="8" height="117" rx="4" fill="#83a6b0"/><rect x="'+(x-3)+'" y="13" width="3" height="111" rx="1.5" fill="#d3e2e4"/>';
   let y=124;
   for(let d=h.n-1;d>=0;d--)if(r[d]===t){
     const w=42+46*d/(h.n-1),left=x-w/2;
     y-=24;
     out+='<g data-disk="'+d+'"><rect x="'+left+'" y="'+(y+3)+'" width="'+w+'" height="21" rx="7" fill="'+fills[d]+'"/><rect x="'+left+'" y="'+(y+3)+'" width="'+w+'" height="21" rx="7" fill="#092736" opacity=".43"/><rect x="'+left+'" y="'+y+'" width="'+w+'" height="20" rx="7" fill="'+fills[d]+'"/><rect x="'+(left+5)+'" y="'+(y+2)+'" width="'+(w-10)+'" height="3" rx="1.5" fill="white" opacity=".34"/><text x="'+x+'" y="'+(y+15)+'" text-anchor="middle" fill="#0c303e" font-size="14" font-weight="700">'+(d+1)+'</text></g>'
   }
   out+='<rect x="'+(x-46)+'" y="125" width="92" height="7" rx="3.5" fill="'+(t===2?'#ecb859':'#9dbbc4')+'"/><text x="'+x+'" y="154" text-anchor="middle" font-size="17" font-weight="700" fill="'+(t===2?'#ffcf80':'#e0f6fa')+'">'+rods[t]+(t===2?' ★':'')+'</text>'
  }
  out+='</svg>';
  if(!small)out+='<div class="hHit">'+Array.from(rods,(s,k)=>'<button data-rod="'+k+'" aria-pressed="false" aria-label="'+T('Słupek ','Peg ')+s+'"></button>').join('')+'</div>';
  return out
 }
 function controls(b,now,choices,go,redraw,played){
   const h=b.hanoi,done=now===h.goal,board=$('mBoard');
   const legal=choices.map(j=>[...move(h,now,j),j]);
   const play=j=>{stop();go(j,true)};
   if(done)stop();
   active={b,now,go,redraw};
   text('hPlayed',played);text('hLeft',h.dist[now]);
   const announce=s=>text('packTurn',s);
   const instructions=()=>done?T('Cel osiągnięty! Wszystkie krążki są na C.','Goal reached! All disks are on C.'):
    hint||timer?T('Najkrótsza droga · ','Shortest path · ')+moveName(move(h,now,h.next[now])):
    T('Wybierz dwa słupki lub przeciągnij górny krążek.','Select two pegs or drag the top disk.');
   announce(instructions());
   const hits=Array.from(board.querySelectorAll('button[data-rod]'));
   const container=$('packMoves');container.replaceChildren();
   for(const [d,from,to,j] of legal){
      const label=moveName([d,from,to]),btn=kb(rods[from]+' → '+rods[to],()=>play(j));
      btn.title=label;btn.setAttribute('aria-label',label);
      if((hint||timer)&&h.next[now]===j)btn.className='hBest';
      container.append(btn)
   }
   let selected=-1;
   function mark(t,msg){
    selected=t;announce(msg);
    hits.forEach((el,k)=>{el.setAttribute('aria-pressed',String(k===t));el.toggleAttribute('data-legal',legal.some(([d,s,u])=>s===t&&u===k))})
   }
   function choosePeg(t){
     if(timer){stop();redraw();return}
     if(selected===t){mark(-1,instructions());return}
     if(selected>=0){
       const target=legal.find(([d,s,u])=>s===selected&&u===t);
       if(target){play(target[3]);return}
       mark(selected,T('Większy krążek nie może leżeć na mniejszym.','A larger disk cannot sit on a smaller one.'));return
     }
     if(!legal.some(m=>m[1]===t)){
       announce(h.rods[now].includes(t)?T('Ten krążek nie ma wolnego miejsca.','This disk has no legal destination.'):T('Wybierz słupek z krążkami.','Choose a peg with disks.'));return
     }
     mark(t,T('Z '+rods[t]+' na który słupek?','From '+rods[t]+' to which peg?'))
   }
   for(const [k,btn] of hits.entries()){
    btn.onclick=()=>choosePeg(k);
    btn.onkeydown=e=>{if(e.key==='Escape')mark(-1,instructions())};
    btn.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||timer||selected>=0)return;
      const item=legal.find(m=>m[1]===k);if(!item)return;
      drag={x:e.clientX,y:e.clientY,id:e.pointerId};
      btn.setPointerCapture(e.pointerId)
    };
    btn.onpointermove=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      if(!drag.ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
      const rect=board.getBoundingClientRect();
      if(!drag.ghost){
        const d=h.rods[now].indexOf(k),disk=board.querySelector('[data-disk="'+d+'"]');
        const box=disk.getBoundingClientRect();
        const ghost=document.createElement('span');ghost.className='hFloat';ghost.textContent=d+1;
        Object.assign(ghost.style,{width:box.width+'px',height:box.height+'px',background:fills[d]});
        board.append(ghost);disk.style.opacity='.25';drag.ghost=ghost;drag.disk=disk;
        mark(k,T('Upuść krążek na podświetlonym słupku.','Drop the disk on a highlighted peg.'))
      }
      Object.assign(drag.ghost.style,{left:(e.clientX-rect.left)+'px',top:(e.clientY-rect.top)+'px'})
    };
    function finish(e){
      if(!drag||drag.id!==e.pointerId)return;
      const p=drag;drag=null;if(!p.ghost)return;
      p.ghost.remove();p.disk.style.opacity='';
      const box=board.getBoundingClientRect(),to=Math.floor(3*(e.clientX-box.left)/box.width);
      btn.onclick=null;setTimeout(()=>btn.onclick=()=>choosePeg(k),80);
      if(e.type==='pointercancel'||to<0||to>2||e.clientY<box.top||e.clientY>box.bottom){mark(-1,instructions());return}
      choosePeg(to)
    }
    btn.onpointerup=finish;btn.onpointercancel=finish
   }
   $('hHint').disabled=done||!!timer;$('hHint').setAttribute('aria-pressed',String(hint||!!timer));
   text('hHint',hint||timer?T('Ukryj drogę','Hide path'):T('Podpowiedź','Hint'));
   $('hAuto').disabled=done;text('hAuto',timer?T('Pauza','Pause'):T('Rozwiąż','Solve'));
   $('hHint').onclick=()=>{hint=!hint;redraw()};
   $('hAuto').onclick=()=>{
     if(timer){stop();redraw();return}
     timer=setInterval(()=>{
       if(!active||$('methods').hidden){stop();return}
       const {b,now,go}=active,j=b.hanoi.next[now];if(j==null){stop();return}
       go(j,true)
     },850);
     redraw()
   };
   return done?T('Wieża na C · cel osiągnięty','Tower on C · goal reached'):T('Minimum ze startu · ','Minimum from start · ')+h.dist[b.start]
 }
 function graphView(b,k,now,select){
   const h=b.hanoi,graph=k===0,summary=!graph&&!full,N=b.bits.length;
   const pc=full?h.spread:b.pca.xy,xy=graph?b.graph.xy:pc;
   const svg=$('mPlot'+k);svg.setAttribute('viewBox','0 0 326 212');
   const x=xy.map(p=>p[0]),y=xy.map(p=>p[1]),x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y);
   const pos=xy.map(([u,v])=>[163+207*((u-x0)/(x1-x0||1)-.5),106+179.267*(graph?1:-1)*((v-y0)/(y1-y0||1)-.5)]);
   const pickColor=i=>colors[h.rods[i][h.n-1]];
   const span=h.n===4?3.9:h.n===3?5.4:7;
   let out='';
   if(graph){
     const onPath=new Set();
     if(hint||timer)for(let i=now;i!=null&&!onPath.has(i);i=h.next[i])onPath.add(i);
     for(const [u,v] of b.graph.edges){
       const [p,q]=pos[u],[r,s]=pos[v],on=isOn(h,onPath,u,v),incident=u===now||v===now;
       out+='<line x1="'+p+'" y1="'+q+'" x2="'+r+'" y2="'+s+'" stroke="'+(on?'#c55714':incident?'#113d42':'#8aa9af')+'" stroke-width="'+(on?3.4:incident?2.3:1.55)+'"/>'
     }
   }else{
     const u=163+207*((-x0)/(x1-x0||1)-.5),v=106-179.267*((-y0)/(y1-y0||1)-.5);
     out+='<path d="M17 '+v+'H308 M'+u+' 7V201" stroke="#bfd3d7" stroke-dasharray="4 4"/><g fill="#4a666f" font-size="12"><text x="284" y="'+(v-7)+'">PC1</text><text x="'+(u+14)+'" y="14">PC2</text></g>'
   }
   const groups=new Map();
   pos.forEach(([u,v],i)=>{const key=u+','+v;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(i)});
   const order=[...groups.values()].sort((a,b)=>+a.includes(now)-+b.includes(now));
   for(const group of order){
     const i=group[0],[u,v]=pos[i],a=group.includes(now),many=group.length>1,goal=group.includes(h.goal),r=many?12:span;
     const desc=many?GamePacks.nstates(group.length):T('Stan ','State ')+(i+1);
     out+='<g data-index="'+i+'" transform="translate('+u+' '+v+')"><title>'+desc+(goal?T(' · cel',' · goal'):'')+'</title>';
     out+='<circle r="'+Math.max(r,6.6)+'" fill="transparent"/>';
     if(a)out+='<circle r="'+(r+2.6)+'" fill="#fff" stroke="#d95513" stroke-width="2.6"/>';
     out+='<circle r="'+r+'" class="mDot" stroke="white" stroke-width=".8" fill="'+pickColor(i)+'"/>';
     if(many)out+='<text text-anchor="middle" y="4" fill="#fff" style="font:700 12px system-ui">'+group.length+'</text>';
     if(goal&&!many)out+='<text x="15" y="5" font-size="18" fill="#af6014">★</text>';
     out+='</g>'
   }
   svg.innerHTML=out;
   svg.onclick=e=>{
     const node=e.target.closest('[data-index]');if(!node)return;
     const i=+node.dataset.index,ids=groups.get(pos[i].join(','));
     select(ids[(ids.indexOf(now)+1)%ids.length])
   };
   const rec=graph?vertices(N)+' · '+edges(b.graph.edges.length):T('Wariancja · ','Variance · ')+perc(1/h.n)+' · '+count(groups.size,'punkt|punkty|punktów','point');
   text('mRead'+k,rec);
   text('mMember'+k,graph?'#'+(now+1)+T(' · do celu ',' · moves left ')+h.dist[now]:'#'+(now+1)+' · ('+frac(pc[now][0])+' / '+frac(pc[now][1])+')');
   svg.setAttribute('aria-label',(graph?T('Graf ruchów','Move graph'):'PCA')+' · #'+(now+1)+' · '+rec);
   if(!graph)svg.nextElementSibling.textContent=summary?T('Liczba w punkcie podaje, ile stanów ma największy krążek na tym samym słupku. Klikaj, aby je przełączać.','Each dot counts states with the largest disk on the same peg. Click repeatedly to cycle through them.'):T('Każdy stan ma osobny punkt. Wybierz „Największy krążek” i sprawdź, co stanie się z wariancją.','Each state has its own point. Choose “Largest disk” and see what happens to the variance.')
 }
 function togglePlot(v){
   full=v;
   if($('hProjection'))$('hProjection').value=full?'all':'largest';
   text('hTest',full?T('Pokaż tylko największy krążek','Show largest disk only'):T('Pokaż wszystkie krążki','Show all disks'));
   if(active)graphView(active.b,1,active.now,active.go)
 }
 function show(b,source,change){
   const h=b.hanoi;
   $('hPanel').hidden=$('hTools').hidden=$('hTest').hidden=!h;
   $('methods').toggleAttribute('data-hanoi',!!h);
   if(h)$('packRules').hidden=true;
   const p=document.querySelector('.mIntro p'),q=document.querySelector('#experiment h2');
   p.textContent=h?GamePacks.tr(b.rules):p.dataset.t.split('|')[+en];
   q.textContent=h?T('Tyle samo wariancji. Ile różnych punktów?','Same variance. How many different points?'):q.dataset.t.split('|')[+en];
   if(!h)return;
   text('mTitle',title());
   const sizes=$('hSizes');sizes.replaceChildren();
   const label=T('Krążki','Disks');sizes.setAttribute('aria-label',label);
   const span=document.createElement('span');span.textContent=label;sizes.append(span);
   for(const n of [2,3,4]){
     const key=anchor(n);if(!GamePacks.get(key))continue;
     const btn=kb(String(n),()=>change(key));btn.setAttribute('aria-pressed',String(n===h.n));
     btn.setAttribute('aria-label',n+T(' krążki',' disks'));sizes.append(btn)
   }
   sizes.hidden=sizes.childElementCount<=1;
   $('hTest').onclick=()=>{LabShell.setMode('explore');togglePlot(!full);$('mPlot1').scrollIntoView({block:'center'})};
   $('hProjection').onchange=e=>togglePlot(e.target.value==='all');
   togglePlot(full);
   text('mPairText',T('Dla '+h.n+' krążków oba rzuty zachowują '+perc(1/h.n)+' wariancji. Jeden uwzględnia wszystkie krążki i rozróżnia '+Nstates(b)+'. Drugi pokazuje tylko położenie największego krążka i daje trzy punkty. ','For '+h.n+' disks both projections retain '+perc(1/h.n)+' of the variance. One uses every disk and separates '+Nstates(b)+'. The other only shows the largest disk, giving three points. ')+(h.n===2?T('Wybierz jeden z trzech punktów kilka razy. Zmienia się tylko położenie małego krążka.','Click one of the three dots repeatedly. Only the small disk changes position.'):T('Najkrótsza droga między tymi planszami ma długość '+(2**(h.n-1)-1)+', choć w drugim rzucie trafiają w to samo miejsce.','The boards shown here are '+(2**(h.n-1)-1)+' moves apart, yet the second projection puts them at the same point.')))
 }
 const Nstates=b=>GamePacks.nstates(b.bits.length);
 function header(k){
   return k===1?choose('hProjection',[['all',T('Wszystkie krążki','All disks')],['largest',T('Największy krążek','Largest disk')]],full?'all':'largest',T('Wybór rzutu PCA','PCA projection')):'<span class="hKey">'+colors.map((c,i)=>'<span style="background:'+c+'">'+rods[i]+'</span>').join('')+'</span>'
 }
 function captions(b){
   return [T('Kolor oznacza słupek największego krążka. Każdy z trzech trójkątów to mniejszy graf Hanoi. Gwiazda wskazuje cel.','Colour identifies the peg with the largest disk. Each triangle is a smaller Hanoi graph. The star marks the goal.'),'',
   T('Filtr to ranga PC1 dla największego krążka. W każdym oknie dzielimy graf na spójne części. Linia oznacza wspólny stan.','The lens uses PC1 rank for the largest disk. Each window splits into connected groups. A line indicates a shared state.'),
   T('Promień ε liczymy w legalnych ruchach. Dwie kule łączy wspólny stan. Zwiększ ε i porównaj liczbę węzłów.','Radius ε counts legal moves. Two balls are linked by a shared state. Increase ε and compare the node counts.')]
 }
 function guide(b){
   const {n}=b.hanoi,v=perc(1/n),vars=Array.from({length:n},(_,i)=>2**i).join(', ');
   text('mIntroText',T('Każdy krążek może leżeć na jednym z trzech słupków. Kolejność na każdym z nich jest wymuszona przez rozmiary. Mamy więc 3ⁿ stanów. Dla każdego krążka zapisujemy A jako 100, B jako 010, a C jako 001. Jeden ruch zmienia dokładnie dwa bity. Odległość Hamminga to liczba różnych bitów.','Each disk can be on any of three pegs. Sizes determine the stacking order, so there are 3ⁿ states. For each disk, A is 100, B is 010 and C is 001. One move changes exactly two bits. Hamming distance counts differing bits.'));
   return [
   [T('Dlaczego trójkąt się powtarza?','Why does the triangle repeat?'),T('Ustal słupek największego krążka. Pozostałe n − 1 krążków tworzą mniejszą grę. Mamy trzy takie kopie. Przejście pomiędzy dwiema kopiami wymaga przeniesienia największego krążka. Wtedy wszystkie mniejsze muszą stać na trzecim słupku.','Fix the peg of the largest disk. The remaining n − 1 disks form a smaller game. There are three such copies. Moving between two copies requires moving the largest disk while all smaller disks are on the third peg.'),T('Przenieś mniejszą wieżę na B, największy krążek na C, potem mniejszą wieżę na C. Stąd T(n) = 2T(n − 1) + 1 = 2ⁿ − 1. Dla tego startu minimum wynosi ','Move the smaller tower to B, the largest disk to C and the smaller tower to C. Thus T(n) = 2T(n − 1) + 1 = 2ⁿ − 1. The minimum from this start is ')+(2**n-1)+'.'],
   [T('Dlaczego można wybrać dwie płaszczyzny?','Why can we choose two planes?'),T('W pełnym zbiorze każdy słupek występuje równie często, a położenia krążków są niezależne. Po wycentrowaniu każdy blok trzech bitów daje dwie osie o tej samej dodatniej wariancji. Wszystkie '+(2*n)+' takie osie są równorzędne. Dowolna para prostopadłych osi jednostkowych w tej podprzestrzeni zachowuje '+v+' wariancji.','Across the full set each peg occurs equally often and disk locations are independent. After centring, each block of three bits contributes two axes with equal positive variance. All '+(2*n)+' axes tie. Any orthonormal pair in that subspace retains '+v+' of the variance.'),T('W jednym rzucie używamy wyłącznie osi największego krążka. W drugim sumujemy odpowiadające sobie osie wszystkich krążków z wagami '+vars+' i normalizujemy. Drugi rzut rozdziela wszystkie stany, ale jego bliskość nadal nie gwarantuje legalnego ruchu.','One plane uses only the largest disk. The other sums corresponding axes for all disks with weights '+vars+' and normalises each sum. It separates the states, but nearby points need not be adjacent in the game.')],
   [T('Co ustala filtr?','What does the lens determine?'),T('Porządkujemy stany według pierwszej osi rzutu opartego na największym krążku. Remisy rozstrzyga numer stanu. Zmiana płaszczyzny na wykresie PCA pozostawia ten filtr bez zmian.','We order states along the first axis for the largest disk, with ties broken by state number. Switching the PCA plot leaves this lens unchanged.'),T('W nakładających się oknach rang szukamy spójnych części grafu ruchów. Węzły połączone krawędzią mają przynajmniej jeden wspólny stan.','We take connected components in overlapping rank windows. Groups joined by an edge share at least one state.')],
   [T('Co robi promień?','What does the radius do?'),T('Odległość to liczba ruchów na najkrótszej drodze. Wybieramy środek, a potem kolejne najdalej położone niepokryte stany. Kula zawiera wszystkie stany w odległości do ε od środka.','Distance is the number of moves in a shortest path. We choose a centre, then repeatedly choose a farthest uncovered state. Each ball contains states within ε moves of its centre.'),T('Krawędź oznacza, że kule się przecinają w zbiorze stanów. Zmniejsz promień i sprawdź, które części układu trzech trójkątów pojawią się w tym widoku.','An edge means two balls overlap on the set of states. Reduce the radius to see how much of the three-triangle structure is visible.')]
   ]
 }
 return {show,board,controls,stop,reset,header,captions,guide,graphView}
})();
