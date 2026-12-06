
(() => {
  'use strict';
  const ASSET_BASE = new URL('.', document.currentScript.src);
  const $ = id => document.getElementById(id);
  const state = {deck:null,index:0,back:false,selected:new Set(),source:'',printPlan:[]};
  const MAX_FILE_BYTES = 20 * 1024 * 1024;
  const NS = 'http://www.w3.org/2000/svg';
  const LOGO_DATA = new URL('assets/logo.svg', ASSET_BASE).href;
  const positionCache = new Map();
  const expectedRules = {graph_type:'connected_simple_undirected',requires_cycle:true,trail_type:'open_edge_simple',distinct_endpoints:true,reverse_equivalent:true,cycle_type:'simple_undirected'};
  function fail(message){throw new Error(message);}
  function integer(value,min,max,where){if(!Number.isSafeInteger(value)||value<min||value>max)fail(where+': nieprawidłowa liczba całkowita.');return value;}
  function textValue(value,where){if(typeof value!=='string'||!value.trim()||value.length>500)fail(where+': wymagany niepusty tekst (do 500 znaków).');return value;}
  function plainObject(value){return !!value&&typeof value==='object'&&!Array.isArray(value);}
  function validateDeck(input){
    if(!plainObject(input)||input.format!=='game-of-graphs'||input.schema_version!==1)fail('Nieobsługiwany format. Wymagany jest JSON game-of-graphs w wersji 1.');
    if(!plainObject(input.rules))fail('Brakuje zasad liczenia w pliku.');
    if(input.rules.requires_cycle!==true)fail('Wczytaj talię przygotowaną dla wariantu z co najmniej jednym cyklem w każdym grafie.');
    for(const [key,value] of Object.entries(expectedRules))if(input.rules[key]!==value)fail('Plik używa innych zasad liczenia ('+key+').');
    const groups=['vertex_count','edge_count','trail_counts','simple_cycle_count'];
    if(!Array.isArray(input.rules.group_by)||input.rules.group_by.length!==groups.length||groups.some(k=>!input.rules.group_by.includes(k)))fail('Plik używa innej definicji sygnatury.');
    if(!Array.isArray(input.cards)||!input.cards.length)fail('Plik nie zawiera kart.');
    if(input.cards.length>10000)fail('Plik zawiera więcej niż 10 000 kart. Podziel talię na mniejsze pliki.');
    if(input.title!==undefined)textValue(input.title,'Tytuł talii');
    if(!Array.isArray(input.enumerations)||!input.enumerations.length)fail('Brakuje informacji o kompletnej enumeracji grafów.');
    const enumerated = new Map();
    for(const e of input.enumerations){
      if(!plainObject(e)||e.complete!==true)fail('Plik zawiera nieukończoną enumerację grafów.');
      const n=integer(e.vertex_count,3,100,'Enumeracja: wierzchołki');
      const m=integer(e.edge_count,n,n*(n-1)/2,'Enumeracja: krawędzie (graf musi zawierać cykl)');
      integer(e.nonisomorphic_graph_count,1,Number.MAX_SAFE_INTEGER,'Enumeracja: liczba grafów');
      integer(e.signature_group_count,1,e.nonisomorphic_graph_count,'Enumeracja: liczba sygnatur');
      const key=n+':'+m;
      if(enumerated.has(key)&&(enumerated.get(key).nonisomorphic_graph_count!==e.nonisomorphic_graph_count||enumerated.get(key).signature_group_count!==e.signature_group_count))fail('Sprzeczne informacje o enumeracji '+key+'.');
      enumerated.set(key,e);
    }
    const ids=new Set(),signatures=new Set();
    input.cards.forEach((card,index)=>{
      const where='Karta '+(index+1);
      if(!plainObject(card))fail(where+': nieprawidłowa struktura.');
      textValue(card.id,where+' / identyfikator');
      if(ids.has(card.id))fail(where+': powtórzony identyfikator.');ids.add(card.id);
      const n=integer(card.vertex_count,3,100,where+' / wierzchołki');
      const m=integer(card.edge_count,n,n*(n-1)/2,where+' / krawędzie (wymagany cykl)');
      if(!enumerated.has(n+':'+m))fail(where+': brak potwierdzenia pełnej enumeracji dla tych parametrów.');
      if(card.complete!==true)fail(where+': brak potwierdzenia kompletnej listy rozwiązań.');
      if(!Array.isArray(card.trail_counts)||card.trail_counts.length!==m)fail(where+': tabela szlaków musi mieć dokładnie '+m+' liczb.');
      card.trail_counts.forEach(v=>integer(v,0,Number.MAX_SAFE_INTEGER,where+' / liczba szlaków'));
      if(m&&card.trail_counts[0]!==m)fail(where+': liczba szlaków długości 1 musi być równa liczbie krawędzi.');
      integer(card.simple_cycle_count,Math.max(1,m-n+1),Number.MAX_SAFE_INTEGER,where+' / cykle');
      const signature=[n,m,...card.trail_counts,card.simple_cycle_count].join(',');
      if(signatures.has(signature))fail(where+': ta sygnatura występuje na dwóch kartach. Połącz rozwiązania w generatorze.');signatures.add(signature);
      if(!Array.isArray(card.solutions)||!card.solutions.length)fail(where+': brakuje rozwiązań.');
      if(card.solutions.length>10000)fail(where+': więcej niż 10 000 rozwiązań.');
      if(card.solution_count!==undefined&&card.solution_count!==card.solutions.length)fail(where+': liczba rozwiązań nie zgadza się z listą.');
      const solutionIds=new Set(),edgeSets=new Set();
      card.solutions.forEach((s,j)=>{
        const label=where+', rozwiązanie '+(j+1);
        if(!plainObject(s))fail(label+': nieprawidłowa struktura.');
        textValue(s.id,label+' / identyfikator');
        if(solutionIds.has(s.id))fail(label+': powtórzony identyfikator rozwiązania.');solutionIds.add(s.id);
        if(!Array.isArray(s.edges)||s.edges.length!==m)fail(label+': niezgodna liczba krawędzi.');
        const edgeKeys=new Set(),adj=Array.from({length:n},()=>[]);
        s.edges.forEach(edge=>{
          if(!Array.isArray(edge)||edge.length!==2)fail(label+': krawędź musi mieć dwa końce.');
          const a=integer(edge[0],0,n-1,label+' / koniec krawędzi'),b=integer(edge[1],0,n-1,label+' / koniec krawędzi');
          if(a===b)fail(label+': pętle są niedozwolone.');
          const key=Math.min(a,b)+','+Math.max(a,b);
          if(edgeKeys.has(key))fail(label+': powtórzona krawędź.');edgeKeys.add(key);adj[a].push(b);adj[b].push(a);
        });
        const edgeKey=[...edgeKeys].sort().join(';');
        if(edgeSets.has(edgeKey))fail(label+': powtórzony graf.');edgeSets.add(edgeKey);
        const visited=new Set([0]),stack=[0];while(stack.length){for(const v of adj[stack.pop()])if(!visited.has(v)){visited.add(v);stack.push(v);}}
        if(visited.size!==n)fail(label+': graf nie jest spójny.');
        if(s.positions!==undefined){
          if(!Array.isArray(s.positions)||s.positions.length!==n)fail(label+': niezgodna liczba pozycji wierzchołków.');
          for(const p of s.positions)if(!Array.isArray(p)||p.length!==2||p.some(x=>typeof x!=='number'||!Number.isFinite(x)||x<0||x>1))fail(label+': pozycje muszą należeć do kwadratu [0,1] × [0,1].');
        }
      });
    });
    // Clone only after the whole input has passed, so failed imports cannot
    // mutate or remove the currently displayed deck.
    return JSON.parse(JSON.stringify(input));
  }
  function el(tag,className,value){const element=document.createElement(tag);if(className)element.className=className;if(value!==undefined)element.textContent=value;return element;}
  function append(parent,...children){children.forEach(child=>parent.appendChild(child));return parent;}
  function status(message,error=false){$('status').textContent=message;$('status').className='status '+(error?'error':'success');}
  function indexOf(card){return state.deck.cards.findIndex(c=>c.id===card.id);}
  function numberOf(card){return String(indexOf(card)+1).padStart(2,'0');}
  function cardCapacity(card){return 2;}
  function partsFor(card){return Math.ceil(card.solutions.length/cardCapacity(card));}
  function lastPositive(card){let last=card.trail_counts.length;while(last>0&&card.trail_counts[last-1]===0)last--;return Math.max(card.edge_count?1:0,last);}
  function svgEl(tag,attrs={},value){const element=document.createElementNS(NS,tag);for(const [key,val] of Object.entries(attrs))element.setAttribute(key,String(val));if(value!==undefined)element.textContent=value;return element;}
  function art(label){const svg=svgEl('svg',{viewBox:'0 0 90 133.5',class:'card-art',role:'img','aria-label':label});svg.appendChild(svgEl('rect',{x:0,y:0,width:90,height:133.5,fill:'white'}));return svg;}
  function inkText(svg,x,y,value,size=3,weight=400,color='#183d30',anchor='start',className=''){
    const attrs={x,y,fill:color,'font-family':'DejaVu Sans, Arial, sans-serif','font-size':size,'font-weight':weight,'text-anchor':anchor};if(className)attrs.class=className;const text=svgEl('text',attrs,value);svg.appendChild(text);return text;
  }
  function logo(svg){const image=svgEl('image',{x:39.4,y:6,width:44.4,height:22.4,href:LOGO_DATA,preserveAspectRatio:'xMaxYMid meet','aria-label':'Game of Graphs'});image.setAttributeNS('http://www.w3.org/1999/xlink','href',LOGO_DATA);svg.appendChild(image);}
  function cardFooter(svg,card,part,totalParts,printing){
    const group=svgEl('g',{class:'card-footer'});inkText(group,45,129.1,'© Paweł Dłotko',2.05,400,'#60786c','middle');
    if(printing)inkText(group,83.5,132,card.id+(totalParts>1?' · '+(part+1)+'/'+totalParts:''),1.45,400,'#91a197','end');svg.appendChild(group);
  }
  function edgeWord(k){return k===1?'krawędź':k%10>=2&&k%10<=4&&!(k%100>=12&&k%100<=14)?'krawędzie':'krawędzi';}
  function stickWord(k){return k===1?'patyczka':'patyczków';}
  function chain(svg,length,x,y,width=55,compact=false){
    const step=Math.min(6.4,width/Math.max(1,length)),radius=compact?.65:.94;
    svg.appendChild(svgEl('line',{x1:x,y1:y,x2:x+step*length,y2:y,stroke:'#183d30','stroke-width':compact?.45:.6,'stroke-linecap':'round'}));
    for(let i=0;i<=length;i++)svg.appendChild(svgEl('circle',{cx:x+step*i,cy:y,r:radius,fill:'#183d30'}));
  }
  function front(card,printing=false,part=0,totalParts=1){
    const root=el('div',printing?'playing-card front':'front-content');root.dataset.cardId=card.id;root.dataset.part=String(part+1);root.dataset.side='front';
    const svg=art('Karta '+numberOf(card)+'. Ułóż graf. '+card.vertex_count+' wierzchołków, '+card.edge_count+' krawędzi.');logo(svg);
    inkText(svg,7.5,9,'Karta '+numberOf(card)+(totalParts>1?' · '+(part+1)+'/'+totalParts:''),2.1,400,'#71867b');
    inkText(svg,7.5,37.5,'Ułóż graf',5.7,700);
    inkText(svg,7.5,44,'Wierzchołki: '+card.vertex_count+'  ·  cykle proste: '+card.simple_cycle_count,2.55,400,'#587062');
    const last=lastPositive(card),rows=Math.max(0,last-1),twoColumns=rows>7;
    const start=rows<=1?65:rows===2?60:rows===3?55:50;
    if(rows>14){
      inkText(svg,8,66,'Ta karta wymaga większego formatu.',3.1,700);
      inkText(svg,8,74,'Sygnatura zawiera '+rows+' wierszy.',2.8);
      inkText(svg,8,81,'Ten format mieści najwyżej 14 wierszy.',2.8);
      inkText(svg,8,90,'Pełne dane pozostają w pliku JSON.',2.6,400,'#587062');
    }else if(rows){
      const perColumn=twoColumns?Math.ceil(rows/2):rows;
      const spacing=Math.min(14,(107-start-5)/perColumn),compact=spacing<9||twoColumns;
      const columns=twoColumns?[[2,Math.min(last,1+perColumn),8,42.5],[2+perColumn,last,48,82.5]]:[[2,last,8,82.5]];
      for(const [lo,hi,left,right] of columns){
        inkText(svg,left,start,twoColumns?'Długość':'Długość szlaku',twoColumns?2.3:2.6,400,'#587062');
        inkText(svg,right,start,'Liczba',twoColumns?2.3:2.6,400,'#587062','end');
        svg.appendChild(svgEl('line',{x1:left,y1:start+2.1,x2:right,y2:start+2.1,stroke:'#dce7df','stroke-width':.22}));
        for(let k=lo;k<=hi;k++){
          const y=start+6+(k-lo)*spacing,labelSize=compact?1.95:2.4;
          inkText(svg,left+.5,y,k+' '+edgeWord(k),labelSize,400,'#587062');
          const val=card.trail_counts[k-1],digits=String(val).length;
          const numSize=twoColumns?(digits>6?2.9:digits>3?4.1:5.5):Math.min(compact?5.3:8.4,digits>6?4.7:digits>3?6.6:8.4);
          const chainWidth=Math.min(twoColumns?21:54,(right-left)-digits*numSize*.56-7);
          chain(svg,k,left+1.5,y+(compact?2.8:4.7),Math.max(12,chainWidth),compact);
          inkText(svg,right-1,y+(compact?3:5.8),String(val),numSize,700,'#183d30','end');
        }
      }
      inkText(svg,8,start+6+perColumn*spacing+2.3,'Dłuższych szlaków: 0',2.5,400,'#587062');
    }else{
      inkText(svg,8,65,'Brak szlaków długości 2 lub więcej.',2.65,400,'#587062');
    }
    svg.appendChild(svgEl('rect',{x:6.5,y:116.1,width:77,height:9.6,rx:2.3,fill:'#eef6ef'}));
    inkText(svg,45,122.9,'Użyj '+card.edge_count+' '+stickWord(card.edge_count),5.5,700,'#183d30','middle');
    cardFooter(svg,card,part,totalParts,printing);root.appendChild(svg);return root;
  }
  function graphPositions(card,solution){
    if(solution.positions)return solution.positions;
    const key=card.id+'|'+solution.id;if(positionCache.has(key))return positionCache.get(key);
    const n=card.vertex_count;
    if(n===1)return [[.5,.5]];
    let p=Array.from({length:n},(_,i)=>[.5+.4*Math.cos(2*Math.PI*i/n-Math.PI/2),.5+.4*Math.sin(2*Math.PI*i/n-Math.PI/2)]);
    // Deterministic force layout is only a fallback; generator positions win.
    for(let step=0;step<220;step++){
      const f=Array.from({length:n},()=>[0,0]);const ideal=1/Math.sqrt(n);
      for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){let dx=p[i][0]-p[j][0],dy=p[i][1]-p[j][1];const d=Math.max(.015,Math.hypot(dx,dy));const strength=ideal*ideal/d;f[i][0]+=dx/d*strength;f[i][1]+=dy/d*strength;f[j][0]-=dx/d*strength;f[j][1]-=dy/d*strength;}
      for(const [i,j] of solution.edges){const dx=p[j][0]-p[i][0],dy=p[j][1]-p[i][1],d=Math.max(.015,Math.hypot(dx,dy));const strength=d*d/ideal;f[i][0]+=dx/d*strength;f[i][1]+=dy/d*strength;f[j][0]-=dx/d*strength;f[j][1]-=dy/d*strength;}
      const limit=.035*(1-step/220)+.001;
      p=p.map((q,i)=>{const d=Math.max(.001,Math.hypot(...f[i]));const size=Math.min(limit,d);return[q[0]+f[i][0]/d*size,q[1]+f[i][1]/d*size];});
    }
    const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]);const loX=Math.min(...xs),loY=Math.min(...ys),width=Math.max(...xs)-loX,height=Math.max(...ys)-loY,span=Math.max(width,height,.1);
    p=p.map(q=>[.5+(q[0]-loX-width/2)/span*.88,.5+(q[1]-loY-height/2)/span*.88]);positionCache.set(key,p);return p;
  }
  function drawGraph(svg,card,solution,index,box,multiple){
    const group=svgEl('g',{class:'graph-figure'});group.dataset.solutionId=solution.id;
    group.appendChild(svgEl('title',{},'Rozwiązanie '+(index+1)+': '+card.vertex_count+' wierzchołków, '+card.edge_count+' krawędzi.'));
    const p=graphPositions(card,solution),xs=p.map(q=>q[0]),ys=p.map(q=>q[1]);
    const loX=Math.min(...xs),loY=Math.min(...ys),spanX=Math.max(...xs)-loX,spanY=Math.max(...ys)-loY,r=multiple?1.55:2.1;
    const scale=Math.min((box.w-2*r)/Math.max(spanX,.001),(box.h-2*r)/Math.max(spanY,.001));
    const positions=p.map(q=>[box.x+box.w/2+(q[0]-loX-spanX/2)*scale,box.y+box.h/2+(q[1]-loY-spanY/2)*scale]);
    for(const [a,b] of solution.edges)group.appendChild(svgEl('line',{x1:positions[a][0],y1:positions[a][1],x2:positions[b][0],y2:positions[b][1],stroke:'#183d30','stroke-width':multiple?.64:.78,'stroke-linecap':'round'}));
    for(const [x,y] of positions)group.appendChild(svgEl('circle',{cx:x,cy:y,r,fill:'#31b47f',stroke:'#183d30','stroke-width':multiple?.48:.55}));
    svg.appendChild(group);return group;
  }
  function back(card,printing=false,part=0,totalParts=1){
    const root=el('div',printing?'playing-card back':'back-content');root.dataset.cardId=card.id;root.dataset.part=String(part+1);root.dataset.side='back';
    const parts=partsFor(card),firstPart=printing?part:0,lastPart=printing?part+1:parts;
    for(let p=firstPart;p<lastPart;p++){
      const first=p*2,last=Math.min(card.solutions.length,first+2),count=last-first;
      const svg=art('Karta '+numberOf(card)+'. Rozwiązania '+(first+1)+'–'+last+' z '+card.solutions.length+'.');
      inkText(svg,7.5,8,'Karta '+numberOf(card)+(parts>1?' · część '+(p+1)+'/'+parts:''),2.1,400,'#71867b');
      inkText(svg,82.5,8,'Rozwiązania: '+card.solutions.length,2.1,400,'#71867b','end');
      for(let i=first;i<last;i++){
        const slot=i-first,box=count===1?{x:10,y:17,w:70,h:99}:{x:10,y:14+slot*54,w:70,h:43};
        drawGraph(svg,card,card.solutions[i],i,box,count>1);
        if(card.solutions.length>1)inkText(svg,45,count===1?121:61+slot*54,'Rozwiązanie '+(i+1),2.25,400,'#587062','middle');
      }
      cardFooter(svg,card,p,parts,printing);
      if(printing)root.appendChild(svg);else{const face=el('div','back-face');face.dataset.part=String(p+1);face.appendChild(svg);root.appendChild(face);}
    }
    return root;
  }
  function instructionCard(record,side){
    const root=el('div','playing-card instruction');root.dataset.cardId=record.id;root.dataset.part='1';root.dataset.side=side;
    const svg=art(side==='front'?'Instrukcja: jak grać?':'Instrukcja: jak liczyć szlaki?');logo(svg);inkText(svg,7.5,9,'Instrukcja',2.1,400,'#71867b');
    if(side==='front'){
      inkText(svg,7.5,37.5,'Jak grać?',5.7,700);
      const paragraphs=[
        {y:48,title:'1. Przygotuj elementy.',lines:['Na karcie znajdziesz liczbę wierzchołków,','patyczków oraz cykli prostych.']},
        {y:65,title:'2. Ułóż graf z cyklem.',lines:['Połącz punkty w jedną całość.','Graf musi mieć co najmniej jeden cykl.','Bez pętli i wielokrotnych połączeń','między tą samą parą punktów.']},
        {y:89,title:'3. Policz szlaki.',lines:['Liczby tras dla każdej długości muszą','zgadzać się z kartą. Dłuższych nie ma.']},
        {y:106,title:'4. Sprawdź odwrót.',lines:['Pokazujemy wszystkie różne grafy.','Obrót i zmiana położenia wierzchołków','nie tworzą nowego rozwiązania.']}
      ];
      for(const p of paragraphs){inkText(svg,7.5,p.y,p.title,2.9,700);p.lines.forEach((line,i)=>inkText(svg,7.5,p.y+4.3*(i+1),line,2.8));}
    }else{
      inkText(svg,7.5,37.5,'Jak liczyć szlaki?',5.3,700);
      const lines=[
        [48,'Szlak to trasa po krawędziach.',700],
        [54,'• Każdą krawędź przejdź najwyżej raz.'],
        [59,'• Do wierzchołka możesz wrócić.'],
        [64,'• Początek i koniec muszą być różne.'],
        [69,'• Trasę i jej odwrócenie licz razem raz.'],
        [74,'• Licz wszystkie trasy, nie tylko najkrótsze.'],
        [82,'Długość to liczba użytych patyczków.'],
        [87,'Szlaków długości 1 jest tyle co krawędzi.'],
        [96,'Cykle liczymy osobno.',700],
        [101,'Cykl prosty wraca do początku i poza'],
        [106,'tym nie powtarza wierzchołków.'],
        [111,'Ten sam cykl licz raz, niezależnie'],
        [116,'od punktu startu i kierunku.'],
        [123,'Przecięcie linii nie tworzy wierzchołka.']
      ];
      lines.forEach(([y,line,weight])=>inkText(svg,7.5,y,line,y===123?2.45:2.75,weight||400));
    }
    cardFooter(svg,{id:record.id},0,1,true);root.appendChild(svg);return root;
  }
  function renderList(){
    const list=$('cardList');list.replaceChildren();if(!state.deck)return;
    const query=$('search').value.trim().toLocaleLowerCase('pl');let shown=0;
    state.deck.cards.forEach((card,index)=>{
      const searchable=[String(index+1),numberOf(card),card.id,card.vertex_count+' punktów',card.vertex_count+' wierzchołków',card.edge_count+' krawędzi'].join(' ').toLocaleLowerCase('pl');
      if(query&&!searchable.includes(query))return;shown++;
      const li=el('li','card-row'+(index===state.index?' active':''));
      const label=el('label');const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.checked=state.selected.has(card.id);checkbox.setAttribute('aria-label','Zaznacz kartę '+(index+1)+' do druku');checkbox.addEventListener('change',()=>{if(checkbox.checked)state.selected.add(card.id);else state.selected.delete(card.id);renderSelection();});label.appendChild(checkbox);
      const button=el('button','','Karta '+String(index+1).padStart(2,'0'));button.type='button';button.setAttribute('aria-current',index===state.index?'true':'false');button.appendChild(el('small','',card.vertex_count+' wierzchołków · '+card.edge_count+' krawędzi'));button.addEventListener('click',()=>show(index));append(li,label,button);list.appendChild(li);
    });
    if(!shown)list.appendChild(el('li','list-empty','Brak kart pasujących do wyszukiwania.'));
    renderSelection();
  }
  function renderSelection(){if(state.deck)$('selectedTotal').textContent='Zaznaczono '+state.selected.size+' z '+state.deck.cards.length+' kart.';}
  function renderCard(){
    if(!state.deck)return;const card=state.deck.cards[state.index],preview=$('cardPreview');
    const content=state.back?back(card):front(card);preview.replaceChildren(...content.childNodes);preview.dataset.side=state.back?'back':'front';preview.dataset.cardId=card.id;
    $('position').textContent='Karta '+(state.index+1)+' / '+state.deck.cards.length;
    $('previous').disabled=state.index===0;$('next').disabled=state.index===state.deck.cards.length-1;
    $('flip').textContent=state.back?'Wróć do zadania':'Pokaż rozwiązania';$('flip').setAttribute('aria-pressed',String(state.back));
  }
  function show(index){if(!state.deck)return;state.index=Math.max(0,Math.min(state.deck.cards.length-1,index));state.back=false;renderList();renderCard();}
  function loadDeck(input,source='Wczytany JSON'){
    const validated=validateDeck(input);
    state.deck=validated;state.index=0;state.back=false;state.selected=new Set(validated.cards.map(c=>c.id));state.source=source;state.printPlan=[];positionCache.clear();$('search').value='';$('printRoot').replaceChildren();
    $('emptyState').hidden=true;$('workspace').hidden=false;$('deckTitle').textContent=validated.title||'Talia kart';$('fileLabel').textContent=source;renderList();renderCard();status('Wczytano '+validated.cards.length+' kart z grafami zawierającymi cykl. Rozwiązania są ukryte do czasu odsłonięcia odwrotu.');return validated.cards.length;
  }
  async function importFile(file){
    if(!file)return;
    try{if(file.size>MAX_FILE_BYTES)fail('Plik jest większy niż 20 MB. Podziel talię na mniejsze pliki.');const input=JSON.parse(await file.text());loadDeck(input,file.name);}catch(error){status('Nie udało się wczytać pliku: '+error.message,true);}finally{$('fileInput').value='';}
  }
  async function loadDefault(){
    if(location.protocol==='file:'){status('Otworzono stronę lokalnie. Kliknij „Wczytaj JSON” i wybierz graphs.json z tego samego folderu.');return;}
    try{status('Wczytywanie graphs.json…');const response=await fetch(new URL('graphs.json', ASSET_BASE),{cache:'no-store'});if(!response.ok)fail('serwer zwrócił status '+response.status);const content=await response.text();if(content.length>MAX_FILE_BYTES)fail('plik przekracza 20 MB');loadDeck(JSON.parse(content),'graphs.json');}catch(error){status('Nie można automatycznie wczytać graphs.json. Wybierz plik przyciskiem „Wczytaj JSON”. '+error.message,true);}
  }
  function chosenCards(scope){
    if(!state.deck)fail('Najpierw wczytaj talię.');
    if(Array.isArray(scope)){const idSet=new Set(scope);const cards=state.deck.cards.filter(card=>idSet.has(card.id));if(cards.length!==idSet.size)fail('Nieznany identyfikator karty.');return cards;}
    if(scope==='current')return[state.deck.cards[state.index]];
    if(scope==='selected')return state.deck.cards.filter(card=>state.selected.has(card.id));
    if(scope==='all')return state.deck.cards;
    fail('Nieznany zakres druku.');
  }
  function buildPrint(scope='all',mode='duplex'){
    if(!['duplex','fronts','backs'].includes(mode))fail('Nieznany tryb druku.');
    const cards=chosenCards(scope);if(!cards.length)fail('Zaznacz co najmniej jedną kartę.');
    const records=[];
    for(const card of cards){
      if(Math.max(0,lastPositive(card)-1)>14)fail('Karta '+numberOf(card)+' ma ponad 14 wierszy sygnatury (od długości 2). Wymaga większego formatu; druk tej talii został przerwany.');
      const totalParts=partsFor(card);for(let part=0;part<totalParts;part++)records.push({kind:'card',card,part,totalParts});
    }
    let copies=0;while(records.length%4){copies++;records.push({kind:'instruction',id:'INSTRUCTION-'+String(copies).padStart(2,'0'),copy:copies});}
    const fragment=document.createDocumentFragment(),plan=[];
    const slotNames=['top-left','top-right','bottom-left','bottom-right'];
    for(let i=0;i<records.length;i+=4){
      const quartet=[records[i],records[i+1],records[i+2],records[i+3]];
      for(const side of mode==='duplex'?['front','back']:mode==='fronts'?['front']:['back']){
        const sheet=el('section','print-sheet');sheet.dataset.side=side;sheet.dataset.sheet=String(i/4+1);const page={side,slots:[]};
        // Long-edge duplex flips the page left/right, so mirror columns on
        // the reverse while keeping top and bottom rows in the same order.
        const order=side==='back'?[1,0,3,2]:[0,1,2,3];
        order.forEach((sourceSlot,physicalSlot)=>{
          const record=quartet[sourceSlot];let rendered,slot;
          if(record.kind==='instruction'){
            rendered=instructionCard(record,side);slot={kind:'instruction',card_id:record.id,part:1,parts:1,solution_count:0};
          }else{
            rendered=side==='front'?front(record.card,true,record.part,record.totalParts):back(record.card,true,record.part,record.totalParts);
            slot={kind:'card',card_id:record.card.id,part:record.part+1,parts:record.totalParts,solution_count:side==='back'?rendered.querySelectorAll('.graph-figure').length:0};
          }
          slot.position=slotNames[physicalSlot];sheet.appendChild(rendered);page.slots.push(slot);
        });
        // An absolute SVG overlay supplies continuous cut lines without
        // participating in the 2-by-2 grid or changing the card dimensions.
        const cuts=svgEl('svg',{class:'cut-lines',viewBox:'0 0 210 297','aria-hidden':'true'});
        const cutStyle={fill:'none',stroke:'#66776f','stroke-width':0.176388889,'stroke-linecap':'butt','stroke-linejoin':'miter'};
        cuts.appendChild(svgEl('rect',{x:15,y:15,width:180,height:267,...cutStyle}));
        cuts.appendChild(svgEl('line',{x1:105,y1:15,x2:105,y2:282,...cutStyle}));
        cuts.appendChild(svgEl('line',{x1:15,y1:148.5,x2:195,y2:148.5,...cutStyle}));
        sheet.appendChild(cuts);
        fragment.appendChild(sheet);plan.push(page);
      }
    }
    $('printRoot').replaceChildren(fragment);state.printPlan=plan;return JSON.parse(JSON.stringify(plan));
  }
  $('loadButton').addEventListener('click',()=>$('fileInput').click());$('emptyLoadButton').addEventListener('click',()=>$('fileInput').click());$('reloadButton').addEventListener('click',loadDefault);$('fileInput').addEventListener('change',event=>importFile(event.target.files[0]));
  $('previous').addEventListener('click',()=>show(state.index-1));$('next').addEventListener('click',()=>show(state.index+1));$('random').addEventListener('click',()=>{if(state.deck)show(Math.floor(Math.random()*state.deck.cards.length));});$('flip').addEventListener('click',()=>{if(state.deck){state.back=!state.back;renderCard();}});$('search').addEventListener('input',renderList);
  $('selectAll').addEventListener('click',()=>{state.selected=new Set(state.deck.cards.map(c=>c.id));renderList();});$('selectNone').addEventListener('click',()=>{state.selected.clear();renderList();});
  $('printButton').addEventListener('click',()=>{try{const plan=buildPrint($('printScope').value,$('printMode').value);status('Przygotowano '+plan.length+' stron A4. Ustaw druk po długiej krawędzi i skalę 100%.');requestAnimationFrame(()=>window.print());}catch(error){status(error.message,true);}});
  window.addEventListener('beforeprint',()=>{if(!state.deck)return;try{buildPrint($('printScope').value,$('printMode').value);}catch(error){$('printRoot').replaceChildren();state.printPlan=[];status(error.message,true);}});
  document.addEventListener('keydown',event=>{if(!state.deck||event.ctrlKey||event.metaKey||event.altKey||['INPUT','SELECT','TEXTAREA','BUTTON'].includes(event.target.tagName))return;if(event.key==='ArrowLeft'){event.preventDefault();show(state.index-1);}else if(event.key==='ArrowRight'){event.preventDefault();show(state.index+1);}else if(event.key===' '){event.preventDefault();state.back=!state.back;renderCard();}});
  let dragDepth=0;document.addEventListener('dragenter',event=>{if(event.dataTransfer&&[...event.dataTransfer.types].includes('Files')){event.preventDefault();dragDepth++;$('dropCover').hidden=false;}});document.addEventListener('dragover',event=>{if(event.dataTransfer&&[...event.dataTransfer.types].includes('Files')){event.preventDefault();event.dataTransfer.dropEffect='copy';}});document.addEventListener('dragleave',event=>{event.preventDefault();dragDepth=Math.max(0,dragDepth-1);if(!dragDepth)$('dropCover').hidden=true;});document.addEventListener('drop',event=>{event.preventDefault();dragDepth=0;$('dropCover').hidden=true;if(event.dataTransfer.files.length!==1){status('Wybierz jeden plik JSON. Talie można połączyć w generatorze.',true);return;}importFile(event.dataTransfer.files[0]);});
  window.GraphCards=Object.freeze({validateDeck,loadDeck,buildPrint,showCard:show,flip(){if(state.deck){state.back=!state.back;renderCard();}},getState(){return{card_count:state.deck?state.deck.cards.length:0,index:state.index,back:state.back,selected:[...state.selected],source:state.source,print_plan:JSON.parse(JSON.stringify(state.printPlan))};}});
  loadDefault();
})();
