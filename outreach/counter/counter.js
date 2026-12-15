
'use strict';
const $=id=>document.getElementById(id);
const all=s=>[...document.querySelectorAll(s)];
const shapes={
  blocks:'<rect x="3" y="4" width="7" height="7" rx="1"/><rect x="14" y="4" width="7" height="7" rx="1"/><rect x="3" y="15" width="18" height="6" rx="1"/>',
  user:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a7 6 0 0 1 16 0v2Z"/>',
  counter:'<rect x="3" y="12" width="4" height="9" rx="1"/><rect x="10" y="4" width="4" height="17" rx="1"/><rect x="17" y="8" width="4" height="13" rx="1"/>',
  book:'<path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14"/>',
  quiz:'<rect x="4" y="4" width="16" height="17" rx="3"/><rect x="8" y="2" width="8" height="5" rx="2" /><path d="m8 14 2 2 5-5"/>',
  eye:'<path d="M2 12Q12 -3 22 12Q12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  closed:'<path d="M3 3l18 18M9 5a11 11 0 0 1 13 7l-3 4M15 19C9 21 5 17 2 12l3-4"/>',
  accept:'<path d="m5 12 4 4L19 6"/>',left:'<path d="m15 6-6 6 6 6"/>',right:'<path d="m9 6 6 6-6 6"/>',
  table:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M10 9v11"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  play:'<path d="M6 4.5a1 1 0 0 1 1.5-.85l12 7.5a1 1 0 0 1 0 1.7l-12 7.5a1 1 0 0 1-1.5-.85Z"/>',
  pause:'<rect x="5" y="4" width="4" height="16" rx="1"/><rect x="15" y="4" width="4" height="16" rx="1"/>',
  reset:'<path d="M3.3 10a8.8 8.8 0 1 1 2.2 8M3.3 4.6V10h5.4"/>',
  undo:'<path d="m9 5-6 6 6 6M3 11h11a6.5 6.5 0 0 1 6.5 6.5V19"/>',
  step:'<path d="M5 5v14l11-7zM20 5v14"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  edit:'<path d="M13.5 6.5 17 3a2 2 0 0 1 2.9 0l1.2 1.2a2 2 0 0 1 0 2.8l-3.5 3.5M13.5 6.5l4.1 4L8 20l-5 1 1-5Z"/>',
  help:'<circle cx="12" cy="12" r="9.3"/><path d="M9 9a3 3 0 1 1 4.1 2.8c-1 .4-1.2.9-1.2 2M12 17h.01"/>',
  bulb:'<path d="M9 17c0-3.8-4-3.9-4-8a7 7 0 1 1 14 0c0 4.1-4 4.2-4 8zM9.6 20h4.8M11.5 22.4h1M12 16V11l2-2m-2 2-2-2"/>',
  expand:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
  shrink:'<path d="M9 4v5H4m11-5v5h5M9 20v-5H4m11 5v-5h5"/>',
  silent:'<path d="M3 9h4l5-4v14l-5-4H3ZM16 10l5 5m0-5-5 5"/>',
  sound:'<path d="M3 9h4l5-4v14l-5-4H3ZM16 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  check:'<path d="m5 12 4 4 10-10"/><circle cx="12" cy="12" r="10"/>'
};
const icon=k=>'<svg aria-hidden="true" class="ic" viewBox="0 0 24 24">'+shapes[k]+'</svg>';
all('[data-icon]').forEach(x=>x.insertAdjacentHTML('afterbegin',icon(x.dataset.icon)));
const labels={
 configure:['Wysokości rurek','Tube capacities'],
 mixHint:['Wpisz progi od lewej do prawej. Oddziel je spacjami. Każdy próg to liczba kulek, która uruchamia przeniesienie.','Enter the capacities from left to right, separated by spaces. Each capacity is the number of marbles that triggers a carry.'],
 mixInfo:['Wpisane progi dotyczą kolejnych rurek od lewej. Każda dodatkowa rurka powtarza ostatni próg. Możesz go określić osobno, dopisując następną liczbę. Jedna liczba ustawia stałą podstawę.','Capacities run from left to right. Each extra tube repeats the last capacity unless you enter another one. Enter a single number for a uniform base.'],
 mixName:['Zapis mieszany','Mixed radix'],
 subtitle:['Systemy pozycyjne i przeniesienia','Place value and carrying'],
 hide:['Ukryj liczby','Hide numbers'],show:['Pokaż liczby','Show numbers'],
 keep:['Przy zmianie podstawy zachowaj','When changing base, keep the same'],
 keepLayout:['Układ kulek','Marble layout'],keepValue:['Liczbę','Value'],
 series:['Ile kulek?','How many?'],pour:['Wsyp serię','Add batch'],restore:['Przywróć układ sprzed serii','Restore the layout before this batch'],
 arrange:['Ustaw kulki','Set marbles'],only:['Obserwuj rurki','Watch the tubes'],
 observe:['Dodawaj kulki i obserwuj, kiedy jedna z nich przechodzi do następnej rurki.','Add marbles and watch when one moves to the next tube.'],
 trial:['Doświadczenie z trzecią rurką','Experiment with the third tube'],
 testHint:['Ustawimy podstawę 5. W pierwszej rurce będą dwie kulki, w drugiej trzy. Wybierz z góry taką serię, aby ostatnia kulka wywołała pierwsze przeniesienie do trzeciej rurki.','Start in base 5 with two marbles in the first tube and three in the second. Choose a batch whose last marble triggers the first carry into the third tube.'],
 try:['Ustaw  2 · 3 · 0  w podstawie 5','Set  2 · 3 · 0  in base 5'],
 lower:['Niższe pozycje','Lower places'],higher:['Wyższe pozycje','Higher places'],details:['Rozkład liczby','Place values'],previous:['Poprzednie','Previous'],following:['Następne','Next'],format:['Zapis liczby','Number format'],use:['Zastosuj podstawę','Apply base'],
  title:['Counter','Counter'],help:['Jak to działa?','How it works'],langs:['Język','Language'],machine:['Mechanizm licznika','Counting mechanism'],back:['Cofnij dodanie kulki','Undo one marble'],reset:['Wyzeruj','Reset'],settings:['Odczyt i sterowanie','Reading and settings'],decimal:['Dziesiętnie','Decimal'],base:['Podstawa systemu','Number base'],speed:['Tempo animacji','Animation speed'],step:['Krok po kroku','Step by step'],examples:['Pokaż przeniesienie','Show a carry'],close:['Zamknij','Close'],offline:['Pełny pakiet offline · PL / EN · ZIP','Full offline kit · PL / EN · ZIP'],set:['Ustaw liczbę','Set a number'],apply:['Ustaw','Set value'],add:['Dodaj kulkę','Add marble'],next:['Dalej','Next step'],auto:['Auto','Auto'],pause:['Pauza','Pause'],resume:['Wznów','Resume'],stop:['Zatrzymaj','Stop'],mute:['Wyłącz dźwięk','Mute sound'],unmute:['Włącz dźwięk','Enable sound'],expand:['Powiększ widok','Expand view'],shrink:['Wróć do zwykłego widoku','Exit expanded view'],radix:['W podstawie ','Base '],cancel:['Anuluj bieżący ruch','Cancel this move'],startAuto:['Dodawaj kulki automatycznie','Add marbles automatically']
};
let hiddenNumbers=false,keepLayout=false,batch=null,restorePoint=null,trial=false;
let language=new URLSearchParams(location.search).get('lang')==='pl'?'pl':'en',base=4n,value=27n,steps=false,playing=false,paused=false,sound=false,large=false;
let run=null, lastResult=null, speed=1, raf=0, lastTime=0, countdown=0, ctx;
let offset=0,editingRadix=false,tablePage=0;
const pageSize=5,rowsPerPage=25,tempo=[0.25,0.5,1,2,4];
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
const pl=()=>language==='pl';
const tr=(a,b)=>pl()?a:b;
const t=k=>labels[k][pl()?0:1];
const title=(el,text)=>{el.title=text; el.setAttribute('aria-label',text)};
// Variable place sizes. The final threshold is repeated for higher places.
let pattern=null;
const threshold=(i,arr=pattern,uniform=base)=>arr?arr[Math.min(i,arr.length-1)]:uniform;
function mixedWeight(i){
 let x=1n;
 for(let j=0;j<i&&j<pattern.length;j++)x*=pattern[j];
 if(i>pattern.length)x*=threshold(i)**BigInt(i-pattern.length);
 return x
}
const compactList=arr=>arr.slice(0,5).map(x=>short(x,6)).join(' · ')+(arr.length>5?' …':'');
function mixedDigits(n,len){
 const ds=[];
 do{
   const b=threshold(ds.length);
   ds.push(n%b);n/=b
 }while(n>0n);
 if(len>=3)len=Math.max(len,pattern.length);
 while(ds.length<len)ds.push(0n);
 return ds
}
function asValue(ds,arr=pattern,b=base){
 return ds.reduceRight((n,d,i)=>n*threshold(i,arr,b)+d,0n)
}
function numberList(s){
 s=s.trim();if(!/^\d+(?:(?:\s*[,|·;]\s*|\s+)\d+)*$/.test(s))return null;
 const ds=s.match(/\d+/g).map(natural);
 return ds.includes(null)?null:ds
}
function setThresholds(arr){
 if(!arr||!arr.length||arr.some(x=>x<2n))return false;
 let n=current().n;
 if(keepLayout){
   const ds=digits(n);
   if(ds.some((d,i)=>d>=threshold(i,arr)))return false;
   n=asValue(ds,arr)
 }
 pattern=arr.length>1?arr:null;base=arr[0];
 $('baseInput').value=String(base);formError('base','');instruction();reset(n);return true
}
function mixPanel(){
 const on=!!pattern;
 $('mixed').setAttribute('aria-pressed',on);
 $('mixTitle').textContent=on?tr('Progi rurek','Tube capacities'):tr('Różne wysokości','Different heights');
 $('mixValues').textContent=on?compactList(pattern):'2 · 3 · 5';
 $('mixed').disabled=keepLayout&&(!!run||playing);
 $('mixed').title=on?pattern.join(' · '):t('configure');
 $('baseTitle').textContent=on?tr('Jedna podstawa','Uniform base'):t('base');
 $('keepLabelText').textContent=on?tr('Przy zmianie progów zachowaj','When changing capacities, keep'):t('keep');
}
function mixPreview(){
 const panel=$('mixPreview'),arr=numberList($('mixInput').value);
 panel.textContent='';
 if(!arr?.length||arr.some(a=>a<2n))return;
 if(arr.length===1){panel.textContent=tr('Wszystkie rurki mają próg ','All tubes have capacity ')+short(arr[0],14)+'.';return}
 if(arr.length>20||arr.some(a=>String(a).length>20))return;
 const limit=arr.reduce((s,d)=>s*d,1n),n=current().n,extra=arr.length+1;
 let msg=tr('Zakres bez dodatkowej rurki','Range without an extra tube')+'  0–'+short(limit-1n,16)+'. ';
 if(!keepLayout&&n>=limit&&!hiddenNumbers)msg+=tr('Dla liczby ','The value ')+short(n,16)+tr(' potrzebna jest też rurka nr ',' also requires tube ')+extra+'. ';
 msg+=tr('Rurka nr ','Tube ')+extra+tr(' ma wagę ',' has weight ')+short(limit,16)+tr(' i domyślny próg ',' and default capacity ')+short(arr.at(-1),12)+'.';
 if(arr.join(' ')==='60 60 24 7')msg+=' '+tr('Sekundy, minuty, godziny, dni i tygodnie.','Seconds, minutes, hours, days and weeks.');
 panel.textContent=msg
}
 $('mixed').onclick=()=>{
 dialog('mixDialog');formError('mix','');
 $('mixInput').value=pattern?pattern.join(' '):'2 3 5';
 mixPreview();$('mixInput').focus();$('mixInput').select()
};
all('[data-list]').forEach(x=>x.onclick=()=>{$('mixInput').value=x.dataset.list;mixPreview();formError('mix','');$('mixInput').focus()});
$('mixInput').oninput=()=>{formError('mix','');mixPreview()};
$('mixForm').onsubmit=e=>{
 e.preventDefault();
 const arr=numberList($('mixInput').value);
 if(!arr||arr.length===0||arr.some(x=>x<2n)){
   formError('mix',tr('Wpisz progi od 2 wzwyż. Oddziel je spacjami.','Use whole numbers of at least 2, separated by spaces.'));return
 }
 if(!setThresholds(arr)){
   formError('mix',tr('Stos musi być niższy niż jego próg. Zwiększ progi albo wybierz zachowanie liczby.','A stack must be below its threshold. Raise the capacities or choose to keep the value.'));return
 }
 $('mixDialog').close();reveal()
};

const power=(i,b=base)=>pattern?mixedWeight(i):b**BigInt(i);
const high=i=>[...String(i)].map(n=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[+n]).join('');
const short=(x,n=18)=>String(x).length<=n?String(x):String(x).slice(0,Math.ceil(n/2))+'…'+String(x).slice(-Math.floor(n/2));
function labelWeight(i,width=5){
  if(i===0)return '1';
  if(pattern)return i>width*4||String(mixedWeight(i)).length>width?'w'+(i+1):String(mixedWeight(i));
  if(i>width*4||String(base).length>width)return 'b'+high(i);
  const x=String(power(i));
  return x.length<=width?x:'b'+high(i);
}
function natural(s){
 s=s.trim();if(!/^[0-9]+$/.test(s))return null;
 try{return BigInt(s)}catch{return null}
}
let lessonPlaces=3;
function digits(n,b=base,len=lessonPlaces){
  if(pattern)return mixedDigits(n,len);
  const ds=[];
  if(b<=36n){
    const str=n.toString(Number(b));
    for(let i=str.length-1;i>=0;i--)ds.push(BigInt(parseInt(str[i],36)));
  }else{
    do{ds.push(n%b); n/=b}while(n>0n);
  }
  while(ds.length<len)ds.push(0n);
  return ds;
}
const digitSymbol=(d,b=base)=>!pattern&&b<=36n?d.toString(36).toUpperCase():'['+d+']';
function encoded(n,b=base){
  return !pattern&&b<=36n?n.toString(Number(b)).toUpperCase():digits(n,b,1).reverse().map(d=>digitSymbol(d,b)).join('');
}
function decoded(s,b=base){
  s=s.trim();if(!s)return null;
  let ds=[];
  if(!pattern&&b<=36n){
    if(!/^[a-zA-Z0-9]+$/.test(s))return null;
    ds=[...s].map(x=>BigInt(parseInt(x,36)));
  }else if(/^(?:\[\d+\]\s*)+$/.test(s)){
    ds=s.match(/\d+/g).map(x=>natural(x));
  }else if(/^\d+(?:\s+\d+)*$/.test(s)){
    ds=s.split(/\s+/).map(x=>natural(x));
  }else return null;
  if(pattern){
    ds.reverse();if(ds.some((d,i)=>d===null||d>=threshold(i)))return null;return asValue(ds)
  }
  let n=0n;
  for(const d of ds){
    if(d===null||d<0n||d>=b)return null;
    n=n*b+d;
  }
  return n;
}
function makePlan(n,b){
  const initial=digits(n,b);
  let count=0;
  while(initial[count]===threshold(count,pattern,b)-1n)count++;
  if(count===initial.length)initial.push(0n);
  const plan=[{kind:'lift',i:0,before:initial,ms:540}];
  // Generate only the active snapshot of a long carry chain.
  let saved=null,snapshot;
  function snapshotAt(j){
    if(saved!==j){
      saved=j;snapshot=initial.slice();snapshot.fill(0n,0,j);snapshot[j]++;
    }
    return snapshot;
  }
  for(let i=0;i<count;i++){
    plan.push({kind:'move',i,get before(){return snapshotAt(i)},ms:1110});
    plan.push({kind:'land',i,get before(){return snapshotAt(i+1)},ms:690});
  }
  return plan;
}

function numberGuide(){
 const button=(k,label)=>`<button type="button" class="action" data-demo="${k}">${icon('play')}${label}</button>`;
 const digit=(s,b)=>`<span aria-hidden="true">${s}<sub>${b}</sub></span><span class="sr">${s.split('').join(' ')}${tr(' w podstawie ',' in base ')}${b}</span>`;
 const example=(ds,ws,total)=>{
  let sum=ds.map((d,i)=>`<span style="color:${colors[i][0]}">${d} × ${ws[i]}</span>`).join(' + ');
  return `<div class="guideEq">${sum} = ${total}</div>`
 };
 const example9=`<div class="guideEq">${digit('9',10)} = ${digit('21',4)} = ${digit('1001',2)}</div>`;
 const nine=button('nine',tr('Pokaż 9 w podstawie 4','Show 9 in base 4'))+button('binary',tr('Pokaż 9 w podstawie 2','Show 9 in base 2'));
 const carry=button('carry',tr('Zobacz dwa przeniesienia','Watch two carries'));
 const mixButtons=button('first',tr('Ustaw progi 2, 3, 5','Set capacities 2, 3, 5'))+button('second',tr('Ustaw progi 3, 2, 5','Set capacities 3, 2, 5'));
 return pl()?`<h3>Co to jest system liczbowy?</h3>
 <p>Liczba mówi, ile czegoś jest. System liczbowy określa, jak zapisać tę liczbę za pomocą znaków i reguł. Dziewięć kulek można zapisać na kilka sposobów. Mała liczba u dołu wskazuje podstawę.</p>${example9}
 <p>W zapisie za pomocą kresek każda kreska oznacza jedną sztukę. W <b>systemie pozycyjnym</b> znaczenie cyfry zależy od jej miejsca. W liczbie 22 lewa dwójka oznacza dwie dziesiątki, a prawa dwie jedności. Razem to 20 + 2.</p>
 <h3>Co mówi podstawa?</h3>
 <p>W podstawie <b>b</b> używamy cyfr od 0 do b − 1. Od prawej strony zapisu ich wagi wynoszą 1, b, b², b³ i tak dalej. Zero oznacza puste miejsce. Na przykład w 102 nie ma dziesiątek.</p>
 <p>Na liczniku jedności są <b>po lewej</b>, tam, gdzie dokładamy kulki. Przy podstawie 4 trzy rurki mają wagi 1, 4 i 16. Ustaw jedną kulkę w pierwszej i dwie w drugiej. Otrzymasz dziewięć.</p>
 ${example([1,2,0],[1,4,16],9)}
 <p>Odczytaj cyfry od najwyższej zajętej pozycji, czyli od prawej rurki z kulkami. Zapis to <b>${digit('21',4)}</b>. Porównaj oba ustawienia tej samej liczby.</p>
 <div class="guideBtns">${nine}</div>
 <h3>Dlaczego pełna rurka się opróżnia?</h3>
 <p>W podstawie 4 mieszczą się cyfry 0, 1, 2 i 3. Czwarta kulka uruchamia przeniesienie. Cztery jedności zastępuje jedna czwórka. Jeśli w drugiej rurce były już trzy kulki, teraz mamy cztery czwórki. To jedna szesnastka. Każda wymiana zachowuje wartość.</p>
 <div class="guideEq">${digit('33',4)} + 1 = ${digit('100',4)}</div>
 <div class="guideBtns">${carry}</div>
 <h3>Co się zmienia przy różnych wysokościach?</h3>
 <p>W <b>systemie o podstawach mieszanych</b> każda rurka ma własny próg. Waga jednej kulki jest iloczynem progów wszystkich rurek po lewej. Podobnie liczymy czas. 60 sekund to minuta, 60 minut to godzina, a 24 godziny to doba.</p>
 <p>Dla progów 2, 3, 5 wagi wynoszą 1, 2 i 6. Próg 5 wpływa dopiero na czwartą rurkę, gdzie kulka jest warta 30. Zostaw po jednej kulce w dwóch pierwszych i cztery w trzeciej. Co się stanie po zamianie dwóch pierwszych progów?</p>
 ${example([1,1,4],[1,2,6],27)}${example([1,1,4],[1,3,6],28)}
 <div class="guideBtns">${mixButtons}</div>`:
 `<h3>What is a number system?</h3>
 <p>A number tells us how many. A numeral system gives us symbols and rules for writing that number. We can write the same nine marbles in different ways. The small number below each numeral is its base.</p>${example9}
 <p>In a tally, each mark stands for one. In a <b>positional system</b>, the value of a digit depends on its place. In 22, the left 2 means two tens and the right 2 means two units. Together they make 20 + 2.</p>
 <h3>What does the base tell us?</h3>
 <p>Base <b>b</b> uses digits from 0 to b − 1. Starting on the right of a written number, their place values are 1, b, b², b³ and so on. Zero holds an empty place. For example, 102 has no tens.</p>
 <p>On this counter the units are <b>on the left</b>, where we add marbles. In base 4 the first three tubes have weights 1, 4 and 16. Put one marble in the first tube and two in the second to make nine.</p>
 ${example([1,2,0],[1,4,16],9)}
 <p>Read from the highest occupied place, the rightmost tube with marbles. This gives <b>${digit('21',4)}</b>. Compare the two arrangements of the same number.</p>
 <div class="guideBtns">${nine}</div>
 <h3>Why does a full tube empty?</h3>
 <p>The digits in base 4 are 0, 1, 2 and 3. The fourth marble triggers a carry. Four units become one group of four. If the second tube already held three marbles, it now has four fours. They become one sixteen. Each exchange preserves the value.</p>
 <div class="guideEq">${digit('33',4)} + 1 = ${digit('100',4)}</div>
 <div class="guideBtns">${carry}</div>
 <h3>What if the tube heights differ?</h3>
 <p>In a <b>mixed-radix system</b> each tube has its own capacity. A marble is worth the product of all capacities to its left. We measure time this way. 60 seconds make a minute, 60 minutes make an hour, and 24 hours make a day.</p>
 <p>With capacities 2, 3, 5 the weights are 1, 2 and 6. The 5 affects the fourth tube, worth 30. Leave one marble in each of the first two tubes and four in the third. What happens when you swap the first two capacities?</p>
 ${example([1,1,4],[1,2,6],27)}${example([1,1,4],[1,3,6],28)}
 <div class="guideBtns">${mixButtons}</div>`
}
function explainSystems(){
 const h=tr('<h3>Od kulek do liczby</h3><p>Wybierz liczbę i progi. Wpuść wszystkie kulki z pojemnika. Pełną rurkę wymień na jedną kulkę w następnej. Liczba jednostek się nie zmienia. Na koniec zacznij zapis od prawej zajętej rurki i idź w lewo, także przez zera. Powtórz pokaz z tą samą liczbą, zmieniając podstawę.</p>','<h3>From marbles to numbers</h3><p>Choose a number and capacities. Empty the tray one marble at a time. Trade a full tube for one marble in the next tube. The value stays the same. Read from the rightmost occupied tube towards the left, including zeros. Try the same number in another base.</p>')+numberGuide();
 $('guideBody').innerHTML=h;
 $('guideTitle').textContent=tr('Systemy liczbowe i zapis pozycyjny','Number systems and place value');
 const old=$('explain').innerHTML;
 $('explain').innerHTML=`<section class="guide">${h}</section><details class="moreHelp"><summary>${tr('Obsługa licznika i duże podstawy','Using the counter and large bases')}</summary>${old}</details>`;
}
function demoSelected(e){
 const btn=e.target.closest('[data-demo]');if(!btn)return;
 const x=btn.dataset.demo;
 if(tutor.active())tutor.open('free');
 if($('info').open)$('info').close();
 const mode={nine:[4,9],binary:[2,9],carry:[4,15],first:[2,27,[2,3,5]],second:[3,28,[3,2,5]]}[x];
 base=BigInt(mode[0]);pattern=mode[2]?.map(BigInt)||null;
 hiddenNumbers=keepLayout=steps=false;
 $('baseInput').value=String(base);formError('base','');reset(BigInt(mode[1]));instruction();
 if(x==='carry')begin(700);
 window.scrollTo({top:0,behavior:'instant'})
}
$('explain').addEventListener('click',demoSelected);
$('guideBody').addEventListener('click',demoSelected);


function instruction(){
 const b=short(base,10);
 $('explain').innerHTML=pl()?
  '<p>Wpisz dowolną całkowitą podstawę <b>b ≥ 2</b> i zatwierdź ją znakiem ✓. Domyślnie zachowasz liczbę. Wybierz „Układ kulek”, by pozostawić kulki na miejscach i zmienić ich wartości. Każdy stos musi mieć mniej kulek niż nowa podstawa.</p>'+
  '<h3>Różne wysokości</h3><p>Każda rurka może mieć własny próg. Aby obliczyć wagę kulki, pomnóż progi wszystkich rurek po jej lewej stronie. Dla progów 2, 3, 5 wybierz przykład 29 + 1 i obserwuj trzy przeniesienia. Ostatni próg obowiązuje także w kolejnych rurkach. W widoku mieszanym powyżej 14 miejsc stos jest skrócony. Nad nim widać liczbę kulek i próg.</p>'+
  '<h3>Doświadczenie bez podpowiedzi</h3><p>Wybierz „Ustaw kulki”, a potem przykład 2 · 3 · 0. Zdecyduj, ile kulek wsypać naraz, aby dopiero ostatnia uruchomiła przeniesienie do trzeciej rurki. Wpisz tę liczbę i wybierz „Wsyp serię”. Strzałka obok przywraca układ sprzed serii. Odsłoń liczby lub powtórz próbę z tym samym układem w podstawie 7.</p>'+
  '<h3>Jak odczytać wynik?</h3><p>Przy stałej podstawie kulki od lewej są warte kolejno 1, b, b², b³ i tak dalej. Aby zapisać liczbę, odczytaj liczby kulek od prawej do lewej. Pomiń początkowe zera. Kliknij sumę pod wynikiem, aby sprawdzić każdą pozycję.</p>'+
  '<h3>Co się dzieje po dodaniu kulki?</h3><p>Po zapełnieniu kolumny górna przechodzi w prawo, a pozostałe wypadają. Gdy kolejna kolumna też się wypełni, ruch się powtarza. Włącz „Krok po kroku” i wybierz środkowy przykład, aby zobaczyć dwa przeniesienia.</p>'+
  '<h3>Jak wpisywać cyfry?</h3><p>Kliknij wybraną liczbę, żeby ją zmienić. W zapisie mieszanym cyfry podaj w nawiasach kwadratowych, od najwyższej pozycji. Dla stałych podstaw do 36 używamy znaków 0–9 i A–Z, gdzie A oznacza 10. Dla większych podstaw pisz każdą cyfrę osobno. Na przykład [1][15] w podstawie 60 oznacza 75.</p>'+
  '<p id="keyHint">Przy stałej podstawie powyżej 10 kulki układają się w rzędach. Powyżej 100 licznik pokazuje skrócony stos z liczbą pominiętych kulek. Gdy kolumn jest więcej niż pięć, można przesuwać widok. Spacja dodaje kulkę albo wykonuje kolejny krok.</p>':
  '<p>Enter any whole number <b>b ≥ 2</b> as the base and confirm with ✓. By default the value stays the same. Choose “Marble layout” to keep the stacks in place and change their weights. Each stack must be shorter than the new base.</p>'+
  '<h3>Different heights</h3><p>Each tube can have its own capacity. A marble is worth the product of all capacities to its left. Set 2, 3, 5 and choose 29 + 1 to see three carries. The last capacity repeats in further tubes. In mixed mode, stacks above 14 places are shortened and labelled with count and capacity.</p>'+
  '<h3>Try it with the numbers hidden</h3><p>Choose “Set marbles”, then 2 · 3 · 0. Pick a batch whose last marble triggers the first carry into the third tube. Enter the amount and choose “Add batch”. The arrow next to it restores the initial layout. Show the numbers or try the same stacks in base 7.</p>'+
  '<h3>How do I read it?</h3><p>With a uniform base the values from left to right are 1, b, b², b³ and so on. Read the marble counts from right to left, skipping leading zeros. Select the sum below the result for details of each place.</p>'+
  '<h3>What happens when I add a marble?</h3><p>When a column fills up, the top marble moves to the right and the others fall out. If the next column fills up too, the process repeats. Turn on “Step by step” and choose the middle example to see two carries.</p>'+
  '<h3>How do I enter digits?</h3><p>Click either number to edit it. For mixed radix use brackets, highest place first. For uniform bases up to 36, use 0–9 and A–Z, where A means 10. Above 36, write each digit separately. For instance, [1][15] in base 60 represents 75.</p>'+
  '<p id="keyHint">With a uniform base above 10, marbles are arranged in rows. Above 100, a label counts the marbles skipped in a shortened stack. Scroll through positions if there are more than five columns. Space adds a marble or advances one step.</p>';
 explainSystems();
}
function setSpeed(){
  speed=tempo[+$('speed').value];
  $('speed').style.setProperty('--pct',+$('speed').value*25+'%');
  const label=String(speed).replace('.',pl()?',':'.')+'×';
  $('speedLabel').textContent=label;$('speed').setAttribute('aria-valuetext',label);
}
function translate(){
  document.documentElement.lang=language; document.title=t('title');
  const desc=document.querySelector('meta[name=description]');
  if(desc)desc.content=tr('Zmieniaj podstawy systemów pozycyjnych, obserwuj przeniesienia i rozwiąż 96 zadań z licznikiem kulkowym.','Explore place value and carrying with marbles, choose a different base for each tube and try 96 exercises.');
  all('[data-t]').forEach(x=>x.textContent=t(x.dataset.t));
  all('[data-a]').forEach(x=>title(x,t(x.dataset.a)));
  all('[data-language]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.language===language));
  setSpeed(); instruction(); render();
}
// Diagram colors follow place values. Each row provides ink, highlight, body, shadow and rim.
const colors=[
 ['#2059df','#92ceff','#377eff','#164ad7','#0a2e96'],
 ['#008470','#8ffbe0','#16d6ac','#00a18a','#026457'],
 ['#bd5700','#ffe89c','#ffb538','#fa7814','#ba4505'],
 ['#7143d4','#dfc8ff','#aa7dff','#7952e1','#472297'],
 ['#c03762','#ffc4d8','#ff82a4','#ec4775','#8c2547'],
 ['#02738f','#b7f4ff','#42c8ee','#0696bf','#005575'],
 ['#7b6010','#fffca9','#ffd23b','#cd9304','#845103'],
 ['#444c7e','#c3d6fd','#8193cd','#566398','#272d5a']
];
const mix=(a,b,f)=>a+(b-a)*f;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>t*t*(3-2*t);
const ang=t=>Math.sin(Math.PI*clamp(t));
const rounded=(x,y,w,h,r,fill,attr='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" '+attr+'/>';
const path=(d,attr)=>'<path d="'+d+'" '+attr+'/>';
function grad(id,stops,attr='',tag='linearGradient'){
  return '<'+tag+' id="'+id+'" '+attr+'>'+stops.map(([offset,color,opacity=1])=>'<stop offset="'+offset+'%" stop-color="'+color+'" stop-opacity="'+opacity+'"/>').join('')+'</'+tag+'>';
}
function defs(){
 let out='<defs>'+
  grad('glass',[[0,'#8baace',.48],[5,'#cee5fc',.75],[15,'#fff',.87],[31,'#eef7ff',.52],[60,'#fbfdff',.53],[86,'#daebfc',.7],[95,'#aac5e2',.81],[100,'#d7e8f7',.56]])+
  grad('shine',[[0,'#fff',.1],[6,'#fff',.8],[11,'#fff',.15],[15,'#fff',.33],[20,'#fff',0],[72,'#fff',0],[85,'#fff',.08],[89,'#fff',.32],[93,'#fff',0],[100,'#7494b1',.23]])+
  grad('metal',[[0,'#90a5bc'],[4,'#c8d6e6'],[10,'#f8fbff'],[18,'#c6d4e5'],[32,'#ecf2f9'],[52,'#f9fcff'],[75,'#bdcde0'],[84,'#a1b6cf'],[95,'#e1eaf2'],[100,'#91a7c0']])+
  grad('plinth',[[0,'#e9f1fb'],[12,'#fcfdff'],[50,'#f0f5fc'],[94,'#d7e4f2'],[100,'#cbd9ec']],'x2="0" y2="1"')+
  grad('floor',[[0,'#233c66',.27],[65,'#355579',.105],[100,'#446494',0]],'','radialGradient')+
  grad('specular',[[0,'#fff',.9],[45,'#fff',.37],[100,'#fff',0]],'','radialGradient')+
  '<filter id="soft" x="-35%" y="-30%" width="180%" height="190%"><feDropShadow dx="0" dy="4" stdDeviation="3" flood-color="#183863" flood-opacity=".19"/></filter>';
 colors.forEach(([ink,light,body,shade,rim],i)=>{
  out+=grad('g'+i,[[0,light],[32,body],[65,shade],[90,rim],[100,shade]],'cx=".33" cy=".24" r=".79"','radialGradient');
  out+='<g id="orb'+i+'"><circle r="50" fill="url(#g'+i+')" stroke="'+rim+'" stroke-width=".65"/>'+
   '<ellipse cx="-15" cy="-25" rx="27" ry="15" transform="rotate(-27 -15 -25)" fill="url(#specular)"/>'+
   '<ellipse cx="-18" cy="-28" rx="11" ry="5.8" transform="rotate(-32 -18 -28)" fill="white" opacity=".8"/>'+
   path('M-34 25Q-9 54 28 31 Q-7 61 -34 25','fill="'+light+'" opacity=".44"')+
   '<circle cx="29" cy="24" r="12" fill="url(#specular)" opacity=".15"/></g>';
 });
 return out+'</defs>';
}
const definitions=defs();
function rail(L,i,active=false){
 const {x,top,w,gap}=L;
 let dx=Math.min(w*.42,38),a=x(i)+dx,c=x(i+1)-dx;
 if(L.across>1||L.compact){a=x(i)+Math.min(gap*.3,51);c=x(i+1)-Math.min(gap*.3,51)}
 let y=top-14,h=Math.min(47,gap*.225,top-29);
 const d='M'+a+' '+y+' Q'+(a*.48+c*.52)+' '+(y-h*1.64)+' '+c+' '+y;
 const color=active?pigment(i)[0]:'#91a5bf';
 return path(d,'fill="none" stroke="'+color+'" stroke-width="2.9" stroke-dasharray="6.5 8" stroke-linecap="round"')+
   '<g transform="translate('+c+' '+y+') rotate('+(Math.atan2(h*1.64,(c-a)*.48)*180/Math.PI)+')">'+path('M-11 -7L0 0 -11 7','fill="none" stroke="'+color+'" stroke-width="3.1" stroke-linejoin="round" stroke-linecap="round"')+'</g>';
}
function column(L,i){
 const {x,w,top,bottom,pitch,gap,b}=L, h=bottom-top,left=-w/2,right=w/2;
 const a=w+11,foot=Math.min(gap*.85,Math.max(108,w+36)),lip=Math.min(16,w*.19);
 const num=labelWeight(offset+i,4),ink=pigment(i)[0];
 const fontSize=Math.min(foot>105?28:foot>82?24:20,(foot-14)/(.62*(num.length+1)));
 const stroke='stroke="#91a9c5" stroke-width="1.5"';
 let back='',front='';
 back+='<ellipse cx="0" cy="'+(bottom+47)+'" rx="'+(foot*.82)+'" ry="15" fill="url(#floor)"/>';
 back+=rounded(left,top,w,h,7,'url(#glass)',stroke)+
   rounded(left+3,top+3,w-6,h-5,6,'none','stroke="#fff" stroke-width="2.4"')+
   rounded(left+7,top+8,w-14,h-12,4,'none','stroke="#b1c7df" stroke-width=".95"');
 for(let j=1;j<b;j++){
   let y=bottom-j*pitch-L.extra;
   back+=path('M'+(left+7)+' '+y+'h'+(w-14),'stroke="#b9c9de" stroke-dasharray="4.5 4" stroke-width="1.6"');
   front+=path('M'+(left+2)+' '+y+'h'+(w*.135)+' M'+(right-2)+' '+y+'h-'+(w*.135),'stroke="#7892b1" stroke-width="2.9" stroke-linecap="round"');
 }
 front+=rounded(left,top+4,w,h-4,5,'url(#shine)')+
    rounded(left+4,top+5,3,h-6,1.5,'white','opacity=".85"');
 back+=rounded(-a/2,top-lip*.6,a,lip,lip*.32,'url(#metal)',stroke)+
    rounded(-a/2+3,top-lip*.6+1,a-6,2,1,'#fff','opacity=".9"')+
    rounded(left+1,top+lip*.48,w-2,2,1,'#4e6d94','opacity=".27"');
 front+=rounded(-a/2,bottom-5,a,13,4,'url(#metal)',stroke);
 front+=rounded(-a/2+3,bottom-4,a-6,2,1,'#fff','opacity=".82"');
 const wide=foot>=100&&num.length<4;
 front+=rounded(-foot/2+3,bottom+12,foot-6,38,10,'#889db8')+
   rounded(-foot/2,bottom+5,foot,41,10,'url(#plinth)','stroke="#91a8c3" stroke-width="1.5"')+
   rounded(-foot/2+7,bottom+7,foot-14,2,1,'white');
 if(wide) for(let d of [-1,1]){
    let cx=d*(foot/2-12);
    front+='<circle cx="'+cx+'" cy="'+(bottom+26)+'" r="3.7" fill="#afc1d7" stroke="#fdffff" stroke-width="1"/>'+
       path('M'+(cx-1.6)+' '+(bottom+27.6)+'l3.2-3.2','stroke="#6d86a0" stroke-width="1.3"');
 }
 front+='<text class="weight" x="0" y="'+(bottom+25.8+fontSize*.35)+'" text-anchor="middle" fill="'+ink+'" font-size="'+fontSize+'" font-family="DM,Arial,sans-serif" font-weight="700" letter-spacing="-.6">×'+num+'</text>';
 const group=s=>'<g transform="translate('+x(i)+' 0)">'+s+'</g>';
 return {back:group(back),front:group(front)};
}
let sceneKey='',layer;
const pigment=j=>colors[(j+offset)%colors.length];
function layout(radix,n){
 const compact=radix>100n, slots=compact?5:Number(radix);
 const across=compact?1:Math.min(6,Math.ceil(slots/10));
 const b=Math.ceil(slots/across),gap=Math.min(226,682/n),x=i=>360+(i-(n-1)*.5)*gap;
 const pitch=Math.min(gap*.46,99,288/b,across===1?100:(gap*.46-7)/across);
 const r=pitch*(across===1?.489:.467);
 const w=across===1?Math.max(pitch*1.27,compact?Math.min(101,gap*.535):42):pitch*across+12;
 const extra=across>1?6:0, bottom=240+pitch*b/2+extra,top=bottom-b*pitch-2*extra,y=j=>bottom-(j+.5)*pitch-extra;
 // The last row may be shorter. Its slots are centered above the complete rows.
 function slot(j,m){
   const row=Math.floor(m/across), k=m%across;
   const width=row===b-1?slots-row*across:across;
   return [x(j)+(k-(width-1)/2)*pitch,y(row)];
 }
 return {b,n,gap,x,pitch,r,w,top,bottom,y,across,slots,compact,slot,extra};
}
function prepare(L){
 const key=[base,L.n,offset].join('|');
 if(sceneKey===key)return;
 sceneKey=key;
 let before='',after='';
 const pad=(L.n>=4&&L.top-L.r*2<85)||L.n===pageSize?56:0;
 $('machine').setAttribute('viewBox','0 '+(-pad)+' 720 '+(452+pad));
 for(let i=0;i<L.n;i++){
   const col=column(L,i);
   before+=col.back;after+=col.front;
   if(L.across>1)for(let k=0;k<L.slots;k++){
      const [cx,cy]=L.slot(i,k);
      before+='<circle cx="'+cx+'" cy="'+cy+'" r="'+L.r*.91+'" stroke="#b6cade" stroke-width="1" fill="#e1edfb" opacity=".58"/>';
   }
   if(i+1<L.n)before+=rail(L,i);
 }
 $('machine').innerHTML=definitions+before+'<g id="marbles"></g>'+after+'<g id="flying"></g>';
 layer={below:$('marbles'),above:$('flying')};
}
function orb(i,x,y,r,opacity=1){
 return '<use href="#orb'+((i+offset)%colors.length)+'" transform="translate('+x+' '+y+') scale('+r/50+')" opacity="'+opacity+'"/>';
}
function arcPoint(L,i,t,place){
 const {x,y,r,top,gap}=L;
 const u=ease(t),start=L.slot(i,L.slots-1),end=L.slot(i+1,place);
 const c=mix(start[0],end[0],u), peak=Math.max(r+6,top-r-9);
 return [c,mix(start[1],peak,1-(1-clamp(t*2.1))**2)-Math.min(18,peak-r-2)*ang(u)];
}
function marbleLabel(x,y,text,width,ink,size=22){
 let sz=Math.min(size,(width-8)/(.61*text.length));
 return '<g transform="translate('+x+' '+y+')">'+rounded(-width/2,-15,width,30,9,'#fff','stroke="'+ink+'" stroke-width="1.25"')+
   '<text y="'+(sz*.34)+'" fill="'+ink+'" text-anchor="middle" font-weight="700" font-size="'+sz+'">'+text+'</text></g>';
}
function visualCount(count,L){return L.compact&&count>4n?5:Number(count)}
function skipText(count){
 const s=String(count-4n);
 return s.length>5?'…':'+'+s;
}
// The eye can compare stack heights on a single scale for thresholds up to 14.
function drawMixed(){
 const ph=run?.plan[run.index],full=ph?ph.before:digits(value),kind=ph?.kind;
 offset=Math.max(0,Math.min(Math.max(0,full.length-pageSize),offset));
 const ds=full.slice(offset,offset+pageSize),n=ds.length;
 const caps=ds.map((_,j)=>threshold(j+offset)),slots=caps.map(c=>Number(c>14n?14n:c));
 const tallest=Math.max(...slots),gap=Math.min(226,682/n),x=i=>360+(i-(n-1)*.5)*gap;
 const pitch=Math.min(gap*.435,89,287/tallest),r=pitch*.483,w=Math.max(54,pitch*1.27);
 const bottom=241+pitch*tallest/2,y=k=>bottom-(k+.5)*pitch,top=j=>bottom-pitch*slots[j];
 const count=(j,d)=>d>14n?14:Number(d);
 const key='mixed|'+caps.join('-')+'|'+offset;
 const arc=(j,t)=>{
   const a=top(j)-r-18,c=top(j+1)-r-18,q=Math.min(a,c)-32;
   return (1-t)**2*a+2*t*(1-t)*q+t*t*c
 };
 const railD=(j,active)=>{
   let dx=Math.max(w*.52,Math.min(gap*.3,49)+5);
   let a=x(j)+dx,c=x(j+1)-dx;
   const start=top(j)-29,end=top(j+1)-29,mid=Math.min(start,end)-Math.min(56,gap*.31),midX=(a+c)*.5;
   const col=active?pigment(j)[0]:'#91a5bf';
   return path('M'+a+' '+start+'Q'+midX+' '+mid+' '+c+' '+end,'fill="none" stroke="'+col+'" stroke-width="2.7" stroke-dasharray="6 7" stroke-linecap="round"')+
   '<g transform="translate('+c+' '+end+') rotate('+(Math.atan2(end-mid,c-midX)*180/Math.PI)+')">'+path('M-11 -7L0 0 -11 7','fill="none" stroke="'+col+'" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round"')+'</g>'
 };
 if(sceneKey!==key){
   sceneKey=key;let back='',front='';
   $('machine').setAttribute('viewBox','0 -38 720 490');
   for(let j=0;j<n;j++){
     const col=column({x,top:top(j),bottom,w,gap,b:slots[j],pitch,extra:0},j);
     back+=col.back;front+=col.front;
     if(j<n-1)back+=railD(j,false)
   }
   $('machine').innerHTML=definitions+back+'<g id="marbles"></g>'+front+'<g id="flying"></g>';
   layer={below:$('marbles'),above:$('flying')}
 }
 const raw=run?.p||0,p=reduceMotion.matches?+(raw>=.5):raw,i=(ph?.i??0)-offset;
 const pouring=kind==='move'||kind==='land',rise=ease(clamp(p/.84));
 let lower='',upper='';
 const drawPiece=(j,k,num,cx,cy,ratio=1,opacity=1)=>{
   if(num>14n&&k===6)return '<g opacity="'+opacity+'">'+marbleLabel(cx,cy,'+'+short(num-13n,4),Math.min(w-4,56)*ratio,pigment(j)[0],16)+'</g>';
   return orb(j,cx,cy,r*ratio,opacity)
 };
 for(let j=0;j<n;j++){
    const receiving=kind==='land'&&j===i+1,first=kind==='lift'&&j===0;
    let d=kind==='move'&&j===i?0n:ds[j]-(receiving?1n:0n);
    const inPlace=first&&p>=.8||receiving&&p>=.68;
    if(inPlace&&d>=14n)d++;
    const q=count(j,d);
    for(let k=0;k<q;k++)lower+=drawPiece(j,k,d,x(j),y(k)-(first&&q<14?pitch*rise:0));
    if(first){
      if(q<14)lower+=orb(j,x(j),y(0)+pitch*(1-rise),r,clamp(p*6));
      else if(!inPlace)lower+=orb(j,x(j),y(0)+pitch*(1-rise),r,.8*ang(rise))
    }
    const shown=d+(inPlace&&q<14?1n:0n);
    if(!(pouring&&(j===i||j===i+1))&&(caps[j]>14n||!hiddenNumbers)){
      const label=caps[j]>14n?short(shown,6)+' / '+short(caps[j],6):String(shown)+' / '+caps[j];
      upper+=marbleLabel(x(j),top(j)-35,label,Math.min(gap*.6,98),pigment(j)[0],20)
    }
 }
 if(pouring){
   const lane=(x(i)+x(i+1))/2, start=y(slots[i]-2)-r-4;
   const laneW=Math.min(pitch+9,gap-w-7),factor=Math.min(.91,(laneW-2)/pitch);
   const shift=kind==='move'?ease(clamp((p-.08)/.54)):1,fall=kind==='move'?0:clamp(p/.78);
   const opacity=kind==='move'?ease(clamp(p*3)):1-ease(clamp(p/.9));
   upper+=rounded(lane-laneW/2,start,laneW,bottom-start+26,10,'#deebf8','stroke="#8aa7ca" stroke-width="2" stroke-dasharray="6 6" opacity="'+opacity+'"');
   for(let k=0;k<slots[i]-1;k++){
     const py=y(k)+(bottom+2*r-start)*fall**2;
     const alpha=clamp((bottom+2*r-py)/(2*r));
     if(alpha>0)upper+=drawPiece(i,k,caps[i],mix(x(i),lane,shift),py,mix(1,factor,shift),alpha)
   }
   if(kind==='move'){
     upper+=railD(i,true);
     const t=ease(clamp((p-.38)/.62)),cy=mix(y(slots[i]-1),arc(i,t),ease(clamp(p/.39))),cx=mix(x(i),x(i+1),t);
     upper+=orb(i,cx,cy,r);
     if(t>.47)upper+=orb(i+1,cx,cy,r,ease(clamp((t-.47)/.46)))
   }else{
     const dest=ds[i+1],end=y(count(i+1,dest)-1);
     if(dest<=14n||p<.68){
       const cy=mix(arc(i,1),end,clamp(p/.68)**2)-ang((p-.68)/.31)*r*.22;
       upper+=orb(i+1,x(i+1),cy,r)
     }
   }
 }
 layer.below.innerHTML=lower;layer.above.innerHTML=upper
}

function draw(){
 if(pattern)return drawMixed();
 const phase=run?.plan[run.index],full=phase?phase.before:digits(value),kind=phase?.kind;
 const max=Math.max(0,full.length-pageSize);
 offset=Math.max(0,Math.min(max,offset));
 const ds=full.slice(offset,offset+pageSize),L=layout(base,ds.length);
 prepare(L);
 const {x,y,r,top,bottom,w,gap,pitch,slot,compact,across,slots}=L;
 const i=(phase?.i??0)-offset;
 const raw=run?.p||0, p=reduceMotion.matches?+(raw>=.5):raw;
 let stationary='',moving='';
 const s=ease(clamp(p/.86)),raise=(1-(1-s)**2)+.026*ang((p-.6)/.4);
 const inFlight=kind==='move'||kind==='land';
 for(let j=0;j<ds.length;j++){
  const elevated=kind==='lift'&&j===0&&offset===0;
  let quantity=ds[j];
  if(kind==='move'&&j===i)quantity=0n;
  if(kind==='land'&&j===i+1)quantity--;
  const arriving=kind==='land'&&j===i+1;
  const merged=compact&&arriving&&quantity>=4n&&p>=.68;
  if(merged)quantity++;
  const count=visualCount(quantity,L);
  if(count||elevated)stationary+='<ellipse cx="'+x(j)+'" cy="'+(bottom-2)+'" rx="'+Math.max(r*1.3,w*.44)+'" ry="7" fill="url(#floor)"/>';
  const adding=elevated&&quantity<4n||elevated&&!compact;
  const stack=across===1&&adding;
  for(let m=0;m<count;m++){
    const [cx,cy]=slot(j,m);
    if(compact&&m===2&&(count===5||(elevated&&quantity===4n&&p>=.8)))continue;
    const dy=stack?pitch*raise:0;
    stationary+=orb(j,cx,cy-dy,r);
  }
  if(elevated){
    if(stack)stationary+=orb(0,x(0),y(0)+pitch*(1-raise),r,clamp(p*6));
    else if(!compact){
      const [cx,cy]=slot(0,count);
      stationary+=orb(0,cx,cy+(pitch*.7)*(1-raise),r*raise,raise);
    }else{
      const [cx,cy]=slot(0,4);
      if(quantity===4n)stationary+=orb(0,cx,cy+pitch*(1-raise),r,raise);
      else stationary+=orb(0,cx,cy+pitch*4*(1-raise),r*.9,.76*ang(raise));
    }
  }
  const visible=quantity+(elevated&&p>=.8?1n:0n);
  if(compact&&visible>4n){
    moving+=marbleLabel(x(j),y(2),skipText(visible),w-10,pigment(j)[0],20);
  }
  if((across>1||compact)&&!(inFlight&&(j===i||j===i+1))){
    const size=Math.min(gap*.51,92);
    moving+=marbleLabel(x(j),top-31,short(visible,5),size,pigment(j)[0],22);
  }
 }
 if(inFlight){
   const lane=x(i)+gap/2;
   const q=kind==='move'?p:1,lift=clamp((q-.10)/.90);
   if(kind==='move'||p<.9){
     if(kind==='move'&&p<.92)moving+=rail(L,i,true);
     const show=(kind==='move'?ease(clamp(p*3)):1-ease(clamp(p/.9)))*.86;
     const laneWidth=Math.min(gap-w-7,Math.max(across*pitch+8,compact?87:30));
     const start=slot(i,slots-2)[1]-r-4;
     moving+=rounded(lane-laneWidth/2,start,laneWidth,bottom-start+26,10,'#deebf8','stroke="#8aa7ca" stroke-width="2" stroke-dasharray="6 6" opacity="'+show+'"');
     const shift=kind==='move'?ease(clamp((q-.08)/.54)):1,drop=kind==='move'?0:clamp(p/.78);
     const scale=Math.min(.91,(laneWidth-2)/(across*pitch));
     for(let m=0;m<slots-1;m++){
       const [sx,sy]=slot(i,m);
       const py=sy+(bottom+2*r-start)*drop*drop;
       const alpha=clamp((bottom+2*r-py)/(2*r));
       const px=mix(sx,lane+(sx-x(i))*scale,shift);
       if(alpha<=0)continue;
       if(compact&&m===2)moving+='<g opacity="'+alpha+'">'+marbleLabel(px,py,skipText(base),laneWidth-2,pigment(i)[0],18)+'</g>';
       else moving+=orb(i,px,py,r*mix(1,scale,shift),alpha);
     }
   }
   const endCount=ds[i+1]+(kind==='move'?1n:0n);
   const targetPlace=visualCount(endCount,L)-1;
   const [cx,cy]=arcPoint(L,i,lift,targetPlace);
   if(kind==='move'){
     moving+=orb(i,cx,cy,r);
     if(lift>.55)moving+=orb(i+1,cx,cy,r,ease(clamp((lift-.55)/.3)));
   }else{
     const target=slot(i+1,targetPlace)[1],fall=clamp(p/.68);
     const bounce=ang((p-.68)/.31)*Math.min(r*.3,(target-cy)*.055);
     const height=mix(cy,target,fall*fall)-bounce;
     if(!compact||endCount<=5n||p<.68)moving+=orb(i+1,cx,height,r);
   }
 }
 layer.below.innerHTML=stationary;
 layer.above.innerHTML=moving;
}
function current(){
 if(!run)return {n:value,ds:digits(value)};
 const phase=run.plan[run.index],ds=phase.before.slice();
 if(phase.kind==='lift'&&run.p<.8)return {n:value,ds};
 if(phase.kind==='lift')ds[0]++;
 if(phase.kind==='move'&&run.p>=.78){ds[phase.i]=0n;ds[phase.i+1]++}
 return {n:value+1n,ds};
}
function levelStyle(j){return 'color:'+colors[j%colors.length][0]}
function readout(){
 const {n,ds}=current(),ns=digits(n,base,1);
 const dec=String(n), rep=encoded(n), radix=String(base);
 const long=pattern?rep.length>10||dec.length>4:dec.length>5||rep.length>8||radix.length>5||rep.length+.6*radix.length>8.9;
 $('numbers').classList.toggle('long',long);
 $('decimal').textContent=short(n,36);
 $('edit').style.fontSize=long?(dec.length>11?'1.23rem':'1.88rem'):'clamp(1.42rem,'+(Math.min(3.64,6.9/dec.length)*.87)+'rem + .35vw,'+Math.min(3.64,7.2/dec.length)+'rem)';
 title($('edit'),t('set')+' ('+short(n,45)+')');
 $('radix').textContent=pattern?t('mixName'):t('radix')+short(base,15);
 const sz=pattern?.58:rep.length<=3?.95:Math.min(.83,3.35/(rep.length+.25*radix.length));
 $('baseNumber').style.fontSize=long?(rep.length<=11?'1.8rem':rep.length<=21?'1.32rem':'1.06rem'):'clamp('+sz*2.85+'rem,'+sz*5.2+'vw,'+sz*3.64+'rem)';
 const cut=ns.length>24;
 let colored='';
 for(let i=ns.length-1;i>=0;i--){
   if(cut&&i===ns.length-11){colored+='…';i=9}
   colored+='<span style="'+levelStyle(i)+'">'+short(digitSymbol(ns[i]),30)+'</span>';
 }
 $('baseNumber').innerHTML=colored+(pattern||radix.length>5?'':'<sub>'+base+'</sub>');
 title($('baseNumber'),pattern?t('mixName')+' '+short(rep,45):tr('Edytuj zapis w podstawie ','Edit in base ')+short(base,20)+' ('+short(rep,45)+')');
 const terms=ds.map((d,i)=>[d,i]).filter(([d,i])=>ds.length<=4||d>0n);
 const parts=terms.map(([d,i])=>[d,labelWeight(i,6),i]);
 let line=parts.reduce((s,[d,w])=>s+String(d).length+w.length+3,0);
 const expression=parts.length<=5&&line<33?parts.map(([d,w,i])=>'<span style="'+levelStyle(i)+'">'+d+' × '+w+'</span>').join('<span class="plus">+</span>'):t('details');
 $('formula').innerHTML=expression+icon('table');
 $('formula').style.fontSize=line<19?'1.12rem':'.96rem';
 let tips=[];
 if(pattern){
   tips.push(tr('Wagi od lewej wynoszą ','Weights from the left are ')+compactList(ds.slice(0,6).map((_,i)=>power(i)))+'. '+(ds.length>pattern.length?tr('Od rurki nr ','From tube ')+(pattern.length+1)+tr(' licznik powtarza ostatni próg ',' the counter repeats the last capacity ')+short(pattern.at(-1),9)+'.':tr('Kolejne rurki powtórzą ostatni próg.','Extra tubes will repeat the last capacity.')));
   if(pattern.some(b=>b>14n))tips.push(tr('Stosy powyżej 14 miejsc są skrócone.','Stacks above 14 places are shortened.'));
 }
 else if(base>36n)tips.push(tr('Każdy nawias oznacza jedną cyfrę.','Each bracketed number is one digit.'));
 else if(base>10n){
   const letters=Array.from(new Set(ns.filter(n=>n>9n))).sort((a,b)=>Number(a-b));
   if(letters.length&&letters.length<=5)tips.push(letters.map(d=>digitSymbol(d)+' = '+d).join(' · '));
   else tips.push('A = 10'+(base>11n?'  …  '+digitSymbol(base-1n)+' = '+(base-1n):''));
 }
 if(!pattern&&base>100n)tips.push(tr('Nad kolumną podano liczbę wszystkich kulek, w środku zaznaczono pominięte.','The top label counts all marbles. The middle label indicates those omitted.'));
 if(labelWeight(ds.length-1,4).startsWith('b'))tips.push('b = '+short(base,20));
 $('legend').textContent=tips.join(' ');
 $('machine').setAttribute('aria-label',tr('Wartość ','Value ')+short(n,40)+'. '+tr('Widoczne kolumny od lewej. ','Visible columns from the left. ')+ds.slice(offset,offset+pageSize).map((d,j)=>short(d,20)+' × '+labelWeight(j+offset,9)).join(', '));
 if(hiddenNumbers)$('machine').setAttribute('aria-label',tr('Liczby kulek od lewej. ','Marble counts from the left. ')+ds.slice(offset,offset+pageSize).map(d=>String(d)).join(', '));
 $('viewRange').hidden=ds.length<=pageSize;
 $('hide').classList.toggle('condense',ds.length>pageSize);
 $('which').textContent=(offset+1)+'–'+Math.min(offset+pageSize,ds.length)+' / '+ds.length;
 $('lower').disabled=offset===0||!!run;
 $('higher').disabled=offset+pageSize>=ds.length||!!run;
}
function table(){
 const {n,ds}=current();
 const count=ds.length,pages=Math.ceil(count/rowsPerPage);
 tablePage=Math.min(Math.max(0,tablePage),pages-1);
 const from=tablePage*rowsPerPage,to=Math.min(count,from+rowsPerPage);
 $('fullNumber').textContent=tr('Dziesiętnie ','Decimal ')+n+'  ·  '+(pattern?t('mixName'):t('radix')+base)+'  →  '+encoded(n);
 $('tableHead').innerHTML='<tr>'+[tr('Pozycja','Place'),tr('Próg','Capacity'),tr('Liczba kulek','Marbles'),tr('Waga','Weight'),tr('Wartość','Value')].map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr>';
 let html='',parts=[],weight=power(from);
 for(let i=from;i<to;i++){
   const d=ds[i], result=d*weight;
   html+='<tr><td style="'+levelStyle(i)+'">'+ (pattern?String(i+1):'b'+high(i))+'</td><td>'+threshold(i)+'</td><td>'+d+'</td><td>'+weight+'</td><td>'+result+'</td></tr>';
   parts.push(d+' × '+weight);weight*=threshold(i);
 }
 $('rows').innerHTML=html;
 $('decomposition').textContent=pages===1?parts.join(' + ')+' = '+n:'';
 $('detailsFoot').hidden=pages===1;
 $('pageNo').textContent=(tablePage+1)+' / '+pages;
 $('prev').disabled=tablePage===0;$('nextPage').disabled=tablePage+1>=pages;
 $('tableBox').scrollTop=0;
}
function formError(type,msg){
 const input=$(type+'Input');$(type+'Error').textContent=msg;input.setAttribute('aria-invalid',!!msg);
 if(msg)input.focus()
}
function formatInput(isRadix,initial=false){
 const el=$('numInput'), n=initial?current().n:editingRadix?decoded(el.value):natural(el.value);
 if(n!==null)el.value=isRadix?encoded(n):String(n);
 editingRadix=isRadix;
 $('asDecimal').setAttribute('aria-pressed',!isRadix);
 $('asRadix').setAttribute('aria-pressed',isRadix);
 $('asRadix').textContent=pattern?t('mixName'):t('radix')+short(base,6);
 el.inputMode=isRadix&&(pattern||base>10n)?'text':'numeric';
 $('range').textContent=!isRadix?tr('Wpisz nieujemną liczbę całkowitą.','Enter a nonnegative whole number.'):
 pattern?tr('Cyfry od najwyższej pozycji. Zapisz je w nawiasach, np. [1][0][1].','Enter digits from the highest place in brackets, e.g. [1][0][1].'):
 base<=36n?tr('Dozwolone cyfry od 0 do ','Use digits from 0 to ')+(base>10n?'9'+tr(' i litery od A do ',' and letters from A to '):'')+digitSymbol(base-1n)+'.':
 tr('Wpisz cyfry od 0 do ','Enter digits from 0 to ')+short(base-1n,16)+tr(' w nawiasach lub oddziel je spacjami, np. [1][15].',' in brackets or separated by spaces, e.g. [1][15].');
 formError('num','');el.focus();el.select();
}
function editNumber(asBase){
 dialog('editor');formatInput(asBase,true);
}
$('edit').onclick=()=>editNumber(false);
$('baseNumber').onclick=()=>editNumber(true);
$('asDecimal').onclick=()=>formatInput(false);
$('asRadix').onclick=()=>formatInput(true);
$('numberForm').onsubmit=e=>{
 e.preventDefault();
 const s=$('numInput').value;
 const n=editingRadix?decoded(s):natural(s);
 if(n===null){formError('num',editingRadix?tr('Sprawdź zapis. Każda cyfra musi być mniejsza od progu swojej rurki.','Check the notation. Each digit must be below its tube capacity.'):tr('Podaj liczbę całkowitą od zera wzwyż.','Enter a whole number of zero or more.'));return}
 $('editor').close();reset(n);reveal();
};
$('baseForm').onsubmit=e=>{
 e.preventDefault();const b=natural($('baseInput').value);
 if(b===null||b<2n){formError('base',tr('Podstawa musi być liczbą całkowitą od 2 wzwyż.','Enter a whole number of 2 or more.'));return}
 $('baseInput').blur();setBase(b);
};
$('baseInput').onfocus=e=>e.target.select();
$('baseInput').oninput=()=>formError('base','');
$('baseInput').onkeydown=e=>{if(e.key==='Escape'){$('baseInput').value=base;formError('base','');$('baseInput').blur()}};
$('numInput').oninput=()=>formError('num','');
$('formula').onclick=()=>{tablePage=Math.floor(offset/rowsPerPage);table();dialog('details')};
$('prev').onclick=()=>{tablePage--;table()};
$('nextPage').onclick=()=>{tablePage++;table()};
$('lower').onclick=()=>{offset-=pageSize-1;render()};
$('higher').onclick=()=>{offset+=pageSize-1;render()};
function message(){
 let msg='',ic='bulb';
 const b=short(base,10);
 
 if(run){
   const {kind,i}=run.plan[run.index],w=labelWeight(i,7),unit=labelWeight(i+1,7);
   
   const waiting=run.wait;
   if(run.intro>0)msg=tr('Zaczynamy od ','Start with ')+'<strong>'+short(value,18)+'</strong>. '+tr('Teraz dodamy jedną kulkę.','Now add one marble.');
   else if(kind==='lift'){
     msg=waiting?tr('Pierwsza kolumna jest pełna. Teraz górna kulka przejdzie w prawo.','The first column is full. The top marble will move to the right.'):
       (value%base?tr('Nowa kulka wsuwa się od dołu i podnosi stos.','A new marble enters from below and lifts the stack.'):tr('Nowa kulka wsuwa się od dołu do pierwszej kolumny.','A new marble enters the first column from below.'));
   }else if(kind==='move'){
     msg='<strong>'+short(threshold(i),10)+' × '+w+' = 1 × '+unit+'.</strong> '+(waiting?
        tr('Górna kulka zmieniła kolor. Te w bocznym kanale zaraz wypadną.','The top marble changed color. Those in the side chute will fall out.'):
        tr('Górna kulka przechodzi w prawo, a pozostałe trafiają do bocznego kanału.','The top marble moves right. The others enter the side chute.'));
   }else{
     msg=waiting?tr('Kolejna kolumna jest pełna. Powtarzamy przeniesienie.','The next column is full. Carry again.'):
       tr('Kulka o wartości '+unit+' opada do następnej kolumny. Pozostałe wypadają.','The marble worth '+unit+' drops into the next column. The others fall out.');
   }
   if(paused)msg='<strong>'+t('pause')+'. </strong>'+msg;
 }else if(lastResult){
   const {from,carries}=lastResult;
   ic='check';
   msg='<strong>'+short(from,13)+' + 1 = '+short(value,13)+'.</strong> ';
   if(carries===0)msg+=tr('W pierwszej kolumnie jest jeszcze miejsce.','There is still room in the first column.');
   else if(carries===1)msg+=tr('Zamiast '+b+' kulek o wartości 1 mamy jedną o wartości '+b+'.','One marble worth '+b+' replaces '+b+' marbles worth 1.');
   else msg+=tr('Po '+carries+' przeniesieniach jedna kulka trafiła do kolumny ×'+labelWeight(carries,8)+'.','After '+carries+' carries, one marble reached the ×'+labelWeight(carries,8)+' column.');
  }else if(value%base===base-1n){
  msg=tr('Dodaj kulkę. Cały stos zastąpi jedna kulka o wartości <strong>'+b+'</strong>.','Add a marble. The stack will be replaced by one marble worth <strong>'+b+'</strong>.');
 }else{
  msg=tr('Dodaj kulkę. Przy zapełnieniu kolumny jedna kulka przejdzie w prawo.','Add a marble. When a column fills up, one marble moves to the right.');
 }
 if(hiddenNumbers){
   msg=tr('Dodaj kulkę i obserwuj, jak zmienia się układ.','Add a marble and watch the layout change.');
   if(run){
     const phase=run.plan[run.index];
     if(phase.kind==='lift')msg=run.wait?tr('Rurka jest pełna. Obserwuj górną kulkę.','The tube is full. Watch the top marble.'):tr('Nowa kulka podnosi stos od dołu.','The incoming marble lifts the stack from below.');
     else if(phase.kind==='move')msg=tr('Górna kulka przechodzi w prawo. Pozostałe trafiają do bocznego kanału.','The top marble moves right. The rest enter the side chute.');
     else msg=run.wait?tr('Ta rurka też jest pełna.','This tube is full too.'):tr('Kulka opada do sąsiedniej rurki.','The marble falls into the next tube.');
   }else if(lastResult)msg=lastResult.carries?tr('Zobacz, które rurki są teraz puste.','See which tubes are empty now.'):tr('Kulka została w pierwszej rurce.','The marble stayed in the first tube.');
   else if(trial)msg=tr('Dobierz serię tak, by dopiero ostatnia kulka wywołała przeniesienie do trzeciej rurki.','Pick a batch whose last marble triggers the first carry into the third tube.');
 }
 if(batch){
   if(batch.left>0n)msg='<strong>'+tr('Seria ','Batch ')+short(batch.total-batch.left+(run?1n:0n),8)+' / '+short(batch.total,8)+'</strong> · '+msg;
   else msg=tr('Koniec serii. ','Batch complete. ')+(hiddenNumbers?tr('Obejrzyj układ lub odsłoń liczby.','Inspect the stacks or reveal the numbers.'):'<strong>'+short(restorePoint,15)+' + '+short(batch.total,15)+' = '+short(value,15)+'</strong>');
 }
 if($('message').innerHTML!==msg)$('message').innerHTML=msg;
 $('statusIcon').innerHTML=icon(ic);
}
function command(el,shape,label,tip=label){
 const data=shape+label;
 if(el.dataset.state!==data){el.innerHTML=icon(shape)+'<span>'+label+'</span>';el.dataset.state=data}
 title(el,tip);
}
function controls(){
 mixPanel();
 const more=!!run, active=playing&&!paused;
 command($('hide'),hiddenNumbers?'eye':'closed',t(hiddenNumbers?'show':'hide'));
 $('hide').setAttribute('aria-pressed',hiddenNumbers);
 document.documentElement.classList.toggle('covered',hiddenNumbers);
 $('cover').hidden=!hiddenNumbers;$('disclosed').hidden=hiddenNumbers;
 $('byValue').setAttribute('aria-pressed',!keepLayout);
 $('byLayout').setAttribute('aria-pressed',keepLayout);
 $('pour').disabled=!!run||playing;$('batchInput').disabled=!!run||playing;
 $('return').disabled=restorePoint===null;
 $('byLayout').disabled=!!run||playing;
 $('byValue').disabled=!!run||playing;
 all('[data-b],#baseInput,#useBase').forEach(e=>e.disabled=keepLayout&&(!!run||playing));
 $('step').disabled=!!batch&&batch.left>0n;
 
 const add=$('add'),play=$('play');
 command(add,more?'step':'plus',more?t('next'):t('add'));
 add.disabled=!!batch&&batch.left>0n||active||(more&&!run.wait&&!paused);
 command(play,active?'pause':'play',active?t('pause'):paused?t('resume'):t('auto'),active?t('pause'):paused?t('resume'):t('startAuto'));
 play.classList.toggle('running',active);
 play.disabled=false;
 $('undo').disabled=!more&&value===0n;title($('undo'),t(more?'cancel':'back'));
 $('step').setAttribute('aria-checked',steps);
 all('[data-b]').forEach(x=>x.setAttribute('aria-pressed',!pattern&&BigInt(x.dataset.b)===base));
 $('sound').setAttribute('aria-pressed',sound);
 $('sound').innerHTML=icon(sound?'sound':'silent');title($('sound'),t(sound?'mute':'unmute'));
 $('expand').setAttribute('aria-pressed',large);
 $('expand').innerHTML=icon(large?'shrink':'expand');title($('expand'),t(large?'shrink':'expand'));
 const exampleKey=(pattern?pattern.join('_'):base)+'-'+language+'-'+hiddenNumbers;
 if($('examples').dataset.cacheKey!==exampleKey){
   $('examples').dataset.cacheKey=exampleKey;
   $('examples').innerHTML=[1,2,3].map(i=>{
     const x=power(i)-1n, size=String(x).length;
     const caption=hiddenNumbers?tr(['Jedno','Dwa','Trzy'][i-1],['One','Two','Three'][i-1]):size<=6?x+' + 1':pattern?'(w'+(i+1)+' − 1) + 1':'(b'+high(i)+' − 1) + 1';
     return '<button type="button" class="example'+(size>=5?' lengthy':'')+'" data-n="'+x+'">'+caption+'</button>';
   }).join('');
 }
 all('[data-n]').forEach(e=>title(e,hiddenNumbers?e.textContent:tr('Pokaż ','Show ')+short(e.dataset.n,40)+' + 1'));
}
function render(){draw();readout();message();controls();tutor.updateProbe()}
function notes(i=0,mode='land'){
 if(!sound||!ctx)return;
 const time=ctx.currentTime;
 const freq=(mode==='lift'?355:mode==='move'?488:525)*2**((i%10)/6);
 for(let [f,amp,length] of [[freq,.075,.22],[freq*2.7,.018,.08]]){
   const osc=ctx.createOscillator(),gain=ctx.createGain();
   osc.frequency.value=f;gain.gain.setValueAtTime(.0001,time);
   gain.gain.exponentialRampToValueAtTime(amp,time+.008);
   gain.gain.exponentialRampToValueAtTime(.0001,time+length);
   osc.connect(gain);gain.connect(ctx.destination);
   osc.start(time);osc.stop(time+length+.02);
 }
}
function stopFrame(){if(raf)cancelAnimationFrame(raf);raf=0;lastTime=0}
function schedule(){
 if(!$('leave').open&&!$('profileBox').open&&!$('bankBox').open&&!raf&&!paused&&(!run?.wait)&&(run||playing)&&!$('info').open&&!$('editor').open&&!$('mixDialog').open&&!$('setup').open&&!$('details').open)raf=requestAnimationFrame(tick);
}
function reset(n){
 batch=null;restorePoint=null;trial=false;formError('batch','');
 stopFrame();playing=false;paused=false;run=null;countdown=0;lastResult=null;
 value=n<0n?0n:BigInt(n);offset=0;
 render();
}
function begin(intro=0){
 if(run)return;offset=0;
 if(batch&&batch.left===0n){batch=null;restorePoint=null}
 lastResult=null;
 run={plan:makePlan(value,base),index:0,p:0,ms:0,wait:false,intro};
 render();schedule();
}
function progress(){
 run.index++;const i=run.plan[run.index].i;if(i+1>=offset+pageSize)offset=Math.max(0,i-1);run.ms=0;run.p=0;run.wait=false;
 render();schedule();
}
function finish(){
 lastResult={from:value,carries:(run.plan.length-1)/2};
 value++;run=null;
 if(batch&&batch.left>0n){batch.left--;if(batch.left===0n){playing=false;paused=false}}
 offset=Math.min(offset,Math.max(0,digits(value).length-pageSize));
 countdown=550;
 render();
}
function tick(t0){
 raf=0;if(paused||run?.wait)return;
 const dt=lastTime?Math.min(360,Math.max(0,t0-lastTime))*speed*(tutor.exploring()?1.6:1):0;lastTime=t0;
 if(!run){
    if(playing){countdown-=dt;if(countdown<=0)begin()}
    schedule();return;
 }
 if(run.intro>0){
   run.intro-=dt;
   if(run.intro<=0)message();
   schedule();return;
 }
 const part=run.plan[run.index];
 run.ms+=dt;
 let old=run.p;
 run.p=clamp(run.ms/part.ms);
 if(run.p!==old){
   draw();
   if(old<.8&&run.p>=.8||old<.78&&run.p>=.78)readout();
   const beat=part.kind==='move'?.52:part.kind==='lift'?.78:.68;
   if(old<beat&&run.p>=beat)notes(part.i+(part.kind==='land'?1:0),part.kind);
 }
 if(run.ms>=part.ms+(part.kind==='move'?155:part.kind==='land'?210:130)){
   if(run.index===run.plan.length-1)finish();
   else if(steps&&!playing){
     run.wait=true;lastTime=0;render();
   }else progress();
 }
 if(!run&&!playing)lastTime=0;
 schedule();
}
function manual(){
 if($('add').disabled)return;
 playing=false;paused=false;countdown=0;
 if(run?.wait)progress();
 else if(run){controls();message();schedule()}
 else begin();
}
function auto(){
 if(batch?.left===0n){batch=null;restorePoint=null}
 if(playing&&!paused){
   paused=true;stopFrame();controls();message();return;
 }
 
 steps=false;playing=true;paused=false;
 if(run?.wait)progress();
 else if(!run&&countdown<=0)begin();
 controls();message();schedule();
}
function setMode(){
 steps=!steps;
 if(steps){playing=false;paused=false;countdown=0}
 if(!steps&&run?.wait)progress();
 controls();message();schedule();
}
function reveal(){
 const box=document.querySelector('.counter');
 if(box.getBoundingClientRect().top<0)box.scrollIntoView({block:'start',behavior:reduceMotion.matches?'instant':'smooth'});
}
function setBase(b){
 if(b<2n)return;
 $('baseInput').value=String(b);formError('base','');
 if(!pattern&&b===base)return;
 let n=current().n;
 if(keepLayout){
   const ds=digits(n);
   if(ds.some(d=>d>=b)){
     $('baseInput').value=String(base);
     formError('base',tr('Ten układ wymaga podstawy co najmniej ','These stacks need a base of at least ')+short(ds.reduce((a,x)=>x>a?x:a,0n)+1n,16)+tr('. Możesz też zachować liczbę.','. You can keep the value instead.'));return false;
   }
   n=asValue(ds,null,b);
 }
 pattern=null;base=b;instruction();reset(n);reveal();return true;
}
function fromStacks(ds,b=base){return asValue(ds,pattern,b)}
function parseStacks(text,b=base){
 const s=text.trim();
 if(!/^\d+(?:(?:\s*[,|·;]\s*|\s+)\d+)*$/.test(s))return null;
 const ds=s.match(/\d+/g).map(natural);
 if(ds.some((d,i)=>d===null||d>=threshold(i,pattern,b)))return null;
 return fromStacks(ds,b);
}
$('hide').onclick=()=>{hiddenNumbers=!hiddenNumbers;render()};
function lockLayout(lock){
 keepLayout=lock;formError('base','');$('baseInput').value=String(base);controls()
}
$('byLayout').onclick=()=>lockLayout(true);
$('byValue').onclick=()=>lockLayout(false);
$('arrange').onclick=()=>{
 dialog('setup');formError('stack','');
 $('stackHint').textContent=pattern?tr('Liczby kulek od lewej, oddzielone spacjami. Progi rurek wynoszą kolejno ','Marbles from the left, separated by spaces. The capacities are ')+pattern.join(', ')+'.':tr('Wpisz liczby kulek od lewej do prawej. Oddziel je spacjami. W każdej rurce może zostać od 0 do ','Enter the marble counts from left to right, separated by spaces. Each tube can hold from 0 to ')+short(base-1n,14)+tr(' kulek.',' marbles.');
 $('stackInput').value=digits(current().n).join(' ');
 $('stackInput').focus();$('stackInput').select();
};
$('stackInput').oninput=()=>formError('stack','');
$('setupForm').onsubmit=e=>{
 e.preventDefault();const n=parseStacks($('stackInput').value);
 if(n===null){formError('stack',tr('Każda liczba musi być całkowita, nieujemna i mniejsza od progu rurki.','Each count must be a nonnegative integer below the tube capacity.'));return}
 $('setup').close();reset(n);reveal()
};
function chooseTrial(){
 if($('setup').open)$('setup').close();
 pattern=null;base=5n;$('baseInput').value='5';formError('base','');hiddenNumbers=true;keepLayout=true;
 steps=false;$('batchInput').value='';instruction();reset(17n);trial=true;message();reveal()
}
all('[data-preset]').forEach(x=>x.onclick=chooseTrial);
$('batchInput').onfocus=e=>e.target.select();
$('batchInput').oninput=()=>formError('batch','');
function pour(k){
 if(run||playing||k===null||k<=0n)return;
 restorePoint=value;trial=false;batch={total:k,left:k};steps=false;playing=true;paused=false;
 countdown=0;begin();reveal()
}
$('seriesForm').onsubmit=e=>{
 e.preventDefault();
 const k=natural($('batchInput').value);
 if(k===null||k<=0n){formError('batch',tr('Podaj dodatnią całkowitą liczbę kulek.','Enter a positive whole number of marbles.'));return}
 formError('batch','');$('batchInput').blur();pour(k);
};
$('return').onclick=()=>{if(restorePoint!==null)reset(restorePoint)};

$('add').onclick=manual;
$('play').onclick=auto;
$('undo').onclick=()=>reset(run?value:value-1n);
$('reset').onclick=()=>reset(0);
$('speed').oninput=setSpeed;
$('step').onclick=setMode;
$('examples').onclick=e=>{
 const ex=e.target.closest('[data-n]');if(!ex)return;
 reset(BigInt(ex.dataset.n));reveal();begin(820);
};
all('[data-b]').forEach(e=>e.onclick=()=>setBase(BigInt(e.dataset.b)));
all('[data-language]').forEach(e=>e.onclick=()=>{language=e.dataset.language;
 if(/^https?:$/.test(location.protocol)){
  const url=new URL(location.href);
  url.searchParams.set('lang', language);
  history.replaceState(null,'',url.href);
 }
 translate();tutor.relabel()});
function zoom(){
 large=!large;
 document.documentElement.classList.toggle('focus',large);
 window.scrollTo(0,0);controls();
}
$('expand').onclick=zoom;
$('sound').onclick=()=>{
 try{
   if(!ctx)ctx=new (window.AudioContext||window.webkitAudioContext)();
   if(ctx.state==='suspended')ctx.resume();
   sound=!sound;notes();controls();
 }catch(e){$('sound').hidden=true}
};
function dialog(id){stopFrame();$(id).showModal()}
$('help').onclick=()=>{tutor.pauseIntro();dialog('info');$('info').scrollTop=0};
all('dialog').forEach(d=>{
 d.addEventListener('close',schedule);
 d.addEventListener('click',e=>{
   if(e.target.closest('[data-close]'))d.close();
   if(e.target===d){
     const r=d.getBoundingClientRect();
     if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();
   }
 });
});
document.addEventListener('keydown',e=>{
 if(tutor.active()||$('mixDialog').open||$('setup').open||$('details').open||$('editor').open||$('info').open||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='Escape'&&large){zoom();return}
 if(e.target.closest('input,a,button,summary'))return;
 if(e.code==='Space'){e.preventDefault();if(!e.repeat){if(playing&&!paused)auto();else manual()}}
});
if(location.protocol==='file:')$('download').hidden=true;

// Exercises use the original counter and its carry animation. Each test form
// stays independent of the counter until all answers have been submitted.
const tutor = (() => {
const L=tr, lesson=$('lesson'), exam=$('exam'), machine=document.querySelector('main');
const root=document.documentElement;
const forms={
 A:{b:5,read:'21',s:'134',d:'144',mix:[2,4,5]},
 B:{b:6,read:'23',s:'245',d:'255',mix:[3,4,5]},
 C:{b:7,read:'22',s:'356',d:'366',mix:[3,5,4]}
};
const safe=v=>String(v??'').replace(/[<>"'&]/g,c=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'})[c]);
const baseText=b=>L('Podstawa ','Base ')+b;
const sub=(t,b)=>`<span aria-hidden="true">${t}<sub>${b}</sub></span><span class="sr">${String(t).split('').join(' ')}${L(' w podstawie ',' in base ')}${b}</span>`;
const numList=a=>a.join(' · ');
const act=(id,txt,cls='textbtn',extra='')=>`<button type="button" class="${cls}" data-do="${id}" ${extra}>${txt}</button>`;
const primary=(id,label)=>act(id,label,'key primary');
const submit=t=>`<button type="submit" class="key primary">${t}</button>`;
const title2=t=>`<h2 tabindex="-1">${t}</h2>`;
const nextLabel=()=>L('Dalej','Continue');
const bar=(i,n,phase,detail)=>`<div><div class="legendrow"><span class="labelled">${phase} · ${i+1}/${n}</span><span class="mTitle">${detail}</span></div><div class="crumb" aria-hidden="true">${Array.from({length:Math.min(n,24)},(_,j)=>`<i class="${j<Math.floor(i*Math.min(n,24)/n)?'done':j===Math.floor(i*Math.min(n,24)/n)?'here':''}"></i>`).join('')}</div></div>`;
const field=(key,label,val='',max=5)=>`<label><span>${label}</span><input type="text" inputmode="numeric" name="${key}" value="${safe(val)}" maxlength="${max}" autocapitalize="off" autocomplete="off" spellcheck="false"></label>`;
const warn=()=>'<p role="alert" class="err"></p>';
const answer=(str)=>str===undefined||str===''?L('Nie wiem','Not sure'):safe(str);
const validate=f=>{
 const num=[...f.querySelectorAll('input[inputmode=numeric]')];
 for(const el of num){
   if(!/^[0-9]+$/.test(el.value.trim())){
     f.querySelector('.err').textContent=L('Wypełnij wszystkie pola. Użyj wyłącznie cyfr.','Enter a nonnegative whole number in each field.');
     el.focus();return false;
   }
 }
 return true
};
const matches=(x,y)=>/^[0-9]+$/.test(x||'')&&Number(x)===Number(y);
let view='free', free=null, session=null, stage='intro', pending=null, practice=null, exitTo=null, memo={};
const randomCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join('');
const navTitles=()=>[L('Od kulek do liczby','From marbles'),L('Licznik','Counter'),L('Ćwiczenia','Practice'),L('Quiz przed i po','Before & after'),L('Grupowanie','Grouping')];
function headings(){
 $('paths').setAttribute('aria-label',L('Tryby pracy','Modes'));
 all('[data-view]').forEach((el,i)=>{
  el.querySelector('span').textContent=navTitles()[i];
  el.setAttribute('aria-pressed',el.dataset.view===(view==='guided'?'test':view));
 });
}
function display(){
 lessonPlaces=3;
 root.classList.toggle('studying',view==='practice'||view==='guided');
 root.classList.toggle('testing',view==='test');
 machine.hidden=view==='test'||view==='advanced'||view==='intro';
 $('fromMarbles').hidden=view!=='intro';
 root.classList.toggle('groupMode',view==='advanced');
 groupPanel.hidden=view!=='advanced';
 $('trialTools').hidden=true;root.classList.remove('probing');
 lesson.hidden=!root.classList.contains('studying');
 exam.hidden=view!=='test';
 $('sceneLabel').hidden=lesson.hidden;
 headings();
}
function toTop(focusAt){
 const h=focusAt?.querySelector('h2');
 if(h)h.focus({preventScroll:true});
 window.scrollTo({top:0,behavior:'instant'});
}
function snapshot(){
 if(free)return;
 stopFrame();
 free={value,base,pattern,hiddenNumbers,keepLayout,steps,offset,batch,restorePoint,trial,lastResult,run,paused,playing,countdown,
   baseInput:$('baseInput').value,batchInput:$('batchInput').value};
 playing=false;paused=false;run=null;batch=null;restorePoint=null;trial=false;steps=false;offset=0;
}
function restore(){
 stopFrame();
 if(!free)return;
 ({value,base,pattern,hiddenNumbers,keepLayout,steps,offset,batch,restorePoint,trial,lastResult,run,paused,playing,countdown}=free);
 $('baseInput').value=free.baseInput;$('batchInput').value=free.batchInput;free=null;
 if(playing||run&&!run.wait)paused=true;
 sceneKey='';instruction();render();
}
function navigate(dest,force=false){
 
 if(!force&&(view===dest||view==='guided'&&dest==='test'))return;
 if(!force&&(view==='guided'||view==='test'&&stage==='ask')){
   exitTo=dest;
   $('exitTitle').textContent=L('Przerwać quiz?','Leave this quiz?');
   $('exitText').textContent=L('Odpowiedzi z tej próby zostaną usunięte.','This attempt and its answers will be discarded.');
   $('continueQuiz').textContent=L('Zostań','Stay');
   $('leaveQuiz').textContent=L('Przerwij','Leave');
   stopFrame();$('leave').showModal();return;
 }
 stopFrame();
 if(stage==='ask'||view==='guided'){stage='intro';session=null;memo={};exam.innerHTML=''}
 if(dest==='practice')bank=joinSets(defaultSet,custom);
 if(view==='intro')firstLesson.leave();
 endGroupFilm();view=dest;practice=null;display();
 try{
   const url=new URL(location.href);
   if(dest==='intro'&&!url.hash)url.searchParams.delete('mode');else if(dest==='free')url.searchParams.set('mode','free');else url.searchParams.set('mode',dest==='test'?'quiz':dest);
   if(url.href!==location.href)history.replaceState(null,'',url.href)
 }catch{}
 if(dest==='free'){restore();toTop(null);return}
 snapshot();run=null;lastResult=null;
 if(dest==='intro'){firstLesson.open();toTop(null);return}
 if(dest==='advanced'){paintGroups();toTop(groupPanel);return}
 if(dest==='test'){paintExam();toTop(exam)}
 else {startRoute()}
}
$('continueQuiz').onclick=()=>$('leave').close();
$('leaveQuiz').onclick=()=>{$('leave').close();navigate(exitTo,true)};
all('[data-view]').forEach(btn=>btn.onclick=()=>navigate(btn.dataset.view));
function stacks(n,caps,len=3){
 const a=[];do{let b=caps[Math.min(a.length,caps.length-1)];a.push(n%b);n=Math.floor(n/b)}while(a.length<len||n);
 return a
}
// The tray counts original units; each tube stores counters of its own place value.
const firstLesson=(()=>{
 const box=$('fromMarbles'), numbers=[5,8,11,14,23,27], fixed=[2,3,4,5,10];
 const mixes=[[2,3,4],[3,2,5],[60,60,24]];
 const st={n:11,b:3,mixed:false,radices:[2,3,4],used:0,piles:[],auto:false,rate:1,seen:false,attempt:'',feedback:'',answerOK:false,prior:null};
 let frame=0, motion=null, frozen=false, mark=0, idle=0, layout=null;
 const def=definitions.replaceAll('id="','id="fm-').replaceAll('url(#','url(#fm-');
 const caps=()=>st.mixed?st.radices:[st.b];
 const cap=i=>caps()[Math.min(i,caps().length-1)];
 const weight=i=>i?cap(i-1)*weight(i-1):1;
 const full=()=>st.piles.findIndex((v,i)=>v===cap(i));
 const finished=()=>st.used===st.n&&full()<0&&!motion;
 const clean=a=>{let b=a.slice().reverse();while(b.length>1&&b[0]===0)b.shift();return b};
 const ink=i=>colors[i%colors.length][0];
 const times=(v,w)=>v+' × '+w;
 const badge=i=>'<span class="fmOrb" style="--fm-ink:'+ink(i)+';--fm-light:'+colors[i%8][1]+'"></span>';
 const pic=(i,x,y,r,o=1)=>'<use href="#fm-orb'+(i%8)+'" transform="translate('+x+' '+y+') scale('+(r/50)+')" opacity="'+o+'"/>';
 const txt=(x,y,s,size=21,fill='#254c43',bold=640)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+fill+'" font-weight="'+bold+'" text-anchor="middle">'+s+'</text>';
 const unitTag=()=>st.mixed?L('Progi ','Capacities ')+st.radices.join(' · '):baseText(st.b);
 const notation=(d,mode=st.mixed,b=st.b)=>mode?d.map(v=>'['+v+']').join(''):d.join('')+'<sub>'+b+'</sub>';
 function readAnswer(text,ds,mixed){
  const s=text.trim(),digits=clean(ds);
  if(!s)return 'empty';
  let values;
  if(/^\s*(\[\d+\]\s*)+$/.test(s))values=s.match(/\d+/g).map(Number);
  else if(/^\d+(?:[ ,·]+\d+)+$/.test(s))values=s.split(/[ ,·]+/).map(Number);
  else if(/^\d+$/.test(s))values=mixed&&digits.length===1?[Number(s)]:Array.from(s,Number);
  else return 'format';
  while(values.length>1&&!values[0])values.shift();
  if(String(values)===String(digits))return 'ok';
  if(String(values)===String(digits.slice().reverse()))return 'reverse';
  if(String(values)===String(digits.filter(x=>x)))return 'zero';
  return 'retry'
 }
 function initPiles(){
  st.piles=stacks(st.n,caps(),Math.max(3,st.mixed?st.radices.length:3)).map(()=>0);
 }
 function countLine(){
  const p=st.piles;
  return p.map((v,i)=>times(v,weight(i))).join(', ');
 }
 function stageGeometry(){
  const k=st.piles.length, pitch=468/k;
  const max=Math.min(10,Math.max(...st.piles.map((_,i)=>cap(i))));
  const d=Math.min(54,pitch*.68,209/max);
  const tubes=st.piles.map((v,i)=>{
   const x=246+pitch*(i+.5),n=cap(i),cols=n>10?Math.ceil(n/10):1;
   const cell=cols===1?d:Math.min(20.8,(pitch-19)/cols);
   const rows=Math.ceil(n/cols),w=Math.max(42,Math.min(pitch-20,cell*cols+17));
   const y=281-rows*cell-7;
   const site=j=>[x+(j%cols-(Math.min(n-j+j%cols,cols)-1)*.5)*cell,278-(Math.floor(j/cols)+.5)*cell];
   return {x,y,n,w,site,r:cell*.456}
  });
  const units=st.n<=12?4:st.n<=20?5:st.n<=30?6:st.n<=56?8:10,sz=Math.min(43,172/units,198/Math.ceil(st.n/units));
  const tray=j=>{
   const row=Math.floor(j/units), size=Math.min(units,st.n-row*units);
   return [121+(j%units-(size-1)/2)*sz,273-(row+.5)*sz]
  };
  return {tubes,tray,r:sz*.456};
 }
 function glass(x,y,w,bottom,rad=16){
  const l=x-w/2,h=bottom-y;
  return '<ellipse cx="'+x+'" cy="'+(bottom+6)+'" rx="'+(w*.78)+'" ry="10" fill="url(#fm-floor)"/>'+
   '<rect x="'+l+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rad+'" fill="url(#fm-glass)" stroke="#92adc0" stroke-width="1.7"/>'+
   '<rect x="'+(l+4)+'" y="'+(y-2)+'" width="'+(w-8)+'" height="'+(h-4)+'" rx="'+(rad-2)+'" fill="white" opacity=".34"/>'+
   '<rect x="'+(l-3)+'" y="'+(y-4)+'" width="'+(w+6)+'" height="10" rx="5" fill="url(#fm-metal)" stroke="#8ba7bc" stroke-width="1.3"/>'+
   '<rect x="'+(l+4)+'" y="'+(y-1)+'" width="'+(w-8)+'" height="4" rx="2" fill="#6d8fa8" opacity=".42"/>'
 }
 function arc(from,to,y){
  const m=(from+to)/2;
  return '<path d="M'+from+' '+y+' Q'+m+' '+(y-32)+' '+to+' '+y+'" stroke="#8aa89b" stroke-width="2.2" stroke-dasharray="4 5" stroke-linecap="round" fill="none"/>'+
   '<path d="M'+(to-10)+' '+(y+1)+' L'+(to+2)+' '+(y+3)+' L'+(to-1)+' '+(y-9)+'" fill="#719889"/>';
 }
 function sculpture(){
  layout=stageGeometry();
  const {tubes}=layout;
  let frames=def+glass(121,69,195,286,23);
  frames+=txt(121,42,L('Pojemnik','Marble tray'),22);
  frames+='<path d="M235 74V285" stroke="#cfdedb" stroke-width="1.7" stroke-dasharray="4 6"/>';
  tubes.forEach((g,i)=>{
   const {x,y,w,site,r,n}=g;
   frames+=glass(x,y,w,286,Math.min(16,w*.29));
   for(let j=0;j<n;j++){
    const [a,b]=site(j);
    frames+='<circle cx="'+a+'" cy="'+b+'" r="'+(r*.88)+'" fill="#e1eaf2" fill-opacity=".72" stroke="#b6c8d5" stroke-dasharray="3 4" stroke-width="1.2"/>';
   }
   frames+=txt(x,y-16,String(n)+(st.mixed&&i>=st.radices.length?'*':''),tubes.length>=6?19:22,ink(i),720);
   if(i){
    const prev=tubes[i-1];
    frames+=arc(prev.x+17,x-17,40);
   }
  });
  $('fmPicture').innerHTML=frames+'<g id="fmIdle"></g><g id="fmFlight"></g>';
 }
 function still(){
  const {tubes,tray,r}=layout,move=motion,rem=st.n-st.used;
  let h='';
  for(let j=0;j<rem-Number(move?.i===-1);j++)h+=pic(0,...tray(j),r);
  if(rem&&!move&&full()<0){
   const [x,y]=tray(rem-1);
   h+='<circle cx="'+x+'" cy="'+y+'" r="'+(r+2)+'" fill="none" stroke="#1255b7" stroke-width="1.8" stroke-dasharray="4 4"/>';
  }
  h+=txt(121,332,L('Zostało ','Left ')+(rem-Number(move?.i===-1)),25,'#173d36');
  tubes.forEach(({x,site,r,w,y},i)=>{
   const a=st.piles[i];
   if(i!==move?.i){
    if(a===cap(i))h+='<rect x="'+(x-w/2-5)+'" width="'+(w+10)+'" y="'+(y-7)+'" height="'+(299-y)+'" rx="15" fill="#f3b93f" fill-opacity=".15" stroke="#c27c22" stroke-width="3"/>';
    for(let j=0;j<a;j++)h+=pic(i,...site(j),r);
   }
   const label=times(a,weight(i));
   h+=txt(x,332,label,Math.min(25,(468/tubes.length-6)/(.55*label.length)),ink(i),720);
  });
  $('fmIdle').innerHTML=h;
  $('fmFlight').innerHTML='';
  $('fmPicture').setAttribute('aria-label',L('W pojemniku ','In the tray ')+rem+L('. Rurki od lewej. ','. Tubes from the left. ')+countLine());
 }
 function flight(t){
  const {i}=motion, {tubes,tray,r}=layout, g=tubes[i+1],target=g.site(st.piles[i+1]),src=tubes[i];
  const a=i===-1?tray(st.n-st.used-1):[src.x,src.y-13], c=i<0?0:.32;
  let h='';
  if(t<c){
   const f=ease(t/c);
   for(let j=0;j<cap(i);j++){
    const q=src.site(j);
    h+=pic(i, mix(q[0],a[0],f),mix(q[1],a[1],f),mix(src.r,g.r,f),1-.76*f);
   }
   h+=pic(i+1,...a,g.r,f);
  }else{
   const u=(t-c)/(1-c),r0=i<0?r:g.r,top=Math.max(24,Math.min(i===-1?50:a[1]-30,g.y-g.r-20));
   const u1=clamp(u/.32),u2=clamp((u-.32)/.34),u3=clamp((u-.66)/.34);
   const x=mix(a[0],g.x,ease(u2))+(target[0]-g.x)*ease(u3);
   const y=mix(a[1],top,1-(1-u1)**2)-Math.sin(u2*Math.PI)*Math.min(17,top-23)+(target[1]-top)*u3**2;
   h=pic(i+1,x,y,mix(r0,g.r,u1));
  }
  $('fmFlight').innerHTML=h
 }
 function report(){
  const i=full(),n=st.n;
  if(finished())return L('Pojemnik jest pusty. Zacznij od ostatniej zajętej rurki i czytaj w lewo. Pusta rurka oznacza zero.','The tray is empty. Read from the rightmost occupied tube. An empty place between digits gives a zero.');
  if(motion?.i>=0||i>=0){
   const j=motion?motion.i:i;
   return L('Pełna rurka! ','Full tube! ')+times(cap(j),weight(j))+' = '+weight(j+1)+'. '+L('Całą grupę zastępuje jedna kulka w następnej rurce.','One marble in the next tube replaces the entire group.');
  }
  if(!st.used&&!motion)return cap(0)<=n?L('Wpuść kulki po kolei do pierwszej rurki. Co się stanie, gdy wpadnie kulka nr ','Feed the first tube one marble at a time. What will happen when marble number ')+cap(0)+L('?',' arrives?'):L('Wpuść wszystkie kulki. Czy wystarczy ich do zapełnienia pierwszej rurki?','Add all the marbles. Are there enough to fill the first tube?');
  if(st.used&&st.piles[0]===0&&!motion)return L('Po wymianie zmienił się układ. Wartość w rurkach nadal wynosi ','The arrangement changed. The tubes still represent ')+st.used+'.';
  return L('W pierwszej rurce jest teraz ','The first tube now holds ')+st.piles[0]+L(' z ',' of ')+cap(0)+L(' kulek. Każda jest warta 1.',' marbles. Each is worth 1.');
 }
 function meter(){
  const from=st.n-st.used, inside=st.piles.reduce((a,v,i)=>a+weight(i)*v,0);
  $('fmStore').textContent=motion?.i===-1?L('do wpuszczenia','to add'):L('w pojemniku','in the tray');
  $('fmLeft').textContent=from;
  $('fmInside').textContent=inside;
  $('fmCount').textContent=L('Wpuszczono ','Added ')+st.used+' / '+st.n;
  $('fmTrack').style.width=100*st.used/st.n+'%';
  const reportText=report();if($('fmMsg').textContent!==reportText)$('fmMsg').textContent=reportText;
  const i=full();
  const action=i<0?L('Wpuść kulkę','Add one'):L('Wymień ','Trade ')+cap(i)+L(' na 1',' for 1');
  const field=$('fmOne');
  field.innerHTML=icon(i<0?'plus':'step')+action;
  field.disabled=!!motion||st.auto;
  $('fmAll').innerHTML=icon(st.auto?'pause':'play')+(st.auto?L('Pauza','Pause'):frozen?L('Wznów','Resume'):L('Wsyp wszystkie','Add all'));
  $('fmGo').hidden=finished();
  $('fmEnd').hidden=!finished();
  $('fmPicture').style.cursor=motion||st.auto||finished()?'default':'pointer';
 }
 function record(){
  return {n:st.n,cfg:caps().join(','),mixed:st.mixed,b:st.b,d:clean(st.piles),label:st.radices.slice()}
 }
 function result(){
  if(!finished())return;
  const d=clean(st.piles),digits=notation(d);
  if(st.seen)st.last=record();
  const math=st.piles.slice(0,d.length).map((v,i)=>'<span style="color:'+ink(i)+'">'+times(v,weight(i))+'</span>').reverse().join(' + ');
  const p=st.prior;
  const compare=p&&p.n===st.n&&p.cfg!==caps().join(',')?
   '<p class="fmPrior">'+L('Wcześniej','Earlier')+' · '+(p.mixed?L('progi ','capacities ')+p.label.join(' · '):baseText(p.b))+' → <b>'+notation(p.d,p.mixed,p.b)+'</b>. '+L('Liczba jednostek się nie zmieniła.','The number of units is unchanged.')+'</p>':'';
  $('fmEnd').innerHTML=st.seen?
   '<div class="fmResult"><b>'+ (st.answerOK?L('Brawo! ','Correct! '):'')+st.n+'<sub>10</sub> = '+digits+'</b>'+(st.mixed?'<small>'+unitTag()+'</small>':'')+'<div>'+math+' = '+st.n+'</div>'+compare+'</div>'+
   '<div class="fmBtns"><button type="button" class="key primary" id="fmNext">'+L('Następna liczba','Next number')+icon('right')+'</button><button type="button" class="key" id="fmAgain">'+L('Porównaj z podstawą ','Compare with base ')+(st.mixed?st.b:st.b===3?4:3)+'</button><button type="button" class="key" id="fmRepeat">'+icon('reset')+L('Powtórz','Replay')+'</button></div>':
   '<form id="fmQuiz"><label for="fmAns">'+(st.mixed?L('Podaj cyfry od najwyższej pozycji. Oddziel je spacjami.','Enter the digits from the highest place, separated by spaces.'):L('Jak zapiszesz ','How do you write ')+st.n+L(' w podstawie ',' in base ')+st.b+'?')+'</label>'+
   '<div class="fmBtns"><input id="fmAns" maxlength="40" type="text" '+(st.mixed?'':'inputmode="numeric"')+' autocomplete="off" value="'+safe(st.attempt)+'"><button class="key primary">'+L('Sprawdź','Check')+'</button><button type="button" class="fmLink" id="fmSkip">'+L('Pokaż zapis','Show answer')+'</button></div><div class="fmWarn" role="alert" id="fmWarn"></div></form>';
  if(st.seen){
   $('fmNext').onclick=()=>pick(numbers[(numbers.indexOf(st.n)+1)%numbers.length]);
   $('fmAgain').onclick=()=>{if(st.mixed){st.mixed=false}else st.b=st.b===3?4:3;resetLesson()};
   $('fmRepeat').onclick=()=>resetLesson();
   $('fmNext').focus({preventScroll:true});
  }else{
   $('fmAns').oninput=e=>{st.attempt=e.target.value;st.feedback='';$('fmWarn').textContent=''};
   $('fmQuiz').onsubmit=e=>{
    e.preventDefault();st.attempt=$('fmAns').value;st.feedback=readAnswer(st.attempt,st.piles,st.mixed);
    if(st.feedback==='ok'){st.answerOK=st.seen=true;result()}
    else {feedback();$('fmAns').focus();$('fmAns').select()}
   };
   $('fmSkip').onclick=()=>{st.seen=true;result()};
   feedback();
  }
 }
 function feedback(){
  $('fmWarn').textContent=({reverse:L('Zacznij z drugiej strony. Jedności wpisujemy na końcu.','Start at the other end. Write the units last.'),zero:L('Zostaw zero na miejscu pustej rurki między cyframi.','Keep the zero for the empty tube between digits.'),empty:L('Wpisz swój wynik lub wybierz „Pokaż zapis”.','Try an answer or choose “Show answer”.'),format:L('Podaj cyfry bez symbolu podstawy.','Enter digits without the base.'),retry:L('Policz kulki w każdej rurce. Wpisz ich liczby od prawej, zaczynając od najwyższej zajętej pozycji.','Count the marbles in each tube. Start on the right at the highest occupied place.')})[st.feedback]||''
 }
 function settings(){
  const chip=(type,v,name,on)=>'<button type="button" data-fm="'+type+'" data-choice="'+v+'" aria-pressed="'+on+'">'+name+'</button>';
  $('fmSettings').innerHTML=
  '<div class="fmSet"><div class="fmLabel"><h3>'+L('Liczba kulek','Number of marbles')+'</h3><button class="fmLink" type="button" data-fm="ownN">'+L('Własna liczba','Custom number')+'</button></div>'+
  '<div class="fmChips" role="group" aria-label="'+L('Liczba kulek','Number of marbles')+'">'+numbers.map(n=>chip('pick',n,n,n===st.n)).join('')+'</div><div id="fmN"></div></div>'+
  '<div class="fmSet"><h3>'+L('Podstawa systemu','Number base')+'</h3><div class="fmTypes">'+chip('fixed',0,L('Stała','Fixed'),!st.mixed)+chip('mixed',1,L('Różne progi','Mixed'),st.mixed)+'</div>'+
  '<div class="fmChips" role="group" aria-label="'+L('Progi rurek','Tube capacities')+'">'+(st.mixed?mixes.map((m,i)=>chip('mix',i,m.join(' · '),String(m)===String(st.radices))).join(''):fixed.map(i=>chip('base',i,i,i===st.b)).join(''))+'</div>'+
  '<div id="fmB"><button type="button" data-fm="ownB" class="fmLink">'+(st.mixed?L('Wpisz własne progi','Custom capacities'):L('Inna podstawa','Other base'))+'</button></div></div>'+
  '<div class="fmSet"><h3>'+L('Ile jest warta jedna kulka?','What is one marble worth?')+'</h3><div class="fmRule">'+st.piles.map((v,i)=>'<div>'+badge(i)+'<b>'+weight(i)+'</b></div>').join('<span>→</span>')+'</div>'+
  '<p>'+(st.mixed?L('Czytaj progi od lewej. Każdy próg mówi, ile kulek zamieniamy na jedną w kolejnej rurce.','Read the capacities from the left. Each tells you how many marbles make one in the next tube.')+(st.radices.length<st.piles.length?L(' * Dodatkowa rurka powtarza ostatni próg.',' * An extra tube repeats the last capacity.'):''):L('Próg każdej rurki wynosi ','Each tube holds ')+st.b+L('. Pełna rurka daje jedną kulkę w następnej. Jedności są po lewej.',' marbles. A full tube makes one marble in the next tube. Units are on the left.'))+'</p></div>';
  $('fmSettings').insertAdjacentHTML('beforeend','<div class="fmSet"><h3>'+L('Ile jednostek mamy w sumie?','How many units in total?')+'</h3><div class="fmSum"><div><b id="fmLeft"></b><span id="fmStore"></span></div><strong>+</strong><div><b id="fmInside"></b>'+L('w rurkach','in the tubes')+'</div><strong>=</strong><div><b>'+st.n+'</b>'+L('razem','total')+'</div></div></div>');
  if(!numbers.includes(st.n))edit('n');
  if(st.mixed?!mixes.some(m=>String(m)===String(st.radices)):!fixed.includes(st.b))edit('b');
 }
 function edit(type,focus=false){
  const n=type==='n',m=!n&&st.mixed,id=n?'fmN':'fmB';
  const label=n?L('Własna liczba (1–100)','Custom number (1–100)'):m?L('Od 2 do 5 progów (2–60), ze spacjami','2 to 5 capacities (2–60), separated by spaces'):L('Podstawa od 2 do 10','Base from 2 to 10');
  $(id).innerHTML='<form class="fmEdit"><label for="'+id+'In">'+label+'</label><div><input id="'+id+'In" '+(m?'':'inputmode="numeric"')+' maxlength="30" value="'+(n?st.n:m?st.radices.join(' '):st.b)+'"><button class="action">'+L('Ustaw','Set')+'</button></div><p class="fmWarn" role="alert"></p></form>';
  const input=$(id+'In');
  if(focus){input.focus();input.select()}
  input.form.onsubmit=e=>{
   e.preventDefault();
   const s=input.value.trim(),a=s.split(/[ ,;·]+/).map(Number);
   if(!/^\d+([ ,;·]+\d+)*$/.test(s)||a.length<(m?2:1)||a.length>(m?5:1)||a.some(v=>v<(n?1:2)||v>(n?100:m?60:10))){
    input.form.querySelector('p').textContent=label;return
   }
   if(n)pick(a[0]);
   else{if(m)st.radices=a;else st.b=a[0];resetLesson()}
  };
 }
 function pick(n){st.n=n;st.prior=null;resetLesson()}
 function panel(){
  box.setAttribute('aria-label',L('Od kulek do liczby','From marbles to numbers'));
  box.innerHTML='<section class="card fmStage"><div class="fmTop"><h2 tabindex="-1">'+L('Od kulek do liczby','From marbles to numbers')+'</h2><span id="fmCount"></span></div>'+
    '<div class="fmMeter"><div id="fmTrack"></div></div>'+
    '<div class="fmPlace"><span id="fmConfig">'+unitTag()+'</span><svg id="fmPicture" viewBox="0 0 740 356" role="img"></svg></div>'+
    '<div class="fmExplain">'+icon('bulb')+'<span id="fmMsg" aria-live="polite"></span></div>'+
    '<div id="fmGo"><div class="fmBtns"><button type="button" class="key primary" id="fmOne"></button><button type="button" class="key" id="fmAll"></button>'+
    '<button type="button" class="key" id="fmRestart">'+icon('reset')+L('Od początku','Restart')+'</button></div>'+
    '<div class="fmSpeed"><span>'+L('Tempo','Speed')+'</span>'+[.5,1,2,4].map(v=>'<button type="button" data-rate="'+v+'" aria-pressed="'+(v===st.rate)+'">'+(pl()?String(v).replace('.',','):v)+'×</button>').join('')+'</div></div>'+
    '<div id="fmEnd" hidden></div></section><aside class="card" id="fmSettings"></aside>';
  $('fmSettings').onclick=e=>{
   const el=e.target.closest('button[data-fm]');if(!el)return;
   const a=el.dataset.fm,n=+el.dataset.choice;
   if(a==='ownN'||a==='ownB'){edit(a==='ownN'?'n':'b',true);return}
   if(el.getAttribute('aria-pressed')==='true')return;
   if(a==='pick'){pick(n);return}
   if(a==='base')st.b=n;
   if(a==='mix')st.radices=mixes[n].slice();
   st.mixed=a==='mixed'||a==='mix';
   resetLesson();
  };
  $('fmRestart').onclick=()=>resetLesson();
  $('fmOne').onclick=once;
  $('fmAll').onclick=toggle;
  $('fmPicture').onclick=()=>{if(!st.auto&&!motion&&!finished())once()};
  box.querySelector('.fmSpeed').onclick=e=>{
   const el=e.target.closest('[data-rate]');if(!el)return;
   st.rate=Number(el.dataset.rate);
   box.querySelectorAll('[data-rate]').forEach(x=>x.setAttribute('aria-pressed',el===x));
  };
  settings();sculpture();still();
  if(motion)flight(reduceMotion.matches?0:motion.t/motion.ms);
  meter();result()
 }
 function commit(i){
  if(i<0)st.used++;
  else st.piles[i]=0;
  st.piles[i+1]++;
 }
 function queue(){if(!frame&&!frozen&&(motion||st.auto))frame=requestAnimationFrame(animate)}
 function halt(){if(frame)cancelAnimationFrame(frame);frame=0;mark=0}
 function pause(){
  halt();frozen=st.auto||!!motion||frozen;st.auto=false;idle=0;
  if($('fmAll'))meter()
 }
 function take(){
  if(motion||finished())return;
  const i=full();
  motion={i,t:0,ms:reduceMotion.matches?120:i<0?640:960};
  still();meter();flight(0);queue()
 }
 function once(){if(!st.auto&&!motion&&!finished()){frozen=false;take()}}
 function toggle(){
  if(st.auto){pause();return}
  st.auto=true;frozen=false;
  if(!motion)take();
  meter();queue()
 }
 function animate(now){
  frame=0;if(frozen||view!=='intro')return;
  const dt=mark?Math.min(100,now-mark)*st.rate:0;
  mark=now;
  if(!motion){
   idle-=dt;
   if(st.auto&&idle<=0)take();
  }else{
   motion.t+=dt;
   if(motion.t>=motion.ms){
    commit(motion.i);motion=null;
    if(finished()){st.auto=false;st.seen=false;st.attempt='';st.feedback=''}
    still();meter();
    if(finished())result();
    idle=full()>=0?720:145;
    if(!st.auto)mark=0
   }else if(!reduceMotion.matches)flight(motion.t/motion.ms)
  }
  queue();
 }
 function resetLesson(){
  if(st.seen&&st.piles.length){
   // The old answer has been saved on the completed exercise.
   if(st.last?.n===st.n)st.prior=st.last
  }
  halt();motion=null;frozen=false;idle=0;
  Object.assign(st,{used:0,seen:false,attempt:'',feedback:'',answerOK:false,auto:false});
  initPiles();panel()
 }
 function open(){
  if(!st.piles.length)initPiles();
  panel();
 }
 function leave(){pause()}
 document.addEventListener('keydown',e=>{
  if(view!=='intro'||e.defaultPrevented||e.metaKey||e.altKey||e.ctrlKey||e.target.closest('input,button,summary,a,select,dialog')||document.querySelector('dialog[open]'))return;
  if(e.code==='Space'&&!finished()){e.preventDefault();if(!e.repeat){if(st.auto||frozen)toggle();else once()}}
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&view==='intro'&&st.auto)pause()});
 return {open,leave}
})();

function item(index,again){
 // All guided examples use base four before transfer. A repeat can use a new base.
 const b=again?3:4, x=again?2:1, read=2*b+x, r=again?[3,2,4]:[2,3,5], m=r[0]*r[1], top=m*r[2];
 const vals=[read,b*(b-1)-1,b*b-1,1+r[0]+m,top-1,1+r[0]+m*(r[2]-1)];
 const caps=index<3?[b]:r, n=vals[index], before=stacks(n,caps);
 const op=['read','add','add','weight','add'][index];
 const switched=[r[1],r[0],r[2]];
 const after=op==='change'?n-r[0]+r[1]:op==='add'?n+1:n;
 const expected=op==='weight'?[m,n]:op==='add'?stacks(after,caps):[after];
 return {n,b,caps,before,after,op,expected,switched}
}
function startPractice(i,guided,again=false,auto=false,demo=-1,used=false){
 stopFrame();view=guided?'guided':'practice';display();
 practice={i,again,q:guided?item(i,false):practiceItem(bank[i]),draft:[],seen:false,help:false,correct:false,
   demo,auto,used,repeat:!guided&&done(bank[i])};
 if(!guided)rememberStage();
 if(demo>=0)playSample();else setScene(false);
 paintLesson();toTop(lesson);
}
function setScene(reveal){
 const q=practice.q, arr=reveal&&['change','convert'].includes(q.op)?q.switched:q.caps;
 lessonPlaces=q.op==='convert'&&reveal?q.expected.length:q.before.length;
 base=BigInt(arr[0]);pattern=arr.length>1?arr.map(BigInt):null;
 hiddenNumbers=!reveal;keepLayout=false;steps=false;sceneKey='';
 reset(BigInt(reveal&&q.op!=='add'?q.after:q.op==='encode'?0:q.n));
 if(reveal&&q.op==='add')begin();
}
function caption(){
 if(!practice)return;
 if(exploring()){updateProbe();return}
 if(practice.demo>=0){
    const t=sample(practice.q,practice.demo);
    $('sceneLabel').textContent=L('Pokaz ','Demo ')+(practice.demo+1)+'/2 · '+(pattern?numList(pattern):baseText(base));
    if(t.static)$('message').textContent=L('Wagi od lewej ','Weights from the left ')+numList([1,t.caps[0],t.caps[0]*(t.caps[1]??t.caps[0])])+'.';
    return
 }
 const {q,seen}=practice;
 $('sceneLabel').textContent=pattern?L('Progi  ','Capacities  ')+numList(pattern):baseText(base);
 if(run||lastResult)return;
 $('statusIcon').innerHTML=icon(seen?'check':'bulb');
 $('message').textContent=seen?
 (q.op==='batch'?q.n+' + '+(q.after-q.n)+' = '+q.after+'.':q.op==='change'?L('Liczba kulek w każdej rurce pozostała taka sama. Zmieniła się wartość drugiej pozycji.','The stacks stayed the same. The second place changed its value.'):
  L('Liczby pod rurkami pokazują wartość jednej kulki.','The numbers below the tubes show the value of one marble.')):
 q.op==='encode'?L('Jedności są po lewej. Jeśli zabraknie rurek, pojawią się kolejne.','Units are on the left. More tubes appear as needed.'): 
 L('Liczby kulek od lewej','Marble counts from the left')+'   '+numList(q.before)+'. '+(q.op==='add'?L('Dodamy jedną do pierwszej rurki.','We will add one to the first tube.'):L('Jednostki są po lewej.','Units are on the left.'));
}
function instructionFor(i){
 return [
 [L('Ile są warte kulki?','What are the marbles worth?'),L('Niebieska kulka jest warta 1. Pełna rurka daje jedną kulkę w kolejnej rurce. Ile wynosi suma w zapisie dziesiętnym?','A blue marble is worth 1. A full tube becomes one marble in the next tube. What is the total in decimal?')],
 [L('Jeszcze jedna kulka','One more marble'),L('Dodaj w myślach jedną kulkę z lewej. Ile kulek zostanie w każdej rurce, gdy ruch ustanie?','Imagine adding one marble on the left. How many marbles will be in each tube when they stop moving?')],
 [L('Gdzie zatrzyma się kulka?','Where will the marble stop?'),L('Zmieniliśmy drugi stos. Dodaj jedną kulkę do pierwszej rurki i przewidź końcowy układ od lewej.','The second stack has changed. Add one marble to the first tube. Predict the final counts from left to right.')],
 [L('Różne wysokości','Different heights'),L('Próg mówi, ile kulek wywołuje przeniesienie. Ile jest warta jedna kulka w trzeciej rurce? Ile jest wart cały układ?','The capacity tells you how many marbles trigger a carry. What is one marble in the third tube worth? What is the total?')],
 [L('Pełna kaskada','A chain of carries'),L('Dokładamy jedną kulkę do pierwszej rurki. Podaj końcowy układ wraz z czwartą rurką, która na razie jest pusta.','One marble enters the first tube. Predict the final counts, including the fourth tube, which is empty for now.')],
 [L('Te same kulki, inne progi','Same stacks, new capacities'),L('Zostaw kulki na miejscach. Zamień pierwsze dwa progi. Ile będzie teraz wart układ?','Leave the marbles in place. Swap the first two capacities. What will the new total be?')]
 ][i]
}
function hint(q){
 const [a,b=a]=q.caps;
 if(q.op==='encode')return L('Podziel liczbę przez pierwszy próg. Reszta daje liczbę kulek w pierwszej rurce. Dziel dalej sam iloraz.','Divide the number by the first capacity. The remainder is the first count. Use the quotient for the next division.');
 if(q.op==='take')return L('Znajdź pierwszą zajętą rurkę od lewej. Ile mniejszych kulek zastąpi jedną z niej?','Find the first occupied tube from the left. How many smaller marbles will replace one of its marbles?');
 if(q.op==='convert')return L('Odczytaj wartość początkową. W nowej podstawie pierwsza kulka jest warta 1, druga rurka ma wagę ','Read the original total. In the new base, the first marble is worth 1 and the second tube has weight ')+q.ex.target+'.';
 if(q.op==='batch')return L('Pomnóż pierwsze dwa progi. Odejmij wartość kulek w tych dwóch rurkach.','Multiply the first two capacities. Subtract the value held in these two tubes.');
 if(q.op==='read'&&q.ex)return L('Zacznij od wagi 1. Pomnóż ją przez próg pierwszej rurki, żeby otrzymać wagę drugiej. Powtórz dla kolejnych pozycji.','Start with weight 1. Multiply by the first capacity to get the second weight. Repeat for later places.');
 if(q.op==='change')return L('Po zamianie wagi od lewej to ','After the swap, the weights are ')+numList([1,b,a*b])+'.';
 if(q.op==='weight')return L('Waga trzeciej pozycji to iloczyn dwóch pierwszych progów.','Multiply the first two capacities to get the third weight.');
 if(q.op==='read')return L('Policz jedności, a potem dodaj po ','Count the units, then add ')+a+L(' za każdą zieloną kulkę.',' for every green marble.');
 return L('Po osiągnięciu progu wpisz 0 w tej rurce i dodaj 1 do kolejnej. Sprawdź jej próg.','When a tube reaches its capacity, write 0 there and add 1 to the next tube. Check its capacity too.');
}
function reason(q){
 const {caps,before,expected,n,after,op}=q,[a,b=a,c=b]=caps;
 if(op==='read')return L('Każda zielona kulka zastępuje grupę niebieskich. ','Each green marble stands for a group of blue marbles. ')+`${before[0]} × 1 + ${before[1]} × ${a} = ${n}. `+L('Cyfry zapisujemy od najwyższej zajętej pozycji, czyli od prawej. Otrzymujemy ','Write the digits from the highest occupied tube on the right. This gives ')+sub(n.toString(a),a)+'.';
 if(op==='weight')return `${a} × ${b} = ${a*b}. `+L('Trzeci próg określa dopiero wymianę do czwartej rurki. Suma wynosi ','The third capacity only matters for a carry into the fourth tube. The total is ')+`1 + ${a} + ${a*b} = ${n}.`;
 if(op==='change')return `${n} ${b>a?'+':'−'} ${Math.abs(b-a)} = ${after}. `+L('Waga drugiej kulki zmienia się z ','The second marble changes in value from ')+a+L(' na ',' to ')+b+L('. Trzecia pozycja nadal ma wagę ','. The third place is still worth ')+`${b} × ${a} = ${a*b}.`;
 let eq=[],w=1;
 for(let j=0;j<before.length&&expected[j]===0;j++){
  const t=caps[Math.min(j,caps.length-1)];eq.push(`${t} × ${w} = ${t*w}`);w*=t
 }
 let why=eq.length===1?L('Drugi stos ma teraz trzy kulki. Do progu czterech brakuje jednej, więc zatrzymujemy się. ','Tube 2 now has three marbles, one below its capacity. We stop here. '):eq.length===2?L('W drugiej rurce były trzy kulki. Dochodzi czwarta, więc drugi stos także się opróżnia. ','Tube 2 held three marbles. The fourth one arrives, so that tube empties too. '):L('Każda kolejna kulka dopełnia następny stos. Jedna kulka w czwartej rurce jest warta 30. ','Each carry fills the next tube. A single marble in tube 4 is worth 30. ');
 return why+eq.join(L(', potem ', ', then '))+'. '+L('Od lewej zostaje ','Final counts from the left are ')+numList(expected)+'. '+(caps.length===1?`${sub(n.toString(a),a)} + 1 = ${sub(after.toString(a),a)}.`:`${n} + 1 = ${after}.`);
}
function paintLesson(){
 if(!practice)return;
 root.classList.toggle('probing',exploring());
 if(!exploring())$('trialTools').hidden=true;
 if(practice.end){paintFinish();return}
 if(practice.demo>=0){paintModel();return}
 const {q,i,again,seen,correct,help,draft}=practice,guided=view==='guided',count=guided?5:bank.length;
 const [headline,body]=guided?instructionFor(i):practiceCopy(q);
 let html=guided?bar(i,count,L('Pokaz','Lesson'),q.caps.length>1?L('Progi ','Capacities ')+numList(q.caps):baseText(q.b)):progressBar();
 html+=title2(headline);
 if(!guided&&seen&&q.op==='convert')html+='<div class="modelCaption">'+baseText(q.b)+' → '+baseText(q.ex.target)+'</div>';
 else if(!guided)html+='<div class="modelCaption">'+(q.caps.length>1?L('Progi ','Capacities ')+numList(q.caps):baseText(q.b))+'</div>';
 if(!seen){
   const counts=['add','take','encode','convert'].includes(q.op);
   html+=`<p>${body}</p>`;
   if(q.ex&&cardOf(q.ex)===77&&help)html+=`<p class="cue">${L('W pierwszych trzech rurkach mieszczą się liczby od 0 do 23. Czwarta ma wagę 24 i powtarza próg 4.','The first three tubes cover values from 0 to 23. The fourth has weight 24 and repeats capacity 4.')}</p>`;
   if(q.op==='convert')html+=`<div class="note">${L('Nowa podstawa','New base')} <b>${q.ex.target}</b></div>`;
 if(q.op==='change')html+=`<div class="note">${L('Nowe progi','New capacities')} <b>${numList(q.switched)}</b></div>`;
   const labs=counts?q.expected.map((_,j)=>isClock(q.ex)?['s','min','h',L('dni','days'),L('tyg.','wk')][j]:L('Rurka ','Tube ')+(j+1)):q.op==='batch'?[L('Ile kulek?','How many marbles?')]:q.op==='weight'?[L('Jedna w trzeciej','One in tube 3'),L('Razem','Total')]:[L('Wartość dziesiętna','Decimal value')];
   html+=`<form id="solve" class="inputForm" novalidate><div class="${counts?'counts':'answers'}" style="--cols:${labs.length}">${labs.map((l,j)=>field('a'+j,l,draft[j],16).replace('<label>',`<label style="--tone:${colors[j][0]}">`)).join('')}</div>${warn()}${submit(L('Sprawdź na liczniku','Check on the counter'))}</form>`;
   if(help)html+=probeText(q);
   html+=`<div class="questionTools"><div class="spread actions">${act('hint',icon('bulb')+(help?L('Zakończ próbę','End trial'):L('Podpowiedź z kulkami','Marble hint')),'textbtn helpbtn')}${act('show',L('Pomiń pytanie','Skip question'))}</div>
   <p class="cue">${L('Warto spróbować odpowiedzieć. Po pominięciu zobaczysz rozwiązanie i możesz przejść dalej.','Try answering to check your understanding. If you skip, you can see the solution and move on.')}</p></div>`;
 }else{
   const mark=correct?(practice.used?L('Dobrze, z podpowiedzią','Correct with a hint'):practice.repeat?L('Dobrze, po powtórce','Correct on a retry'):L('Trafne przewidywanie','Correct prediction')):practice.skip?L('Zobacz, jak to działa','See how it works'):L('Porównaj z wynikiem','Compare the result');
   html+=`<div class="${correct||practice.skip?'why':'warm'}" role="status"><strong>${mark}</strong>${!correct&&!practice.skip?L('Twoja odpowiedź','Your answer')+' · '+safe(numList(draft))+'<br>':''}${L('Wynik','Result')} · <b>${numList(q.expected)}</b></div><p>${guided?reason(q):practiceReason(q)}</p>`;
   if(!guided&&isClock(q.ex)){
   const when=stacks(q.after,[60,60,24,7],4);while(when.length>1&&!when.at(-1))when.pop()
   html+='<div class="note">'+L('Po przeliczeniu','Equivalent time')+' · <b>'+when.map((n,j)=>n+' '+['s','min','h','d',L('tyg.','wk')][j]).reverse().join(' ')+'</b><br>'+L('1 doba = 24 × 60 × 60 = 86 400 s. Siedem dób to tydzień.','1 day = 24 × 60 × 60 = 86 400 s. Seven days make a week.')+'</div>'
 }
 if(practice.skip)html+='<p class="soft">'+L('Pytanie pominięte.','Question skipped.')+'</p>';
   if(!guided&&(!slot||!canSave))html+='<p class="advice">'+saveNotice()+'</p>';
   const labelNext=guided?(i===4?L('Rozpocznij quiz po pokazie','Start the second quiz'):L('Następne ćwiczenie','Next exercise')):suggest()<0?L('Podsumuj serię','Round summary'):L('Kolejny pokaz','Next demo');
   html+='<div class="lbuttons">'+primary('nextLesson',labelNext)+
    (q.op==='add'?act('replay',icon('reset')+L('Powtórz ruch','Replay'),'action'):act('retry',L('Spróbuj ponownie','Try again'),'action'))+'</div>';
 }
 if(!guided){
   if(!seen)html+='<div class="spread topline">'+act('firstSample',icon('play')+L('Wróć do pokazów','Review demos'))+'<span class="soft">'+(slot&&canSave?L('Zapis lokalny','Saved locally'):saveNotice())+'</span></div>';
   else if(suggest()>=0)html+='<div class="spread topline">'+act('other',L('Podobne zadanie','Similar task'))+'<span class="soft">'+L('W tej serii ','This round ')+countDone()+' / '+bank.length+'</span></div>'
 }
 lesson.innerHTML=html;root.classList.toggle('probing',exploring());drawProbe();caption();
 if($('solve'))$('solve').onsubmit=e=>{e.preventDefault();if(validate(e.currentTarget))revealSolution(false)};
}
function updateDraft(){
 if($('solve')&&practice)practice.draft=all('#solve input').map(a=>a.value.trim());
}
function revealSolution(skip){
 updateDraft();practice.seen=true;practice.skip=skip;
 practice.correct=!skip&&practice.q.expected.every((v,i)=>matches(practice.draft[i],v));
 recordPractice();setScene(true);paintLesson();toTop(lesson)
}
function nextLesson(){
 const guided=view==='guided';
 if(guided&&practice.i===4){
  stopFrame();run=null;practice=null;view='test';session.part=1;session.idx=0;stage='ask';memo={};display();paintExam();toTop(exam);
 }else if(!guided)startRoute();
 else startPractice(practice.i+1,guided,practice.again);
}
lesson.onclick=e=>{
 const id=e.target.closest('button')?.dataset.do;if(!id||!practice)return;
 updateDraft();const p=practice;
 if(id==='progress'){profilePanel();return}
 if(id==='newRound'){profile.round++;profile.current=null;profile.last=null;persist();startRoute();return}
 if(id==='backHome'){navigate('free');return}
 if(id==='firstSample'){showStep(0);return}
 if(id==='nextSample'){showStep(p.demo===0?1:-1);return}
 if(id==='replaySample'){showStep(p.demo);return}
 if(id==='question'){showStep(-1);return}
 if(id==='hint'){if(p.help)closeProbe();else{beginProbe('task');$('probeOne').focus({preventScroll:true});document.querySelector('.counter').scrollIntoView({block:'nearest'})}return}
 if(id==='show')revealSolution(true);
 if(id==='nextLesson')nextLesson();
 if(id==='library'){bankPanel();return}
 if(id==='other'){
   const j=bank.findIndex(ex=>ex.kind===p.q.op&&!done(ex));
   startPractice(j>=0?j:p.i,false);
 }
 if(id==='replay'){setScene(true);toTop(lesson)}
 if(id==='retry')startPractice(p.i,view==='guided',p.again,p.auto,-1,!!p.used)
};


function mini(which){
 let svg='';
 if(which===1){
  [1,2,1].forEach((n,j)=>{
   const x=31+49*j,h=[44,61,79][j],c=colors[j][0];
   svg+=`<rect x="${x-14}" y="${84-h}" width="28" height="${h}" rx="6" fill="#f3f8fa" stroke="#90a5bc" stroke-width="1.5"/><path d="M${x-15} ${85-h}h30M${x-15} 84h30" stroke="#90a5bc" stroke-width="3" stroke-linecap="round"/>`;
   for(let k=0;k<n;k++)svg+=`<circle cx="${x}" cy="${72-20*k}" r="9" fill="${c}"/><circle cx="${x-3}" cy="${69-20*k}" r="2.7" fill="white" opacity=".58"/>`
  });
 }else{
  const c=which===0?'#2660ac':'#a6531f',f=which===0?'#edf5ff':'#fff3e7';
  svg=`<g transform="rotate(${which===0?-8:8} 80 46)"><rect x="48" y="6" width="64" height="80" rx="8" fill="${f}" stroke="${c}" stroke-width="2"/><path d="M60 22h23M60 33h38" stroke="${c}" stroke-width="3" stroke-linecap="round"/><rect x="60" y="46" width="40" height="29" rx="5" fill="#fff"/><text x="80" y="69" fill="${c}" text-anchor="middle" font-size="26" font-weight="700">${which===0?'?':'+1'}</text></g>`
 }
 return `<svg aria-hidden="true" viewBox="0 0 160 94">${svg}</svg>`;
}
const partName=(k,i)=>k==='C'?L('Po tygodniu','One week later'):i?L('Po pokazie','After'):L('Przed pokazem','Before');
function intro(){
 const tiles=[
 [L('Przed pokazem','Before'),L('Cztery pytania bez licznika. Jeśli nie wiesz, możesz to zaznaczyć.','Four questions without the counter. You can say when you are unsure.')],
 [L('Pokaz z kulkami','Guided lesson'),L('Przewiduj ruch i sprawdzaj swoje pomysły w pięciu ćwiczeniach.','Predict what will happen and test your ideas in five exercises.')],
 [L('Po pokazie','After'),L('Zastosuj regułę w nowej podstawie. Na końcu porównaj odpowiedzi.','Apply the rule in a new base, then compare your answers.')]];
 return `<div class="quizhead"><span class="labelled">${L('Quiz przed i po','Before & after')}</span>${title2(L('Co się zmieni po pokazie?','What will you learn from the counter?'))}<p class="muted">${L('Sprawdź, czy umiesz odczytać liczbę i przewidzieć przeniesienia w nowym układzie rurek.','Find out if you can read a number and predict carries in a new set of tubes.')}</p></div>
 <div class="route">${tiles.map(([h,p],i)=>`<article>${mini(i)}<h3>${h}</h3><p class="muted">${p}</p></article>`).join('')}</div>
 <div class="spread">${primary('beginTest',L('Rozpocznij quiz','Start quiz'))}${act('delayed',L('Wracam po tygodniu','One-week follow-up'),'action')}</div>
 <details id="teacher"><summary>${L('Dla prowadzącego','For teachers')}</summary>
 <div class="stack"><p>${L('Na pierwszym spotkaniu uruchom quiz przed swobodną zabawą z licznikiem. Karty A i B zmieniają kolejność. Możesz ustalić ją poniżej. Karta C służy do powtórki po tygodniu, przed przypomnieniem reguły.','Start the quiz before students explore the counter. The order of forms A and B is randomized unless you choose it below. Use form C a week later, before any reminders.')}</p>
 <label>${L('Kolejność kart','Form order')} <select id="order"><option value="random">${L('Losowa','Random')}</option><option value="AB">A – B</option><option value="BA">B – A</option></select></label>
 <p>${L('Najważniejsze są dwa poprawne wyniki dodawania i samodzielne wyjaśnienie obu zamian. Oceń je w podsumowaniu. Oddzielnie porównaj odczyt liczby i różne progi. Zapisz CSV przed zamknięciem karty. Uczniowi przekaż kod do powtórki.','Look for two correct sums and an independent explanation of both exchanges. Assess the explanation in the summary. Compare reading and mixed capacities separately. Save the CSV before closing the tab and give the learner the follow-up code.')}</p>
 <p>${L('W grupie porównaj osoby, które zaczęły spełniać kryterium, z tymi, które przestały je spełniać. Pomiń nieocenione pary i podaj ich liczbę. Aby sprawdzić wpływ animacji, porównaj losowo przydzielone grupy oglądające ten sam pokaz w ruchu i na nieruchomych kadrach.','Compare how many learners newly meet the criterion with how many no longer meet it. Report incomplete pairs separately. To test the effect of motion, randomly assign learners to the same demonstration shown as animation or still frames.')}</p>${bankFile?`<a class="offline" href="./outreach/counter/Counter_group_analysis.ipynb" download>${icon('download')}${L('Analiza wyników grupy w Jupyterze','Group analysis in Jupyter')}</a>`:''}</div></details>
 <p class="soft">${L('Bez konta i bez podawania nazwiska. Odpowiedzi są przechowywane tylko do końca próby lub odświeżenia strony.','No account or name required. Responses stay in this tab until you reset the quiz or reload the page.')}</p>`;
}
function follow(){
 return `${title2(L('Co pamiętasz po tygodniu?','What do you remember after a week?'))}<p>${L('Karta C to cztery zadania w nowym układzie. Rozwiąż je bez przypominania sobie reguły na liczniku.','Form C has four tasks with new numbers. Try them without reviewing the counter first.')}</p>
 <form id="followForm" class="stack"><label class="stack">${L('Kod z poprzedniego wyniku (opcjonalny)','Code from your previous result (optional)')}<input id="previousID" type="text" maxlength="6" autocomplete="off" placeholder="ABC234"></label>
 <label>${L('Czy od ostatniego pokazu były inne ćwiczenia?','Have you practised since the last lesson?')} <select id="rehearsed"><option value="unknown">${L('Nie pamiętam','Not sure')}</option><option value="yes">${L('Tak','Yes')}</option><option value="no">${L('Nie','No')}</option></select></label>
 ${warn()}<div class="spread">${act('intro',L('Wstecz','Back'))}${submit(L('Rozwiąż kartę C','Start form C'))}</div></form>`
}
const keys=[['place','whole'],['single','double'],['why'],['weight','mixed']];
function startTest(order,id,extra=''){
 session={id:id||randomCode(),order,extra,part:0,idx:0,rows:Array.from(order,k=>({k,ans:{},rubric:null}))};
 stage='ask';memo={};paintExam();toTop(exam);
}
const currentRow=()=>session.rows[session.part];
function ask(){
 const {part,idx}=session;
 const row=currentRow(),k=row.k,{b,read,s,d,mix}=forms[k];
 const val=name=>memo[name]??row.ans[name]??'';
 const entry=(id,l)=>field(id,l,val(id),5);
 const eq=v=>sub(v,b)+' + 1';
 const asks=[
 [L('Co oznacza ta cyfra?','What does this digit mean?'),L('Podaj obie wartości w systemie dziesiętnym. Mała cyfra u dołu oznacza podstawę zapisu.','Give both values in decimal. The small digit below indicates the base.'),`<div class="promptNum"><span>${sub(read,b)}</span></div><div class="answers">${entry('place',L('Wartość lewej dwójki','Value of the 2 on the left'))}${entry('whole',L('Wartość całej liczby','Value of the whole number'))}</div>`],
 [L('Dodaj po jednej jednostce','Add one to each number'),L('Zapisz oba wyniki w podstawie ','Write both results in base ')+b+L('. Wpisz tylko cyfry wyniku.','. Enter just the digits of each result.'),`<div class="answers">${entry('single','<b class="math">'+eq(s)+' =</b>')}${entry('double','<b class="math">'+eq(d)+' =</b>')}</div>`],
 [L('Skąd bierze się wynik?','How did you get your answer?'),L('Opisz własnymi słowami, co dzieje się po dodaniu jedynki. Możesz też rozpisać rachunek.','In your own words, explain what happens when you add one. You can also show the calculations.'),`<div class="promptNum"><span>${eq(d)}</span></div><label class="stack">${L('Twoje wyjaśnienie','Your explanation')}<textarea name="why" maxlength="700" autocomplete="off" spellcheck="false">${safe(val('why'))}</textarea></label>`],
 [L('Trzy różne rurki','Three different tubes'),L('W każdej rurce jest po jednej kulce. Pierwsza kulka od lewej jest warta 1. Pełny stos zamienia się w jedną kulkę w następnej rurce. Podaj wartości dziesiętne.','Each tube holds one marble. A marble on the left is worth 1. A full stack becomes one marble in the next tube. Give decimal values.'),`<div class="note">${L('Progi od lewej','Capacities from left to right')} <b class="math">${numList(mix)}</b></div><div class="answers">${entry('weight',L('Wartość kulki w trzeciej rurce','Value of the marble in tube 3'))}${entry('mixed',L('Wartość wszystkich trzech','Total of all three marbles'))}</div>`]
 ];
 const [title,desc,form]=asks[idx];
 return `${bar(idx,4,partName(k,part),L('Karta ','Form ')+k+(idx===3?'':' · '+baseText(b)))}<div class="quizhead">${title2(title)}<p class="ask">${desc}</p></div>
 <form id="qForm" class="stack" novalidate>${form}${warn()}<div class="spread topline actions">
 ${act('backQ',L('Wstecz','Back'),'textbtn',idx===0?'disabled':'')}
 ${act('unknown',L('Nie wiem','Not sure'),'action')}
 ${submit(idx===3?(part===0&&k!=='C'?L('Przejdź do pokazu','Start lesson'):L('Porównaj wyniki','See results')):nextLabel())}
 </div></form>`;
}
function grab(){
 if(!$('qForm'))return;
 memo=Object.fromEntries(new FormData($('qForm')));
}
function record(unknown){
 const f=$('qForm'),row=currentRow();
 if(!unknown){
  if(!validate(f))return;
  if(session.idx===2&&!f.elements.why.value.trim()){f.querySelector('.err').textContent=L('Wpisz wyjaśnienie lub wybierz „Nie wiem”.','Write an explanation or choose “Not sure”.');f.elements.why.focus();return}
 }
 grab();
 for(const k of keys[session.idx])row.ans[k]=unknown?'':memo[k].trim();
 memo={};
 if(session.idx<3)session.idx++;
 else if(session.part===0&&session.order!=='C'){
   stage='lesson';startPractice(0,true);return
 }else stage='results';
 paintExam();toTop(exam);
}
function keyFor(k){
 const {b,read,s,d,mix}=forms[k],w=mix[0]*mix[1];
 return {place:2*b,whole:parseInt(read,b),single:(parseInt(s,b)+1).toString(b),double:(parseInt(d,b)+1).toString(b),weight:w,mixed:w+mix[0]+1};
}
function assess(row){
 const {ans,k,rubric}=row,x=keyFor(k);
 const ok=Object.fromEntries(Object.keys(x).map(a=>[a,matches(ans[a],x[a])]));
 const read=+ok.place + +ok.whole,carry=+ok.single + +ok.double,mixed=+ok.weight + +ok.mixed;
 const explain=ans.why?rubric:0;
 const pass=explain===null?null:(carry===2&&explain===2);
 return {read,carry,mixed,explain,pass,ok}
}
function yesNo(x){return x===null?L('Do oceny','Pending'):x?L('Tak','Yes'):L('Nie','No')}
function overview(){
 const a=session.rows.map(assess),two=a.length===2;
 const cols=[
 [L('Odczyt liczby','Reading'),q=>q.read+' / 2'],
 [L('Dodawanie','Addition'),q=>q.carry+' / 2'],
 [L('Wyjaśnione zamiany','Exchanges explained'),q=>q.explain===null?yesNo(null):q.explain+' / 2'],
 [L('Różne progi','Mixed capacities'),q=>q.mixed+' / 2'],
 [L('Reguła zastosowana samodzielnie','Independent use of the rule'),q=>yesNo(q.pass)]];
 let html=`<div class="compare ${two?'dual':''}" style="--n:${a.length}" role="table" aria-label="${L('Wyniki','Results')}"><div class="top rowName">${L('Umiejętność','Skill')}</div>${session.rows.map((r,j)=>'<div class="top">'+partName(r.k,j)+' · '+r.k+'</div>').join('')}`;
 cols.forEach(([label,fn],i)=>{html+=`<div class="rowName ${i===4?'strong':''}">${label}</div>`+a.map(q=>{
  const v=fn(q);
  const css=v==='2 / 2'||v===yesNo(true)?'good':v===yesNo(null)?'':'part';
  return `<div class="${css}">${v}</div>`
 }).join('')});
 const last=a.at(-1),first=a[0];
 let tip=last.carry<2?L('Przećwicz różnicę między jednym a dwoma przeniesieniami.','Practise the difference between one carry and two.'):
 last.explain===null?L('Oba wyniki dodawania są poprawne. Oceń jeszcze wyjaśnienie poniżej.','Both sums are correct. Review the explanation below.'):
 last.explain<2?L('Wróć do tego, dlaczego druga rurka też musi się opróżnić.','Review why the second tube also empties.'):
 last.read<2?L('Przećwicz wartość cyfry na drugiej pozycji.','Practise the value of the digit in the second place.'):
 last.mixed<2?L('Spróbuj ponownie z różnymi progami. Pomnóż progi rurek po lewej.','Practise different capacities. Multiply the capacities to the left.'):
 L('Wszystkie zadania z tej karty są poprawne.','All tasks on this form are correct.');
 if(two&&first.pass===false&&last.pass===true)tip=L('Po pokazie udało się zastosować regułę w innej podstawie. ','You applied the rule in another base after the lesson. ')+tip;
 else if(two&&first.pass===true&&last.pass===true)tip=L('Obie próby spełniają kryterium samodzielności. ','You used the rule independently both times. ')+tip;
 return html+'</div><p class="note">'+tip+'</p>'
}


function breakdown(row,j){
 const {ans,k}=row,{b,read,s,d,mix}=forms[k],v=keyFor(k);
 const pair=(a,b)=>[answer(ans[a]),answer(ans[b])].join(' · ');
 const result=(a,b)=>L('Odpowiedź','Answer')+' · '+pair(a,b)+'<br>'+L('Poprawnie','Correct')+' · <b>'+v[a]+' · '+v[b]+'</b>';
 return `<details><summary>${partName(k,j)} · ${L('Karta ','Form ')}${k} · ${L('odpowiedzi i wyjaśnienia','answers and explanations')}</summary><div class="stack">
  <div class="reviewItem"><h3>${sub(read,b)}</h3><p>${result('place','whole')}</p><p>2 × ${b} = ${v.place}. ${v.place} + ${read[1]} = ${v.whole}.</p></div>
  <div class="reviewItem"><h3>${sub(s,b)} + 1 &nbsp;·&nbsp; ${sub(d,b)} + 1</h3><p>${result('single','double')}</p>
  <p>${L('W pierwszym przykładzie wystarcza jedno przeniesienie. W drugim kolejna pozycja też osiąga próg ','One carry is enough in the first sum. In the second, the next place also reaches ')}${b}${L(', więc obie niższe cyfry zmieniają się w zera.',', so both lower digits become zero.')}</p></div>
  <div class="reviewItem"><h3>${L('Progi ','Capacities ')}${numList(mix)}</h3><p>${result('weight','mixed')}</p>
  <p>${mix[0]} × ${mix[1]} = ${v.weight}. &nbsp; 1 + ${mix[0]} + ${v.weight} = ${v.mixed}.</p></div></div></details>`;
}
function results(){
 const two=session.rows.length===2;
 return `<div class="spread">${title2(two?L('Co już potrafisz?','What can you do now?'):L('Wynik po tygodniu','One-week follow-up'))}<span class="mTitle">${L('Kod','Code')} <b class="mono">${session.id}</b></span></div>
 <div id="overview" class="stack" aria-live="polite">${overview()}</div>
 <div class="stack"><h3>${L('Jak ocenić wyjaśnienie?','How to assess the explanation')}</h3>
 <p>${L('Sprawdź, czy opis pokazuje obie zamiany. Sam wynik nie wystarcza. Samodzielne zastosowanie reguły wymaga obu poprawnych sum i uzasadnienia obu zamian. Ocenę może wpisać prowadzący.','Check whether both exchanges are explained. The answer alone is insufficient. Independent use requires both sums and an explanation of both exchanges. A teacher can assess this.')}</p></div>
 <div class="matrix">${session.rows.map((r,j)=>{
  let f=forms[r.k],b=f.b;
  return `<div class="stack note"><h3>${partName(r.k,j)} · ${sub(f.d,b)} + 1</h3><p class="quote">${answer(r.ans.why)}</p><p>${L('Najpierw ','First ')}<b>${b} × 1 = ${b}</b>, ${L('potem ','then ')}<b>${b} × ${b} = ${b*b}</b>.</p>
  ${r.ans.why?`<label>${L('Uzasadnione zamiany','Exchanges explained')}<select data-mark="${j}">${[L('Nie oceniono','Not rated'),L('Żadna','Neither'),L('Jedna','One'),L('Obie','Both')].map((s,i)=>`<option value="${i-1}" ${(r.rubric??-1)===i-1?'selected':''}>${s}</option>`).join('')}</select></label>`:'<b>'+L('Brak wyjaśnienia','No explanation')+'</b>'}</div>`
 }).join('')}</div>
 ${session.rows.map(breakdown).join('')}
 <p class="soft">${two?L('Zachowaj kod na powtórkę po tygodniu. Ta próba opisuje zmianę po całym spotkaniu. Nie pozwala ustalić, jaka część zmiany wynika z animacji.','Keep your code for next week. This comparison measures change over the whole session. It cannot isolate the effect of animation.')+' ':''}${L('CSV zawiera kod, wyniki i oceny bez tekstu wyjaśnień. Nowa próba usuwa poprzednie odpowiedzi.','The CSV includes the code, answers and ratings without the written explanations. Starting again clears this attempt.')}</p>
 <div class="spread">${primary('csv',icon('download')+L('Pobierz wyniki CSV','Export results CSV'))}${act('practice',L('Ćwicz dalej','Keep practising'),'action')}${act('intro',L('Nowa próba','New attempt'))}</div>`
}
function download(name,data,type){
 const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');
 a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000)
}
function csv(){
 const cols=['place','whole','single','double','weight','mixed'];
 const lines=[['schema','code','order','phase','card','base','practice_since','read_2','addition_2','explanation_2','mixed_2','independent',...cols.flatMap(c=>[c,c+'_ok'])]];
 session.rows.forEach((r,j)=>{
  const q=assess(r);
  lines.push(['L1',session.id,session.order,r.k==='C'?'week':j?'post':'pre',r.k,forms[r.k].b,session.extra,q.read,q.carry,q.explain??'NA',q.mixed,q.pass===null?'NA':+q.pass,...cols.flatMap(c=>[r.ans[c]||'?',+q.ok[c]])])
 });
 download('Counter_'+session.id+'_'+session.order+'.csv','\uFEFF'+lines.map(r=>r.join(';')).join('\r\n')+'\r\n','text/csv;charset=utf-8');
}
function paintExam(){
 exam.innerHTML=`<div class="sheet card ${stage==='intro'?'intro':''}">${stage==='intro'?intro():stage==='follow'?follow():stage==='ask'?ask():results()}</div>`;
 if($('qForm'))$('qForm').onsubmit=e=>{e.preventDefault();record(false)};
 if($('followForm'))$('followForm').onsubmit=e=>{
   e.preventDefault();const x=$('previousID').value.toUpperCase().trim();
   if(x&&!/^[A-HJ-NP-Z2-9]{6}$/.test(x)){$('followForm').querySelector('.err').textContent=L('Wpisz sześć znaków kodu z podsumowania lub zostaw puste pole.','Enter the six-character code from your results or leave this blank.');return}
   startTest('C',x,$('rehearsed').value)
 };
}
exam.onchange=e=>{
 if(!e.target.matches('[data-mark]'))return;
 const mark=Number(e.target.value);
 session.rows[Number(e.target.dataset.mark)].rubric=mark<0?null:mark;
 $('overview').innerHTML=overview()
};
exam.onclick=e=>{
 const id=e.target.closest('button')?.dataset.do;
 if(!id)return;
 if(id==='beginTest'){
  const opt=$('order').value;startTest(opt==='random'?(Math.random()<.5?'AB':'BA'):opt);
 }else if(id==='unknown')record(true);
 else if(id==='backQ'&&session.idx>0){grab();Object.assign(currentRow().ans,memo);memo={};session.idx--;paintExam();toTop(exam)}
 else if(id==='intro'||id==='delayed'){stage=id==='intro'?'intro':'follow';session=null;memo={};paintExam();toTop(exam)}
 else if(id==='csv')csv();
 else if(id==='practice')navigate('practice')
};


// Practice library. Guided examples and measurement forms never use imported data.
const stock=[{"id":"L01","kind":"read","thresholds":[4],"stacks":[1,2,0]},{"id":"L08","kind":"read","thresholds":[2],"stacks":[1,0,1]},{"id":"K03","kind":"read","thresholds":[3],"stacks":[2,1,0]},{"id":"K04","kind":"read","thresholds":[5],"stacks":[0,3,0]},{"id":"L09","kind":"add","thresholds":[3],"stacks":[1,2,1]},{"id":"L02","kind":"add","thresholds":[4],"stacks":[3,2,0]},{"id":"seria-42-001","kind":"add","thresholds":[3,2,7],"stacks":[2,0,1]},{"id":"L03","kind":"add","thresholds":[4],"stacks":[3,3,0]},{"id":"K09","kind":"weight","thresholds":[2],"stacks":[1,0,1]},{"id":"K10","kind":"weight","thresholds":[3],"stacks":[0,1,1]},{"id":"K11","kind":"weight","thresholds":[4],"stacks":[2,1,0]},{"id":"K12","kind":"weight","thresholds":[5],"stacks":[3,0,1]},{"id":"K13","kind":"encode","thresholds":[2],"stacks":[1,1,0]},{"id":"K14","kind":"encode","thresholds":[3],"stacks":[2,1,0]},{"id":"K15","kind":"encode","thresholds":[4],"stacks":[0,2,0]},{"id":"K16","kind":"encode","thresholds":[5],"stacks":[4,2,0]},{"id":"K17","kind":"batch","thresholds":[2],"stacks":[1,0,0]},{"id":"K18","kind":"batch","thresholds":[3],"stacks":[1,2,0]},{"id":"K19","kind":"batch","thresholds":[4],"stacks":[0,3,0]},{"id":"K20","kind":"batch","thresholds":[3],"stacks":[2,0,0]},{"id":"K21","kind":"take","thresholds":[3],"stacks":[2,1,0]},{"id":"K22","kind":"take","thresholds":[2],"stacks":[0,1,0]},{"id":"K23","kind":"take","thresholds":[4],"stacks":[0,2,0]},{"id":"K24","kind":"take","thresholds":[5],"stacks":[0,2,0]},{"id":"K25","kind":"change","thresholds":[2,3,4],"stacks":[0,1,0]},{"id":"K26","kind":"change","thresholds":[3,2,4],"stacks":[1,1,0]},{"id":"K27","kind":"change","thresholds":[2,4,5],"stacks":[1,0,1]},{"id":"K28","kind":"change","thresholds":[4,3,5],"stacks":[2,1,0]},{"id":"K29","kind":"convert","thresholds":[2],"stacks":[1,1,0],"target":4},{"id":"K30","kind":"convert","thresholds":[2],"stacks":[0,1,1],"target":4},{"id":"K31","kind":"convert","thresholds":[4],"stacks":[3,1,0],"target":2},{"id":"K32","kind":"convert","thresholds":[3],"stacks":[2,2,0],"target":9},{"id":"L18","kind":"read","thresholds":[3],"stacks":[0,2,1]},{"id":"L11","kind":"read","thresholds":[6],"stacks":[3,2,1]},{"id":"lab-05","kind":"read","thresholds":[8],"stacks":[5,2,1]},{"id":"seria-42-009","kind":"read","thresholds":[7,6,3],"stacks":[5,0,0]},{"id":"L10","kind":"add","thresholds":[2],"stacks":[1,1,1]},{"id":"lab-01","kind":"add","thresholds":[3,4,5],"stacks":[2,3,2],"text":{"pl":"Do której rurki dotrze kulka?","en":"Which tube will the marble reach?"}},{"id":"seria-42-006","kind":"add","thresholds":[4,3,9],"stacks":[3,2,1]},{"id":"L17","kind":"add","thresholds":[10],"stacks":[9,9,1]},{"id":"L04","kind":"weight","thresholds":[2,3,5],"stacks":[1,1,1]},{"id":"L14","kind":"weight","thresholds":[4,3,2],"stacks":[3,1,0]},{"id":"lab-04","kind":"weight","thresholds":[3,5,4],"stacks":[2,1,2]},{"id":"seria-42-012","kind":"weight","thresholds":[5,7,4],"stacks":[0,4,1]},{"id":"K45","kind":"encode","thresholds":[2],"stacks":[1,1,0,1]},{"id":"K46","kind":"encode","thresholds":[3],"stacks":[2,0,2]},{"id":"K47","kind":"encode","thresholds":[5],"stacks":[2,4,1]},{"id":"K48","kind":"encode","thresholds":[8],"stacks":[3,2,1]},{"id":"L07","kind":"batch","thresholds":[5],"stacks":[2,3,0],"text":{"pl":"Ostatnia kulka ma uruchomić pierwsze przeniesienie do trzeciej rurki.","en":"The last marble should trigger the first carry into tube 3."}},{"id":"lab-03","kind":"batch","thresholds":[6],"stacks":[3,4,0]},{"id":"L12","kind":"batch","thresholds":[3,4,5],"stacks":[2,2,1]},{"id":"K52","kind":"batch","thresholds":[5,2,4],"stacks":[1,0,2]},{"id":"K53","kind":"take","thresholds":[2],"stacks":[0,0,0,1]},{"id":"K54","kind":"take","thresholds":[3],"stacks":[0,0,1]},{"id":"K55","kind":"take","thresholds":[4],"stacks":[0,0,2]},{"id":"K56","kind":"take","thresholds":[10],"stacks":[0,0,1]},{"id":"L06","kind":"change","thresholds":[2,3,5],"stacks":[1,1,4]},{"id":"L13","kind":"change","thresholds":[3,2,4],"stacks":[1,1,2]},{"id":"lab-02","kind":"change","thresholds":[4,2,5],"stacks":[1,1,3]},{"id":"K60","kind":"change","thresholds":[3,5,2],"stacks":[0,2,1]},{"id":"K61","kind":"convert","thresholds":[2],"stacks":[1,0,1,1],"target":4},{"id":"K62","kind":"convert","thresholds":[4],"stacks":[2,2,0],"target":2},{"id":"K63","kind":"convert","thresholds":[3],"stacks":[2,2,1],"target":9},{"id":"K64","kind":"convert","thresholds":[9],"stacks":[2,2,0],"target":3},{"id":"seria-42-014","kind":"read","thresholds":[5,7,4],"stacks":[0,1,0]},{"id":"seria-42-004","kind":"read","thresholds":[5,7,8],"stacks":[4,3,3]},{"id":"K67","kind":"read","thresholds":[2,4,3,5],"stacks":[1,3,0,2]},{"id":"K68","kind":"read","thresholds":[60,60,24,7],"stacks":[9,5,2,1],"text":{"pl":"Ile sekund upłynęło? Od lewej mamy sekundy, minuty, godziny i dni.","en":"How many seconds have elapsed? From the left we have seconds, minutes, hours and days."}},{"id":"L05","kind":"add","thresholds":[2,3,5],"stacks":[1,2,4]},{"id":"L15","kind":"add","thresholds":[2,3,4,5],"stacks":[1,2,3,1]},{"id":"seria-42-011","kind":"add","thresholds":[9,7,4],"stacks":[8,6,3]},{"id":"K72","kind":"add","thresholds":[60,60,24,7],"stacks":[59,59,23,0],"text":{"pl":"Do północy została sekunda. Od lewej mamy sekundy, minuty, godziny i dni.","en":"One second to midnight. From the left we have seconds, minutes, hours and days."}},{"id":"seria-42-007","kind":"weight","thresholds":[7,8,4],"stacks":[4,4,0]},{"id":"seria-42-002","kind":"weight","thresholds":[3,7,8],"stacks":[2,0,6]},{"id":"K75","kind":"weight","thresholds":[2,5,3,4],"stacks":[1,4,2,2]},{"id":"L16","kind":"weight","thresholds":[60,60,24],"stacks":[12,3,1],"text":{"pl":"Sekundy, minuty, godziny. Policz czas w sekundach.","en":"Seconds, minutes, hours. Count the time in seconds."}},{"id":"K77","kind":"encode","thresholds":[2,3,4],"stacks":[1,1,0,1]},{"id":"K78","kind":"encode","thresholds":[2,3,4,5],"stacks":[1,0,2,1]},{"id":"K79","kind":"encode","thresholds":[5,2,4,3],"stacks":[4,1,3,1]},{"id":"K80","kind":"encode","thresholds":[60,60,24,7],"stacks":[1,1,1,1],"text":{"pl":"Rozłóż czas na jednostki. Od lewej mamy sekundy, minuty, godziny i dni.","en":"Split the duration into units. From the left we have seconds, minutes, hours and days."}},{"id":"seria-42-003","kind":"batch","thresholds":[2,9,8],"stacks":[0,3,0]},{"id":"seria-42-008","kind":"batch","thresholds":[9,6,2],"stacks":[6,0,1]},{"id":"seria-42-013","kind":"batch","thresholds":[5,3,9],"stacks":[3,1,8]},{"id":"K84","kind":"batch","thresholds":[60,60,24,7],"stacks":[53,59,23,6],"text":{"pl":"Zbliża się koniec tygodnia. Od lewej mamy sekundy, minuty, godziny i dni.","en":"The week is nearly over. From the left we have seconds, minutes, hours and days."}},{"id":"K85","kind":"take","thresholds":[2,3,5],"stacks":[0,0,1]},{"id":"K86","kind":"take","thresholds":[5,2,3],"stacks":[0,0,2]},{"id":"K87","kind":"take","thresholds":[2,3,4],"stacks":[0,0,0,1]},{"id":"K88","kind":"take","thresholds":[60,60,24,7],"stacks":[0,0,0,1],"text":{"pl":"Cofnij zegar o sekundę. Od lewej mamy sekundy, minuty, godziny i dni.","en":"Go back one second. From the left we have seconds, minutes, hours and days."}},{"id":"seria-42-005","kind":"change","thresholds":[9,6,4],"stacks":[2,3,3]},{"id":"seria-42-010","kind":"change","thresholds":[5,8,4],"stacks":[3,3,0]},{"id":"seria-42-015","kind":"change","thresholds":[7,5,4],"stacks":[1,4,2]},{"id":"K92","kind":"change","thresholds":[4,7,3,2],"stacks":[3,2,1,1]},{"id":"K93","kind":"convert","thresholds":[4],"stacks":[3,2,1],"target":16},{"id":"K94","kind":"convert","thresholds":[16],"stacks":[13,2,0],"target":4},{"id":"K95","kind":"convert","thresholds":[3],"stacks":[2,0,1,2],"target":9},{"id":"K96","kind":"convert","thresholds":[9],"stacks":[0,6,0],"target":3}];
let bank=stock, custom=[], defaultSet=stock, bankDirty=false;
const memoryKey='licznik_cwiczenia_1';
const kindNames=()=>({read:L('Odczytaj wartość','Read the total'),add:L('Dodaj jedną kulkę','Add one marble'),weight:L('Znajdź wagę i sumę','Find a weight and total'),change:L('Zamień pierwsze progi','Swap capacities'),take:L('Odejmij jedność','Subtract one'),encode:L('Ułóż liczbę','Build a number'),convert:L('Zmień podstawę','Change the base'),
 batch:L('Uzupełnij do przeniesienia','Reach the next carry')});
function checkSet(raw){
 if(raw?.version!==1||!Array.isArray(raw.exercises)||raw.exercises.length===0)throw Error(L('Oczekuję pliku JSON z version = 1 i listą exercises.','Expected JSON with version = 1 and an exercises list.'));
 const ids=new Set();
 return raw.exercises.map((v,i)=>{
  const fail=(pl,en)=>{throw Error(L('Ćwiczenie ','Exercise ')+(i+1)+'. '+L(pl,en))};
  const {id,kind,thresholds:a,stacks:s,text:msg={}}=v||{};
  if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,60}$/.test(id)||ids.has(id))fail('Sprawdź identyfikator. Powinien być unikalny.','Use a unique ID with letters, digits, hyphens or underscores.');
  ids.add(id);
  if(!Object.hasOwn(kindNames(),kind))fail('Nieznany typ zadania.','Unknown type.');
  if(!Array.isArray(a)||a.length<1||a.length>4||!a.every(x=>Number.isSafeInteger(x)&&x>=2&&x<=1000))fail('Wpisz od 1 do 4 progów z zakresu 2–1000.','Use 1 to 4 capacities between 2 and 1000.');
  if(!Array.isArray(s)||s.length<1||s.length>4||!s.every((x,j)=>Number.isSafeInteger(x)&&x>=0&&x<a[Math.min(j,a.length-1)]))fail('Podaj od 1 do 4 stosów. Każdy musi być niższy niż próg swojej rurki.','Use 1 to 4 stacks, each below its capacity.');
  if(kind==='change'&&(a.length<2||a[0]===a[1]||s[0]>=a[1]||(s[1]||0)>=a[0]))fail('Wybierz dwa różne progi. Stosy muszą się mieścić również po zamianie.','Choose two different capacities. Each stack must also fit after the swap.');
  if(kind==='take'&&!s.some(Boolean))fail('Zacznij od liczby dodatniej.','Start above zero.');
  if(kind==='convert'){
    if(a.length!==1||a[0]>36||!Number.isInteger(v.target)||v.target<2||v.target>36||a[0]===v.target)fail('Podaj dwie różne podstawy od 2 do 36.','Use two distinct bases between 2 and 36.');
    if(s.reduceRight((n,d)=>n*a[0]+d,0)>=v.target**5)fail('Wynik musi zmieścić się w pięciu rurkach.','Use a number that fits in five target tubes.');
  }
 if(!msg||typeof msg!=='object'||Array.isArray(msg)||[msg.pl,msg.en].some(t=>t!==undefined&&(typeof t!=='string'||t.length>400)))fail('Tekst w każdym języku może mieć do 400 znaków.','Use at most 400 characters per language.');
  return {id,kind,thresholds:a,stacks:s,...(kind==='convert'?{target:v.target}:{}),...(msg.pl||msg.en?{text:{pl:msg.pl||'',en:msg.en||''}}:{})}
 });
}
const joinSets=(a,b)=>Array.from(new Map([...a,...b].map(x=>[x.id,x])).values());
function saveCustom(){
 try{localStorage.setItem(memoryKey,JSON.stringify({version:1,exercises:custom}));return true}catch{return false}
}
try{
 const raw=JSON.parse(localStorage.getItem(memoryKey));
 if(raw?.exercises?.length){custom=checkSet(raw);bank=joinSets(defaultSet,custom)}
}catch{}
const bankFile=document.querySelector('meta[name=exercise-bank]')?.content;
if(bankFile&&/^https?:$/.test(location.protocol)){
 fetch(bankFile,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(raw=>{
  defaultSet=checkSet(raw);
  const fresh=joinSets(defaultSet,custom);
  if(view!=='practice')bank=fresh;
  else if(practice&&!$('bankBox').open&&fresh.map(signature).join()!==bank.map(signature).join()){
    const current=fresh.findIndex(x=>signature(x)===signature(practice.q.ex));
    if(current>=0&&!practice.end){
      updateDraft();practice.i=current;bank=fresh;paintLesson();
    }else if(practice.end||practice.demo===0){bank=fresh;startRoute()}
  }
 }).catch(()=>{bankDirty=true})
}
function practiceItem(ex){
 const {kind:op,thresholds:caps,stacks:ss}=ex,a=caps[0],b=caps[1]??a;
 const at=(arr,i)=>arr[Math.min(i,arr.length-1)];
 const val=(ar,ds)=>ds.reduceRight((n,d,i)=>n*at(ar,i)+d,0);
 const n=val(caps,ss),len=Math.max(3,ss[3]?4:3,caps.length),before=stacks(n,caps,len);
 const switched=caps.slice();[switched[0],switched[1]]=[b,a];
 const gap=a*b-n%(a*b);
 const after=op==='change'?val(switched,before):op==='add'?n+1:op==='take'?n-1:op==='batch'?n+gap:n;
 if(op==='convert')switched.splice(0,switched.length,ex.target);
 const expected=op==='weight'?[a*b,n]:op==='convert'?stacks(n,switched):['add','encode','take'].includes(op)?stacks(after,caps,len):op==='batch'?[gap]:[after];
 if(op==='encode')before.fill(0);
 return {n,b:a,caps,before,after,op,expected,switched,ex}
}
function practiceCopy(q){
 const lab=kindNames()[q.op],caps=q.caps;
 const prompts={
  encode:L('Ustaw na pustym liczniku liczbę dziesiętną ','Use the empty counter to represent the decimal number ')+'<b>'+q.n+'</b>. '+L('Ile kulek znajdzie się w każdej rurce? Wpisz liczby od lewej, także zera.','How many marbles will be in each tube? Enter counts from the left, including zeros.'),
  take:L('Odejmij 1 od wartości układu. Jeśli pierwsza rurka jest pusta, rozmień kulkę z kolejnej zajętej rurki. Wpisz końcowe liczby kulek od lewej, także zera.','Subtract 1 from the total. If the first tube is empty, break down a marble from the next occupied tube. Enter the final counts from the left, including zeros.'),
  convert:L('Zachowaj wartość całego układu. Zmień podstawę i podaj liczby kulek w nowych rurkach od lewej, także zera. Użyj liczb dziesiętnych.','Keep the total unchanged. Switch bases and enter the new counts from the left, including zeros. Give each count in decimal.'),
  read:L('Pierwsza kulka od lewej jest warta 1. Oblicz w zapisie dziesiętnym, ile wart jest cały układ.','A marble in the first tube is worth 1. Find the decimal value of the whole layout.'),
  weight:L('Ile jest warta jedna kulka w trzeciej rurce? Ile jest wart cały układ? Podaj wartości dziesiętne.','What is one marble in the third tube worth? What is the total? Give both values in decimal.'),
  change:instructionFor(5)[1],
  add:L('Dodaj jedną kulkę do pierwszej rurki. Wpisz końcowe liczby kulek od lewej, także zera.','Add one marble to the first tube. Enter the final counts from left to right, including zeros.')+(q.expected.length>q.before.length?L(' Ostatnia rurka jest teraz pusta.',' The last tube is currently empty.'):''),
  batch:L('Ile co najmniej kulek trzeba dodać do pierwszej rurki, żeby nastąpiło przeniesienie z drugiej do trzeciej?','What is the smallest number of marbles you need to add on the left for a carry from the second tube into the third?')
 };
 const prefix=q.ex.text?.[language]||q.ex.text?.pl||q.ex.text?.en||'';
 return [lab,(prefix?'<b>'+safe(prefix)+'</b> ':'')+prompts[q.op]];
}
function practiceReason(q){
 const {caps,before,n,after,op}=q,[a,b=a]=caps,third=a*b;
 const sum=(ar,ds)=>{
   let w=1,terms=[];ds.forEach((v,i)=>{if(v)terms.push(v+' × '+w);w*=ar[Math.min(i,ar.length-1)]});return (terms.join(' + ')||'0')
 };
 if(op==='encode'||op==='convert'){
   const dest=op==='convert'?q.switched:caps;
   const facts=op==='convert'?sub(n.toString(a).toUpperCase(),a)+' = '+n+' = '+sub(n.toString(dest[0]).toUpperCase(),dest[0])+'. ':'';
   return facts+L('Dziel przez próg pierwszej rurki, potem dziel iloraz przez próg następnej. Kolejne reszty to stosy od lewej. ','Divide by the first capacity, then divide the quotient by the next capacity. Remainders give the counts from left to right. ')+sum(dest,q.expected)+' = '+n+'.'
 }
 if(op==='take'){
    const j=before.findIndex(Boolean);
    const msg=j>0?L('Rozmień jedną kulkę z rurki ','Break down one marble from tube ')+(j+1)+L('. W każdej pustej rurce po lewej zostaje o jedną kulkę mniej niż wynosi jej próg. ','. In each empty tube to its left, the final count is one below capacity. '):L('Zabierz jedną kulkę z pierwszej rurki. ','Remove one marble from the first tube. ');
    return msg+n+' − 1 = '+after+'. '+sum(caps,q.expected)+' = '+after+'.'
 }
 if(op==='batch')return L('Jedno przeniesienie do trzeciej rurki wymaga ','One carry into tube 3 needs ')+a+' × '+b+' = '+third+L(' jednostek. W dwóch pierwszych rurkach jest ich ',' units. The first two tubes already hold ')+n%third+L('. Brakuje ','. Add ')+third+' − '+n%third+' = '+(after-n)+'.';
 if(op==='weight')return L('Waga trzeciej pozycji wynosi ','The third place is worth ')+a+' × '+b+' = '+third+'. '+sum(caps,before)+' = '+n+'.';
 if(op==='change')return L('Przed zmianą ','Before ')+sum(caps,before)+' = '+n+L('. Po zmianie ','. After ')+sum(q.switched,before)+' = '+after+'.';
 if(op==='read')return L('Pomnóż liczbę kulek przez wagę każdej rurki. ','Multiply each count by its tube’s weight. ')+sum(caps,before)+' = '+n+'. '+(caps.length===1&&a<=36?L('Zapis od prawej ','Reading from the right gives ')+sub(n.toString(a).toUpperCase(),a)+'.':'');
 let w=1,eq=[];
 for(let j=0;j<before.length;j++){
  const t=caps[Math.min(j,caps.length-1)];if(before[j]+1!==t)break;
  eq.push(t+' × '+w+' = '+t*w);w*=t
 }
 return (eq.length?eq.join(L(', potem ', ', then ')):L('Pierwsza rurka nie osiągnęła progu','The first tube is below capacity'))+'. '+L('Od lewej ','From the left ')+numList(q.expected)+'. '+(caps.length===1&&a<=36?sub(n.toString(a).toUpperCase(),a)+' + 1 = '+sub(after.toString(a).toUpperCase(),a):n+' + 1 = '+after)+'.'
}
function selectItem(i){
 stopFrame();bank=joinSets(defaultSet,custom);
 startPractice(i,false);
}
function optionsList(level='',topic='',query=''){
 const cleaned=query.trim().toLowerCase();
 return bank.map((ex,i)=>{
   const num=cardOf(ex);
   if(level!==''&&levelOf(ex)!==+level||topic&&(topic==='time'?!isClock(ex):ex.kind!==topic)||cleaned&&!(num>0&&/^\d+$/.test(cleaned)?num===Number(cleaned):ex.id.toLowerCase().includes(cleaned)))return '';
   const number=num?numCard(num):'•';
   return `<option value="${i}">${number}. ${kindNames()[ex.kind]} · ${numList(ex.thresholds)}${ex.kind==='convert'?L(' na ',' to ')+ex.target:''} · ${ex.id}</option>`
 }).join('')
}
function filterBank(want){
 const list=$('jump');
 list.innerHTML=optionsList($('fLevel').value,$('fTopic').value,$('fNumber').value);
 const size=list.options.length;
 if(want!==undefined&&[...list.options].some(o=>+o.value===want))list.value=String(want);
 $('matches').textContent=size?L('Pasujące zadania','Matching exercises')+' · '+size:L('Brak wyników. Zmień filtr lub numer karty.','No matches. Change the filter or card number.');
 $('openBankItem').disabled=!size;list.disabled=!size;
}
function resetFilter(want){
 for(const id of ['fLevel','fTopic','fNumber'])$(id).value='';
 filterBank(want);
}
function kindHelp(){
 const kind=$('kind').value;
 $('bNewBase').hidden=kind!=='convert';
 $('bHelp').textContent=kind==='convert'?L('Wpisz jedną podstawę początkową i inną docelową od 2 do 36. Wynik musi zmieścić się w pięciu rurkach.','Use distinct initial and target bases from 2 to 36. The result must fit in five tubes.'):kind==='encode'?L('Wprowadź stosy rozwiązania. Licznik obliczy z nich wartość dziesiętną i pokaże uczniowi puste rurki.','Enter the solution stacks. Learners will see the decimal total and empty tubes.'):kind==='take'?L('Co najmniej jedna rurka musi zawierać kulkę.','At least one tube must contain a marble.'):'';
}

function bankPanel(){
 updateDraft();stopFrame();
 const d=$('bankBox');
 d.innerHTML=`<div class="row"><h2 id="bankTitle">${L('Bank ćwiczeń','Exercise bank')} · ${bank.length}</h2><button class="glyph" type="button" data-close aria-label="${t('close')}">${icon('close')}</button></div>
 <div class="stack">
 <div class="bankFilter">
 <label>${L('Nr karty lub ID','Card no. or ID')}<input type="text" id="fNumber" placeholder="01–96" autocomplete="off"></label>
 <label>${L('Poziom','Level')}<select id="fLevel"><option value="">${L('Wszystkie','All')}</option>${[1,2,3,0].map(i=>`<option value="${i}">${levelName(i)}</option>`).join('')}</select></label>
 <label>${L('Temat','Topic')}<select id="fTopic"><option value="">${L('Wszystkie','All')}</option><option value="time">${L('Sekundy, godziny i dni','Seconds, hours and days')}</option>${Object.entries(kindNames()).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
 </div>
 <div class="spread filterReport"><span class="soft" id="matches" role="status"></span>${act('clearFilters',L('Wyczyść filtry','Clear filters'))}</div>
 <label class="stack">${L('Wybierz ćwiczenie','Choose an exercise')}<select id="jump">${optionsList()}</select></label>
 <div class="spread">${act('openTask',L('Otwórz zadanie','Open exercise'),'key primary','id="openBankItem"')}${act('newItem',icon('plus')+L('Dodaj ćwiczenie','Add exercise'),'action')}</div>
 <form id="bankForm" class="stack topline" hidden>
 <label>${L('Rodzaj pytania','Question type')}<select id="kind">${Object.entries(kindNames()).map(([key,l])=>`<option value="${key}">${l}</option>`).join('')}</select></label>
 <div class="answers"><label>${L('Progi od lewej','Capacities from left')}<input type="text" id="bCaps" value="2 3 5" autocomplete="off"></label>
 <label>${L('Kulki od lewej','Marbles from left')}<input id="bNums" type="text" value="1 2 4" autocomplete="off"></label></div>
 <label id="bNewBase" hidden>${L('Nowa podstawa','New base')}<input type="text" inputmode="numeric" id="bTarget" value="4"></label><p class="soft" id="bHelp"></p>
 <p class="soft">${L('Podaj jeden próg dla wszystkich rurek albo 2–4 progi od 2 do 1000, oddzielone spacjami. Ostatni próg się powtarza. Wynik obliczy licznik.','Use a single capacity or 2–4 space-separated capacities from 2 to 1000. The final capacity repeats. The counter calculates the answer.')}</p>
 <label>${L('Dodatkowa treść po polsku (opcjonalna)','Extra Polish text (optional)')}<input type="text" id="bPL" maxlength="400"></label>
 <label>${L('Dodatkowa treść po angielsku (opcjonalna)','Extra English text (optional)')}<input type="text" id="bEN" maxlength="400"></label>
 ${warn()}${submit(L('Dodaj do zbioru','Add to bank'))}</form>
 <div class="cardPaper"><h3>${L('96 kart do druku','96 printable cards')}</h3>
 <p class="soft">${L('Po cztery karty na arkuszu A4. Drukuj w skali 100% i odwracaj po długiej krawędzi. Odpowiedzi są na odwrocie. Karty obejmują zestaw standardowy.','Four cards per A4 sheet. Print at 100% and flip on the long edge. Answers are on the reverse. The cards cover the standard set.')}</p>
 <div class="paperLinks">${['PL','EN'].map(k=>`<a href="./outreach/counter/Counter_96_cards_${k}.pdf" class="offline" download>${icon('download')}${L('Karty','Cards')} ${k} · PDF</a>`).join('')}</div></div>
 <div class="topline stack"><div class="spread">${act('import',L('Dołącz JSON','Import JSON'),'action')}${act('save',icon('download')+L('Pobierz cały zbiór','Export entire bank'),'action')}</div>
 <input id="pick" type="file" accept=".json,application/json" hidden>
 <p class="soft">${L('Nowe ćwiczenia zapisują się w tej przeglądarce. Wyeksportuj zbiór, aby go zachować i przenieść. Import łączy zadania według ID. Powtórzone ID aktualizuje zadanie. Quiz pozostaje bez zmian.','New exercises are saved in this browser. Export the bank to keep a copy or move it. Imports merge by ID. Matching IDs update existing exercises. The quiz stays unchanged.')}</p>
 ${bankFile?`<a href="./outreach/counter/Counter_generator.ipynb" download class="offline">${icon('download')}${L('Generator w Jupyterze','Jupyter generator')}</a>`:''}</div>
 <p id="bankMsg" role="status">${bankDirty?L('Nie udało się odczytać zewnętrznego pliku. Wczytano zestaw wbudowany.','External file unavailable. The built-in set is in use.'):''}</p></div>`;
 resetFilter(practice.i);$('kind').value='add';$('kind').onchange=kindHelp;kindHelp();
 for(const id of ['fLevel','fTopic','fNumber'])$(id).oninput=()=>filterBank();
 $('fNumber').onkeydown=e=>{if(e.key==='Enter'&&$('jump').options.length===1){e.preventDefault();$('openBankItem').click()}};
 const push=(items)=>{
   const previous=practice.q.ex.id;
   custom=joinSets(custom,items);bank=joinSets(defaultSet,custom);
   const saved=saveCustom();
   const k=bank.findIndex(item=>item.id===previous);
   if(practice.end){startRoute()}else if(k>=0){practice.i=k;if(items.some(x=>x.id===previous)){practice.q=practiceItem(bank[k]);practice.end=false;practice.seen=false;practice.demo=-1;practice.help=false;practice.used=false;practice.repeat=done(bank[k]);practice.draft=[];rememberStage();setScene(false)}}
   resetFilter(bank.findIndex(item=>item.id===items[0].id));
   $('bankTitle').textContent=L('Bank ćwiczeń','Exercise bank')+' · '+bank.length;
   $('bankForm').hidden=true;d.querySelector('[data-do=newItem]').hidden=false;paintLesson();
   $('bankMsg').textContent=L('Zaktualizowano zbiór. Wybierz „Otwórz zadanie”.','Bank updated. Choose “Open exercise”.')+(saved?'':L(' Zapis lokalny niedostępny. Pobierz JSON.',' Local storage unavailable. Export the JSON.'));
 };
 d.onclick=e=>{
  const id=e.target.closest('button')?.dataset.do;
  if(id==='clearFilters'){resetFilter(practice.i);return}
  if(id==='openTask'&&$('jump').value!==''){d.close();selectItem(+$('jump').value)}
  if(id==='newItem'){$('bankForm').hidden=false;$('bankForm').querySelector('.err').textContent='';$('bankMsg').textContent='';d.querySelector('[data-do=newItem]').hidden=true;$('kind').focus()}
  if(id==='import')$('pick').click();
  if(id==='save')download('Counter_exercises.json',JSON.stringify({version:1,exercises:bank},null,2)+'\n','application/json')
 };
 $('pick').onchange=async e=>{
  const f=e.target.files[0];if(!f)return;
  try{const items=checkSet(JSON.parse(await f.text()));if(d.open)push(items)}
  catch(err){$('bankMsg').textContent=err instanceof SyntaxError?L('Nieprawidłowy plik JSON.','Invalid JSON file.'):err.message}
  e.target.value=''
 };
 $('bankForm').onsubmit=e=>{
   e.preventDefault();
   const list=id=>$(id).value.trim().split(/[,;\s·]+/).map(x=>/^\d+$/.test(x)?Number(x):NaN);
   try{
    push(checkSet({version:1,exercises:[{id:'ex-'+randomCode(),kind:$('kind').value,target:Number($('bTarget').value),thresholds:list('bCaps'),stacks:list('bNums'),text:{pl:$('bPL').value.trim(),en:$('bEN').value.trim()}}]}));
    $('bPL').value='';$('bEN').value='';
   }catch(err){e.currentTarget.querySelector('.err').textContent=err.message}
 };
 d.showModal()
}

// The experimental stack is separate from q.before, q.expected and the quiz.
const exploring=()=>!!practice?.help&&!practice.seen&&(view==='practice'||view==='guided');
function updateProbe(){
 const box=$('trialTools');
 box.hidden=!exploring();
 if(box.hidden||!$('probeCount'))return;
 const p=practice,q=p.q;
 const origin=p.origin==='empty'||q.op==='encode'?0:p.origin==='other'?q.after:q.n;
 const count=value-BigInt(origin),busy=!!run||playing;
 const occupied=digits(value);
 const forTrial=L('Próba','Trial');
 $('sceneLabel').textContent=forTrial+' · '+(pattern?numList(pattern):baseText(base));
 if($('minusTrial'))$('minusTrial').disabled=busy||value===0n;
 $('probeCount').textContent=(q.op==='take'?L('Zmiana ','Change '):L('Dodano ','Added '))+count+(batch&&batch.left>0n?' / '+(count+batch.left):'');
 $('probeBack').disabled=count===0n&&!busy;
 $('probeOne').disabled=busy;
 $('probeMany').disabled=busy;
 $('probeK').disabled=busy;
 $('probeBack').title=busy?L('Zatrzymaj po ostatniej ukończonej kulce','Stop after the last completed marble'):L('Cofnij ostatnią kulkę','Undo the last marble');
 $('probeBack').innerHTML=icon(busy?'pause':'undo')+L(busy?'Zatrzymaj':'Cofnij',busy?'Stop':'Undo');
 if(!run&&(!batch||batch.left===0n)){
  $('message').textContent=L('W próbie od lewej ','Trial counts from left ')+numList(occupied)+'. '+
    (lastResult?L('Przeniesienia w ostatnim kroku','Carries on the last step')+' · '+lastResult.carries+'.':L('Obserwuj, która rurka zapełni się pierwsza.','Watch which tube fills first.'));
  $('statusIcon').innerHTML=icon('bulb');
 }
}
function drawProbe(){
 const box=$('trialTools');
 box.hidden=!exploring();
 if(box.hidden){box.innerHTML='';return}
 const p=practice,q=p.q;
 const options=[['task',L('Od stanu zadania','Original stacks')],['empty',L('Od zera','From zero')]];
 if(q.op==='encode')options.pop();
 if(q.op==='convert')options.push(['other',L('Nowa podstawa','New base')]);
 if(q.op==='change')options.push(['other',L('Po zamianie','After swap')]);
 box.innerHTML=`<div class="spread">
  <strong>${L('Próbuj na kulkach','Experiment with marbles')}</strong><span id="probeCount" aria-live="polite"></span></div>
  <div class="trialChoices" role="group" aria-label="${L('Początek próby','Starting point')}">${options.map(([k,label])=>act('origin-'+k,label,'',`aria-pressed="${p.origin===k}"`)).join('')}</div>
  <form id="probePlay" novalidate>
  ${q.op==='take'?act('minusTrial','−1','key','id="minusTrial"'):''}
 ${act('one',icon('plus')+L('1 kulka','1 marble'),'key primary','id="probeOne"')}
  <div class="trialBatch"><label class="sr" for="probeK">${L('Liczba kulek w serii','Marbles in a batch')}</label><input id="probeK" type="text" inputmode="numeric" autocomplete="off" maxlength="6" value="${safe(p.amount||'3')}">
  <button type="submit" class="key" id="probeMany">${L('Wsyp serię','Add batch')}</button></div>
  ${act('undoProbe',L('Cofnij','Undo'),'key','id="probeBack"')}</form>
  ${warn()}
  <div class="spread">${act('againProbe',icon('reset')+L('Od początku','Restart trial'),'textbtn')}${act('returnTask',L('Wróć do zadania','Back to task'),'action')}</div>`;
 $('probeK').oninput=e=>{p.amount=e.target.value;box.querySelector('.err').textContent=''};
 $('probeK').onfocus=e=>e.target.select();
 $('probePlay').onsubmit=e=>{
   e.preventDefault();
   const k=natural($('probeK').value);
   if(!k||k<1n){box.querySelector('.err').textContent=L('Wpisz dodatnią liczbę całkowitą.','Enter a positive whole number.');return}
   if(run||playing)return;
   $('probeK').blur();batch={total:k,left:k};playing=true;paused=false;steps=false;countdown=0;begin()
 };
 updateProbe();
}
function beginProbe(origin){
 const p=practice;
 p.help=p.used=true;p.origin=origin;rememberStage();
 setScene(false);
 if(origin==='empty')reset(0);
 if(origin==='other'){
   if(p.q.op==='convert')lessonPlaces=p.q.expected.length;
   const arr=p.q.switched;base=BigInt(arr[0]);pattern=arr.length>1?arr.map(BigInt):null;reset(p.q.after);
 }
 paintLesson();
}
function closeProbe(){
 if(!exploring())return;
 updateDraft();practice.help=false;setScene(false);paintLesson();
 $('solve')?.scrollIntoView({block:'nearest'});
 lesson.querySelector('[data-do="hint"]')?.focus({preventScroll:true});
}
$('trialTools').addEventListener('click',e=>{
 const action=e.target.closest('button')?.dataset.do;
 if(!exploring()||!action)return;
 updateDraft();
 if(action==='returnTask'){closeProbe();return}
 if(action==='one'){if(!run&&!playing){batch=null;begin()}return}
 if(action==='minusTrial'&&!run&&!playing&&value>0n){reset(value-1n);return}
 if(action==='undoProbe'){
  const n=run||playing?value:value+(practice.q.op==='take'&&practice.origin!=='empty'&&value<BigInt(practice.q.n)?1n:-1n);
  reset(n);updateProbe();return
 }
 if(action==='againProbe'||action.startsWith('origin-')){
  beginProbe(action==='againProbe'?practice.origin:action.slice(7))
 }
});
function probeText(q){
 const focus=q.op==='take'?L('Naciśnij −1 i sprawdź, które rurki zmieniły się jednocześnie.','Press −1 to see which counts change together.'):
  q.op==='encode'?L('Dodaj kilka kulek i obserwuj moment przeniesienia.','Add a few marbles and watch for a carry.'):
  q.op==='convert'?L('Porównaj oba układy tej samej liczby.','Compare both layouts of the same number.'):
  q.op==='weight'||q.op==='read'?
  L('Spróbuj od zera. Ile jedności potrzeba, aby kulka dotarła do następnej rurki?','Start from zero. How many units will bring a marble to the next tube?'):
  q.op==='change'?L('Porównaj ruch przed zamianą progów i po niej.','Compare the movement before and after the swap.'):
  q.op==='batch'?L('Obserwuj moment, w którym kulka przechodzi do trzeciej rurki.','Watch for the first carry into tube three.'):
  L('Dodaj jedną kulkę. Które rurki się opróżnią?','Add one marble. Which tubes will empty?');
 return `<div class="note probeTip"><b>${L('Układ w zadaniu','Original stacks')} · ${numList(q.before)}</b><p>${focus}</p><p>${hint(q)}</p><p class="soft">${L('Odpowiedź dotyczy układu początkowego.','Answer for the original stacks.')}</p></div>`
}



// Grouping b-ary places into a single digit in base b^k.
const groupPanel=$('grouping');
const pairs=[[2,2],[2,3],[2,4],[3,2],[4,2]];
const G={pair:0,n:27,reverse:false,asked:false,answer:'',evaluation:null,focus:0,frame:0,t:1};
const symbol16=v=>v.toString(16).toUpperCase();
const convert=(v,r)=>v.toString(r).toUpperCase();
function describeGroups(n,index){
 const [b,k]=pairs[index],B=b**k;
 const small=convert(n,b),big=convert(n,B);
 const len=Math.max(2,big.length);
 const groups=Array.from({length:len},(_,j)=>{
   const weight=B**j,d=Math.floor(n/weight)%B;
   const places=Array.from({length:k},(_,i)=>Math.floor(d/b**i)%b);
   return {d,weight,places,small:convert(d,b).padStart(k,'0'),large:symbol16(d)}
 });
 return {b,k,B,small,big,groups}
}
function endGroupFilm(){
 if(G.frame)cancelAnimationFrame(G.frame);
 G.frame=0;G.t=1
}
function pairTitle(idx){
 const [a,k]=pairs[idx];
 return a+' ↔ '+a**k;
}
const groupMark=(v,r)=>`<span class="codeNum" role="img" aria-label="${safe(v)}${L(' w podstawie ',' base ')}${r}">${safe(v)}<sub>${r}</sub></span>`;
function sceneParams(m,g){
 // Inside every block an upper marble is exchanged for b^i unit marbles.
 const smallY=G.reverse?285:98,largeY=G.reverse?23:198;
 const smallPitch=Math.min(34,76/m.b),largePitch=Math.min(24,111/m.B);
 const smallEnd=smallY-(76-m.b*smallPitch)/2;
 const lowTop=largeY+(111-m.B*largePitch)/2;
 const lowEnd=lowTop+m.B*largePitch;
 const x=i=>110+(i-(m.k-1)/2)*(184/m.k);
 const beads=[],mapper=[];
 g.places.forEach((v,i)=>{
   for(let h=0;h<v;h++){
     const source={x:x(i),y:smallEnd-(h+.5)*smallPitch,r:smallPitch*.452,col:i};
     const targets=Array.from({length:m.b**i},(_,h2)=>({x:110,y:lowEnd-(beads.length+h2+.5)*largePitch,r:largePitch*.451,col:i}));
     mapper.push({source,targets});beads.push(...targets)
   }
 });
 return {smallEnd,lowEnd,x,smallPitch,largePitch,mapper}
}
const filmDefs=definitions.replaceAll('id="','id="grp-').replaceAll('url(#','url(#grp-');
function glassTube(x,end,pitch,cap){
 const w=pitch*1.36,top=end-pitch*cap,left=x-w/2;
 let s=rounded(left,top,w,pitch*cap,4,'url(#grp-glass)','stroke="#8aa7bb" stroke-width="1.25"');
 for(let i=1;i<cap;i++)s+=path('M'+(left+2)+' '+(end-i*pitch)+'h'+(w-4),'stroke="#b2c7d5" stroke-dasharray="3 3" stroke-width="1.1"');
 return s+rounded(left-3,top-3,w+6,5,2,'url(#grp-metal)','stroke="#90a6b9" stroke-width="1"')+rounded(left-3,end-1,w+6,6,2,'url(#grp-metal)','stroke="#90a6b9" stroke-width="1"')
}
function bead(o,a=1){
 return `<use href="#grp-orb${o.col}" transform="translate(${o.x} ${o.y}) scale(${o.r/50})" opacity="${a}"/>`
}
function initialFrame(m,g,j){
 const {smallEnd,lowEnd,x,smallPitch,largePitch,mapper}=sceneParams(m,g);
 const label=(x,y,n,col)=>`<text x="${x}" y="${y}" font-family="DM,Arial,sans-serif" fill="${col}" font-size="${String(n).length>2?15:18}" font-weight="700" text-anchor="middle">×${n}</text>`;
 const basePalette='#225447';
 const tubes=g.places.map((_,i)=>glassTube(x(i),smallEnd,smallPitch,m.b)+label(x(i),smallEnd+23,g.weight*m.b**i,colors[i][0])).join('');
 const big=glassTube(110,lowEnd,largePitch,m.B)+label(110,lowEnd+24,g.weight,basePalette);
 const y1=G.reverse?169:145,y2=G.reverse?194:174;
 let rails=g.places.map((_,i)=>path(G.reverse?`M110 ${y1}Q110 ${y1+12} ${x(i)} ${y2}`:`M${x(i)} ${y1-14}Q${x(i)} ${y1+5} 110 ${y2}`,`stroke="${colors[i][0]}" stroke-width="1.7" fill="none" stroke-dasharray="4 5" opacity=".62"`)).join('');
 const from=G.reverse?big:tubes,to=G.reverse?tubes:big;
 return `<svg aria-hidden="true" viewBox="0 0 220 341" class="exchange">${from}${rails}${G.asked?'<rect x="39" y="214" width="142" height="80" fill="#ecf3f0" rx="14"/><text x="110" y="267" text-anchor="middle" fill="#47675d" font-size="37" font-weight="700">?</text>':to}<g id="film${j}"></g></svg>`;
}
function fillFrame(m,g,t){
 const {mapper}=sceneParams(m,g);
 if(!mapper.length)return '';
 let svg='';
 mapper.forEach(({source,targets},i)=>{
   const p=clamp(t*mapper.length-i),u=ease(p);
   const from=G.reverse?targets:[source],to=G.reverse?[source]:targets;
   // The input remains as a reference. Only a value-equivalent copy moves.
   svg+=from.map(o=>bead(o,p>0&&p<1?.3:1)).join('');
   if(G.asked||!p)return;
   if(p===1){svg+=to.map(o=>bead(o)).join('');return}
   targets.forEach((d,h)=>{
    const x0=G.reverse?d:source,x1=G.reverse?source:d;
    const spread=(h-(targets.length-1)/2)*8.5;
    const air={x:mix(x0.x,x1.x,u)+spread*ang(u),y:mix(x0.y,x1.y,u)-18*ang(u),r:mix(x0.r,x1.r,u),col:source.col};
    svg+=bead(air)
   })
 });
 return svg
}
function paintFrames(m,t){
 m.groups.forEach((g,j)=>{
  const layer=$('film'+j);if(layer)layer.innerHTML=fillFrame(m,g,t)
 })
}
function animateGroups(){
 endGroupFilm();const m=describeGroups(G.n,G.pair);
 if(G.asked||reduceMotion.matches||G.n===0){paintFrames(m,1);return}
 const duration=Math.max(1000,...m.groups.map(g=>sceneParams(m,g).mapper.length*830));
 let start;
 function tickFilm(t){
  if(view!=='advanced')return;
  if(start===undefined)start=t;
  G.t=clamp((t-start)/duration);
  paintFrames(m,G.t);
  if(G.t<1)G.frame=requestAnimationFrame(tickFilm);
  else {G.frame=0;const stat=$('filmAnnounce');if(stat)stat.textContent=L('Wymiana zakończona.','Exchange complete.')}
 }
 paintFrames(m,0);G.frame=requestAnimationFrame(tickFilm)
}
function groupColumn(m,g,j){
 const {b,k,B}=m;
 const txt=G.reverse?g.large:g.small,initial=G.reverse?B:b,goal=G.reverse?b:B;
 const symbol=G.asked?'?':G.reverse?g.small:g.large;
 const tip=L('Grupa ','Group ')+(j+1)+L('. Cyfry ','. Digits ')+txt+L(' w podstawie ',' in base ')+initial+(G.asked?'':L(' odpowiadają ',' give ')+symbol+L(' w podstawie ',' in base ')+goal);
 return `<button type="button" class="blockCol" data-group="${j}" aria-label="${tip}" aria-pressed="${j===G.focus}">
 <span class="srcDigit">${groupMark(txt,initial)}</span>${initialFrame(m,g,j)}
 <span class="dstDigit">${groupMark(symbol,goal)}</span></button>`
}
function groupExplanation(m){
 const {b,k,B,groups}=m;
 const g=groups[G.focus],source=G.reverse?g.large:g.small;
 const high=G.reverse?B:b,low=G.reverse?b:B;
 const calc=g.places.map((v,i)=>`<b style="color:${colors[i][0]}">${v} × ${b**i}</b>`).join(' + ');
 const weight=g.weight;
 const text=L('Grupa ','Group ')+(G.focus+1)+L(' · waga ',' · weight ')+g.weight;
 const val=weight*g.d;
 const extra=B===16?L('Cyfry A, B, C, D, E, F oznaczają kolejno 10, 11, 12, 13, 14 i 15.','The digits A, B, C, D, E, F stand for 10, 11, 12, 13, 14 and 15.'):'';
 const local=G.reverse?L('Rozdzielamy kulki na grupy o wagach ','Split these marbles into groups with weights '):L('Wagi kolejnych rurek wewnątrz grupy to ','The place values within this group are ');
 const weights=g.places.map((v,i)=>b**i).join(', ');
 const what=G.reverse?'.':L('. Kolor pokazuje, z której rurki pochodzą kulki na dole.','. Each lower marble keeps the colour of its source tube.');
 return `<div class="exTitle">${text} · ${groupMark(source,high)}${G.asked?'':' = '+groupMark(G.reverse?g.small:g.large,low)}</div>
 <p>${local}${weights}${what}</p>${G.asked?'':`<div class="localMath">${calc} = <strong>${g.d}</strong></div><p>${L('Wartość całej grupy','Total value of this group')} <b>${g.d} × ${weight} = ${val}</b>.</p>`}
 ${extra?`<p class="soft">${extra}</p>`:''}`
}
function groupRule(m){
 const {b,k,B}=m;
 return `<h3>${L('Dlaczego to działa?','Why does it work?')}</h3>
 <p>${L('Każdy krok w prawo na liczniku mnoży wagę przez ','Each step to the right on the counter multiplies the weight by ')}${b}. ${L('Po ','After ')}${k} ${L('krokach mnożnik wynosi ','steps the multiplier is ')}<b>${b}${high(k)} = ${B}</b>. ${L('Dlatego blok ','So a block of ')}${k} ${L('cyfr w podstawie ','digits in base ')}${b} ${L('odpowiada jednej cyfrze w podstawie ','corresponds to one digit in base ')}${B}.</p>
 <p>${L('Jedna grupa reprezentuje wartości od 0 do ','One block covers values from 0 to ')}${B-1}${L('. Jeśli grupa ma już największą wartość, dodanie jedności powoduje przeniesienie do następnej grupy.','. One more marble at the maximum causes a carry into the next block.')}</p>`
}
function groupPanelText(m){
 const {b,B,k,groups,big,small}=m;
 const from=G.reverse?B:b,to=G.reverse?b:B;
 const target=G.reverse?small:big;
 const source=G.reverse?big:small;
 const written=groups.slice().reverse().map(g=>`<span>${G.reverse?g.large:g.small}</span>`).join('');
 const written2=groups.slice().reverse().map(g=>`<span>${G.asked?'?':G.reverse?g.small:g.large}</span>`).join('');
 const ev=G.evaluation;
 const result=G.asked?`<form id="conversionForm" class="stack" novalidate>
 <label for="conversion">${L('Zapisz w podstawie ','Write in base ')}<b>${to}</b></label>
 <input id="conversion" type="text" autocomplete="off" spellcheck="false" maxlength="24" inputmode="${to<=10?'numeric':'text'}" value="${safe(G.answer)}">
 ${warn()}<div class="spread">${submit(L('Sprawdź','Check'))}${act('revealGroup',L('Pokaż na kulkach','Show with marbles'))}</div></form>`:
 `<div class="stack resultArea">
 ${ev?`<p class="${ev.ok?'why':'warm'}" role="status">${ev.ok?L('Zgadza się!','Correct!'):L('Porównaj swój zapis ','Compare your answer ')+safe(ev.text)+L(' z grupami obok.',' with the blocks.')}</p>`:''}
 <div class="equiv">${groupMark(source,from)} = ${groupMark(target,to)} = ${groupMark(G.n,10)}</div>
 <div class="groupActions">${act('predict',L('Sprawdź się','Try a question'),'key primary')}${act('reverse',L('Odwróć kierunek','Reverse'),'key')}</div></div>`;
 return `<div class="groupLayout">
 <section class="card groupVisual">
 <div class="groupBar"><label for="groupN">${L('Liczba dziesiętna','Decimal number')}</label>
 <form id="setGroup" novalidate>
 ${act('subtract','−1','action',G.n===0?'disabled':'')}
 <input id="groupN" type="text" inputmode="numeric" autocomplete="off" maxlength="4" value="${G.n}" aria-describedby="rangeGroup">
 <button class="action" type="submit" aria-label="${L('Ustaw liczbę','Set number')}">${icon('accept')}</button>
 ${act('plus','+1','action',G.n===255?'disabled':'')}</form>
 <span id="rangeGroup" class="soft">0–255</span></div>
 <p role="alert" class="err" id="errGroup"></p>
 <div class="marbleGrid" data-k="${k}" data-total="${groups.length}" style="--groupCount:${groups.length}">
 <svg aria-hidden="true" width="0" height="0" style="position:absolute">${filmDefs}</svg>
 ${groups.map((g,j)=>groupColumn(m,g,j)).join('')}</div>
 <div class="playGroup">${G.asked?L('Najpierw przewidź dolny zapis.','Predict the lower digits first.'):act('playGroup',icon('play')+L('Pokaż wymianę','Show exchange'),'key primary',G.n===0?'disabled':'')}${act('boundary',L('Tuż przed przeniesieniem','Just before a carry'),'action')}<span class="sr" id="filmAnnounce" role="status"></span></div>
 <div class="readGroups"><span>${L('Zapis od prawej rurki','Read from the rightmost tube')}</span><div class="written"><span class="symbolBlock">${written}</span><sub>${from}</sub> = <span class="symbolBlock">${written2}</span><sub>${to}</sub></div></div>
 </section>
 <aside class="card groupAside stack">
 <div class="quizhead"><span class="labelled">${b+high(k)+' = '+B}</span>
 ${title2(G.reverse?L('Jedna cyfra, kilka rurek','One digit, several tubes'):L('Kilka rurek, jedna cyfra','Several tubes, one digit'))}
 <p>${L('Rurki zaczynają się od jedności po lewej. Zapis czytaj od prawej rurki. Wybierz grupę, żeby prześledzić wymianę.','Units are on the left. Read the digits from the rightmost tube. Select a group to inspect the exchange.')}</p></div>
 ${result}
 <div id="groupDetail" aria-live="polite">${groupExplanation(m)}</div>
 <div class="stack ruleGroup">${groupRule(m)}</div>
 </aside></div>
 <details class="card moreGroup"><summary>${L('Kiedy można grupować cyfry bez przeliczania całej liczby?','When can you regroup digits directly?')}</summary>
 ${L(`<p>Jeśli <b>bᵐ = cⁿ</b> dla pewnych dodatnich liczb całkowitych m, n, można wymieniać bloki m cyfr w podstawie b na bloki n cyfr w podstawie c. Wagi kolejnych bloków są wtedy identyczne.</p>
 <p>Na przykład 4³ = 8² = 64. Trzy cyfry czwórkowe odpowiadają dwóm ósemkowym. W obu zapisach 63 to ostatnia liczba przed przeniesieniem do następnego bloku. Mamy 333<sub>4</sub> = 77<sub>8</sub>, a po dodaniu jedności 1000<sub>4</sub> = 100<sub>8</sub>.</p>
 <p>Dla podstaw 2 i 10 taka para dodatnich wykładników nie istnieje. Każda dodatnia potęga 10 ma czynnik 5, a potęga 2 go nie ma. Nadal można przeliczyć każdą liczbę, lecz podział na niezależne bloki o stałej długości już nie wystarcza.</p>
 <p>W zapisie pozycyjnym grupujemy od cyfry jedności, czyli od prawego końca liczby całkowitej. Zera dopisane na początku uzupełniają blok i zachowują wartość. W samym liczniku kolejność rurek jest odwrotna.</p>`,
 `<p>If <b>bᵐ = cⁿ</b> for positive integers m and n, blocks of m digits in base b can be exchanged for blocks of n digits in base c. Successive blocks then have identical weights.</p>
 <p>For example, 4³ = 8² = 64. Three base-four digits correspond to two octal digits. Both blocks carry after 63. We have 333<sub>4</sub> = 77<sub>8</sub>, and adding one gives 1000<sub>4</sub> = 100<sub>8</sub>.</p>
 <p>Bases 2 and 10 have no such pair of positive exponents. Every positive power of 10 has a factor of 5 and powers of 2 do not. Conversion is still possible, but independent fixed-length blocks do not suffice.</p>
 <p>Start grouping an integer at its rightmost digit, the units. Add leading zeros to complete the block without changing the value. The order of the tubes in this counter is reversed.</p>`)}
 </details>`
}


function paintGroups(motion=false){
 const more=groupPanel.querySelector('.moreGroup')?.open;
 endGroupFilm();
 const m=describeGroups(G.n,G.pair);
 G.focus=Math.min(G.focus,m.groups.length-1);
 groupPanel.innerHTML=`<div class="groupHeading"><div><span class="labelled">${L('Wersja zaawansowana','Advanced')}</span><h2 tabindex="-1">${L('Grupowanie cyfr','Grouping digits')}</h2></div>
 <div class="groupsPicker" role="group" aria-label="${L('Wybór podstaw','Choose bases')}">${pairs.map((a,i)=>`<button type="button" aria-pressed="${i===G.pair}" data-pair="${i}">${pairTitle(i)}</button>`).join('')}</div></div>`+groupPanelText(m);
 if(more)groupPanel.querySelector('.moreGroup').open=true;
 paintFrames(m,1);
 if(motion)animateGroups();
 $('setGroup').onsubmit=e=>{
   e.preventDefault();const n=natural($('groupN').value);
   if(n===null||n>255n){$('errGroup').textContent=L('Wpisz liczbę całkowitą od 0 do 255.','Enter an integer from 0 to 255.');return}
   setGroupNumber(Number(n))
 };
 if(G.asked){
  $('conversion').oninput=e=>{G.answer=e.target.value};
  $('conversionForm').onsubmit=e=>{
    e.preventDefault();
    const target=G.reverse?m.b:m.B;
    const input=$('conversion').value.trim().toUpperCase().replace(/\s/g,'');
    if(!input||![...input].every(d=>'0123456789ABCDEF'.slice(0,target).includes(d))){
      $('conversionForm').querySelector('.err').textContent=L('Dozwolone cyfry w tej podstawie to ','Use only these digits in this base ')+[...'0123456789ABCDEF'.slice(0,target)].join(', ')+'.';return
    }
    const ok=input.replace(/^0+(?=.)/,'')===convert(G.n,target);
    G.evaluation={ok,text:input};G.asked=false;G.answer='';paintGroups(true)
   };
 }
}
function setGroupNumber(n){
 const before=G.n;G.n=Math.max(0,Math.min(255,n));G.answer='';G.evaluation=null;
 const m=describeGroups(G.n,G.pair);
 G.focus=0;
 if(before+1===G.n)for(let i=1;i<m.groups.length;i++){if(G.n%m.groups[i].weight===0)G.focus=i}
 paintGroups();
}
groupPanel.addEventListener('click',e=>{
 const btn=e.target.closest('button');
 if(!btn||btn.disabled)return;
 const {group,pair,do:task}=btn.dataset;
 if(group!==undefined){
  G.focus=Number(group);all('[data-group]').forEach(x=>x.setAttribute('aria-pressed',x===btn));
  $('groupDetail').innerHTML=groupExplanation(describeGroups(G.n,G.pair));return;
 }
 if(pair!==undefined){
  G.pair=Number(pair);G.focus=0;G.evaluation=null;G.answer='';paintGroups();
  groupPanel.querySelector('[data-pair="'+pair+'"]').focus({preventScroll:true});return
 }
 const m=describeGroups(G.n,G.pair);
 if(task==='playGroup'){animateGroups();return}
 if(task==='reverse'){G.reverse=!G.reverse;G.evaluation=null;paintGroups(true);return}
 if(task==='plus'||task==='subtract'){setGroupNumber(G.n+(task==='plus'?1:-1));return}
 if(task==='boundary'){setGroupNumber(m.B===16?31:m.B**2-1);return}
 if(task==='predict'){G.asked=true;setGroupNumber(1+((G.n+6+Math.floor(Math.random()*28))%255));$('conversion').focus();return}
 if(task==='revealGroup'){G.asked=false;G.answer='';paintGroups(true)}
});



// The local practice record contains counters and exercise keys, never typed answers.
const storagePrefix='licznik.v2.path.';
const freshProgress=()=>({version:2,log:{},current:null,last:null,round:1});
let slot=1,canSave=true;
const records=new Map();
try{
 const s=localStorage.getItem(storagePrefix+'active');
 if(['0','1','2','3','4'].includes(s))slot=Number(s);
}catch{canSave=false}
function readProgress(s){
 if(records.has(s))return records.get(s);
 let data=freshProgress();
 if(s)try{
  const p=JSON.parse(localStorage.getItem(storagePrefix+s));
  if(p&&p.version===2&&Number.isSafeInteger(p.round)&&p.round>0&&p.log&&typeof p.log==='object'&&!Array.isArray(p.log)){
    for(const k of Object.keys(p.log)){
      const r=p.log[k];
      if(!r||!['ok','assisted','wrong','skipped'].includes(r.last)||!['ok','assisted','wrong','skipped','round'].every(f=>Number.isSafeInteger(r[f])&&r[f]>=0))delete p.log[k];
    }
    data=p
  }
 }catch{canSave=false}
 records.set(s,data);return data
}
let profile=readProgress(slot);
function persist(){
 try{
  if(slot)localStorage.setItem(storagePrefix+slot,JSON.stringify(profile));
  localStorage.setItem(storagePrefix+'active',String(slot));
  canSave=true
 }catch{canSave=false}
}
const signature=ex=>JSON.stringify([ex.id,ex.kind,ex.thresholds,ex.stacks,ex.text?.pl||'',ex.text?.en||'',...(ex.kind==='convert'?[ex.target]:[])]);
const official=new Map(stock.map((ex,i)=>[signature(ex),i+1]));
const cardOf=ex=>official.get(signature(ex))||0;
const levelOf=ex=>Math.ceil(cardOf(ex)/32);
const numCard=n=>String(n).padStart(2,'0');
const levelName=i=>[L('Własne','Custom'),L('Podstawy','Basics'),L('Praktyka','Practice'),L('Wyzwania','Challenges')][i];
const cardTag=ex=>cardOf(ex)?L('Karta ','Card ')+numCard(cardOf(ex)):ex.id;
 const past=ex=>profile.log[signature(ex)];
const done=ex=>past(ex)?.round===profile.round;
const countDone=()=>bank.filter(done).length;
const profileName=i=>i?L('Uczeń ','Learner ')+i:L('Gość','Guest');
const profileButton=()=>act('progress',icon('user')+profileName(slot)+' · '+L('Postępy','Progress'),'textbtn');
const resultNames=()=>({ok:L('Samodzielnie','On your own'),assisted:L('Z pomocą','With help'),wrong:L('Błędnie','Incorrect'),skipped:L('Pominięte','Skipped')});
const saveNotice=()=>!slot?L('Tryb gościa. Postępy znikną po odświeżeniu strony.','Guest mode. Reloading clears your progress.'):!canSave?L('Zapis niedostępny. Postępy zostaną tylko do odświeżenia.','Storage unavailable. Progress lasts until you reload.'):L('Postępy są zapisane w tej przeglądarce.','Progress is saved in this browser.');
function rememberStage(){
 if(view!=='practice'||practice.seen||practice.end)return;
 profile.current={key:signature(practice.q.ex),step:practice.demo,help:!!practice.used,auto:practice.auto};
 persist()
}
function recordPractice(){
 if(view!=='practice')return;
 const p=practice,ex=p.q.ex,k=signature(ex);
 const r=past(ex)||{ok:0,assisted:0,wrong:0,skipped:0};
 const mark=p.skip?'skipped':!p.correct?'wrong':p.used||p.repeat?'assisted':'ok';
 r[mark]++;r.last=mark;r.round=profile.round;r.usedHint=!!p.used;r.repeat=!!p.repeat;
 profile.log[k]=r;profile.last={key:k,kind:ex.kind,mark};profile.current=null;
 persist()
}
function complexity(ex){
 const q=practiceItem(ex);
 let chain=0;
 if(ex.kind==='add')for(let j=0;j<q.before.length&&q.before[j]+1===q.caps[Math.min(j,q.caps.length-1)];j++)chain++;
 return (levelOf(ex)||2)*16+2*chain+Number(ex.thresholds.length>1)*3+Math.log2(Math.max(...ex.thresholds))*.5+q.before.filter(Boolean).length
}
// A round visits each task once. Only an explicit retry can revisit a task in this round.
function suggest(){
 let pool=bank.map((ex,i)=>({ex,i})).filter(({ex})=>!done(ex));
 if(!pool.length)return -1;
 const last=profile.last;
 if(last&&['wrong','assisted'].includes(last.mark)){
   const similar=pool.filter(x=>x.ex.kind===last.kind);
   if(similar.length)return similar.sort((a,b)=>complexity(a.ex)-complexity(b.ex)||a.i-b.i)[0].i
 }
 const rank=ex=>({wrong:0,assisted:1,skipped:2,ok:4})[past(ex)?.last]??3;
 const score=x=>rank(x.ex)*2+(last?.mark==='skipped'&&last.kind===x.ex.kind?12:0);
 return pool.sort((a,b)=>score(a)-score(b)||a.i-b.i)[0].i
}
function startRoute(){
 const cur=profile.current,i=cur?bank.findIndex(ex=>signature(ex)===cur.key):-1;
 if(i>=0){startPractice(i,false,false,cur.auto!==false,[-1,0,1].includes(cur.step)?cur.step:0,!!cur.help);return}
 const j=suggest();
 if(j<0){
  stopFrame();view='practice';display();
  practice={i:0,auto:true,end:true,q:practiceItem(bank[0]),seen:true};
  base=4n;pattern=null;hiddenNumbers=false;reset(16n);paintLesson();toTop(lesson);return
 }
 startPractice(j,false,false,true,0)
}
function followUp(ex){
 const last=profile.last;
 if(last?.mark==='wrong'&&last.kind===ex.kind)return L('Przećwiczmy tę samą zasadę na innym przykładzie.','Let’s try the same rule with a different example.');
 if(last?.mark==='assisted'&&last.kind===ex.kind)return L('Podobne zadanie. Spróbuj teraz samodzielnie.','A similar problem. Try this one on your own.');
 if(past(ex)?.last==='skipped')return L('Wracamy do pominiętego pytania.','Back to a question you skipped.');
 if(past(ex)&&past(ex).last!=='ok')return L('Powtórka z poprzedniej serii.','Review from your last round.');
 return L('Obejrzyj dwa przykłady, a potem przewidź wynik dla innego układu.','Explore two examples, then predict the result for a different layout.')
}
const isClock=ex=>ex?.thresholds?.slice(0,3).join(',')==='60,60,24';
 function sample(q,step){
 if(isClock(q.ex)){
  const caps=[60,60,24,7];
  return {caps,n:step?3599:59,title:step?L('Z minut do godzin','Minutes into hours'):L('Z sekund do minut','Seconds into minutes'),
   line:step?'60 × 60 = 3 600 s':'60 s = 1 min',
   body:step?L('Mamy 59 minut i 59 sekund. Dodana sekunda dopełnia minutę, a ta dopełnia godzinę. Do pełnej doby potrzeba 24 takich godzin.','Start with 59 minutes and 59 seconds. One more second completes a minute, which completes the hour. A day takes 24 such hours.'):L('Od lewej liczymy sekundy, minuty, godziny i dni. Jedna sekunda dopełni pierwszą rurkę. Wszystkie 60 sekund zastąpi jedna minuta.','Read seconds, minutes, hours and days from the left. One more second fills the first tube. One minute replaces all 60 seconds.')};
 }
 const [a,b=a]=q.caps;
 if(q.op==='convert'){
    const n=q.n===6?7:6;
    const c=step?4:2;
    return {caps:[c],n,static:true,title:step?L('Połącz pary cyfr','Group pairs of digits'):L('Odczytaj liczbę','Read the number'),
     line:n+' = '+sub(n.toString(c),c),
     body:step?L('Dwie pozycje dwójkowe odpowiadają jednej czwórkowej, bo 2 × 2 = 4. Wartość liczby została ta sama.','Two binary places equal one base-four place because 2 × 2 = 4. The value stays the same.'):L('Wagi od lewej wynoszą 1, 2 i 4. Zapis czytaj od ostatniej zajętej rurki.','The weights from the left are 1, 2 and 4. Start reading from the last occupied tube.')}
 }
 if(q.op==='take'){
   const c=q.n===4?3:4,n=c-step;
   return {caps:[c],n,static:true,title:step?L('Po odjęciu jedności','After subtracting one'):L('Rozmień kulkę','Break down a marble'),
    line:step?c+' − 1 = '+n:'1 × '+c+' = '+c+' × 1',
    body:step?L('Po rozmienieniu zabieramy jedną niebieską kulkę. W drugiej rurce już nic nie zostaje.','After the exchange, remove one blue marble. The second tube is now empty.'):L('Pierwsza rurka jest pusta. Jedna zielona kulka w drugiej ma taką samą wartość jak pełny stos w pierwszej.','Tube one is empty. One green marble in tube two has the same value as a full stack in tube one.')}
 }
 if(q.op==='encode'){
   const c=a===3?4:3,n=c*2+1;
   return {caps:[c],n:step?n:0,static:true,title:step?L('Ustaw stosy','Build the stacks'):L('Podziel z resztą','Divide with a remainder'),
    line:n+' = 2 × '+c+' + 1',
    body:step?L('Jedna kulka zostaje w pierwszej rurce, a dwie pełne grupy stają się dwiema kulkami w drugiej.','One marble stays in the first tube. Two complete groups become two marbles in the second.'):L('Chcemy ułożyć liczbę ','Build the number ')+n+L('. Podziel ją przez pierwszy próg. W pierwszej rurce zostanie reszta.','. Divide by the first capacity. The remainder stays in tube one.')}
 }
 // Use small, readable thresholds in the models and different inputs in the question.
 if(q.op==='change'){
   const first=a===2&&b===3?[3,4,5]:[2,3,5];
   const caps=step?[first[1],first[0],5]:first;
   const n=1+caps[0]+caps[0]*caps[1];
   return {caps,n,static:true,title:step?L('Po zamianie progów','After the swap'):L('Po jednej kulce','One in each tube'),
     line:'1 + '+caps[0]+' + '+caps[0]*caps[1]+' = '+n,
     body:step?L('Zmieniliśmy kolejność dwóch progów. Druga kulka ma inną wagę. Waga trzeciej pozostaje taka sama, bo iloczyn progów się nie zmienił.','The first two capacities have swapped. The second marble changes value. The third keeps its value because the product is the same.'):L('Zapamiętaj wartość środkowej kulki. Za chwilę zostawimy wszystkie kulki na miejscu i zamienimy pierwsze dwa progi.','Notice the value of the middle marble. We will leave all marbles in place and swap the first two capacities.')}
 }
 const mixed=q.op==='weight'||q.caps.length>1;
 const c=a>6?3:a,d=b>6?4:b;
 let caps=mixed?[c,d,5]:[c];
 if(q.op==='weight'&&c===d)caps=[2,3,5];
 if(q.op==='weight'&&caps[0]*caps[1]===a*b)caps=a*b===6?[3,4,5]:[2,3,5];
 if(!mixed&&[c-1,c,c*c-1,c*c,c+1].includes(q.n))caps=[c===3?4:3];
 if(mixed&&q.op!=='weight'&&[c-1,c*d-1,c*d-2].includes(q.n))caps=c===3?[2,3,5]:[3,4,5];
 if(q.op==='batch'&&[caps[0]*(caps[1]??caps[0])-2,caps[0]*(caps[1]??caps[0])-1].includes(q.n))caps=q.n>6?[2,3,5]:[3,4,5];
 const [x,y=x]=caps,m=x*y;
 let n=x-1,title=L('Pierwsze przeniesienie','The first carry'),line=x+' × 1 = '+x;
 let body=L('Pierwsza rurka jest o jedną kulkę od progu. Kiedy się zapełni, cały stos zastąpi jedna kulka w drugiej rurce.','The first tube needs one more marble. When it fills, a single marble in the next tube replaces the entire stack.');
 if(step&&q.op==='read'){
   n=x;title=L('Dwa kolory, dwie wagi','Two colours, two weights');line='1 × 1 + 1 × '+x+' = '+(x+1);
   body=L('Do zielonej kulki dokładamy jedną niebieską. Są tylko dwie, ale ich wartości są różne. Pomnóż liczbę kulek w każdej rurce przez jej wagę i dodaj wyniki.','Add one blue marble beside the green one. There are only two, but they have different values. Multiply each count by its tube’s weight and add the results.')
 }else if(step){
   n=m-1;line=x+' × '+y+' = '+m;title=L('Dwa przeniesienia','Two carries');
   body=L('Nowa kulka zapełnia pierwszą rurkę. Przeniesienie dopełnia drugą. W trzeciej zostaje jedna kulka warta tyle, ile wynosi iloczyn dwóch pierwszych progów.','One marble fills the first tube. The carry fills the second. The single marble in the third tube is worth the product of the first two capacities.')
 }
 if(q.op==='batch'){
   n=m-(step?1:2);
   title=step?L('Ostatnia kulka','The last marble'):L('Ile jeszcze brakuje?','How many more?');
   line=m+' − '+n+' = '+(m-n);
   body=step?L('Ostatnia kulka wywołuje dwa przeniesienia. Obie pierwsze rurki są teraz puste.','The last marble triggers two carries. The first two tubes are now empty.'):L('Policz wartość w dwóch pierwszych rurkach. Do progu trzeciej brakuje dwóch jedności. Zobacz, co zmieni pierwsza z nich.','Find the total in the first two tubes. Two more units are needed to reach tube three. Watch what the first one does.')
 }
 return {caps,n,title,body,line}
}
function playSample(){
 lessonPlaces=3;
 const p=practice,t=sample(p.q,p.demo);
 base=BigInt(t.caps[0]);pattern=t.caps.length>1?t.caps.map(BigInt):null;
 hiddenNumbers=false;keepLayout=false;steps=false;sceneKey='';
 reset(t.n);if(!t.static)begin(550);
}
function showStep(k){
 updateDraft();practice.help=false;practice.demo=k;rememberStage();
 if(k===-1)setScene(false);else playSample();
 paintLesson();toTop(lesson)
}
function progressBar(){
 const p=practice,ex=p.q.ex;
 return '<div class="spread routeLine">'+profileButton()+act('library',icon('table')+L('Bank ćwiczeń','Exercise bank'),'action')+'</div>'+
 (p.end?'':p.auto?bar(Math.min(bank.length-1,Math.max(0,countDone()-Number(done(ex)))),bank.length,L('Ćwiczenie','Exercise'),cardTag(ex)+' · '+(p.demo>=0?L('Pokaz ','Demo ')+(p.demo+1)+'/2':p.seen?L('Wynik','Result'):L('Pytanie','Question'))):'<div class="labelled">'+levelName(levelOf(ex))+' · '+cardTag(ex)+' · '+ex.id+'</div>')
}
function paintModel(){
 const p=practice,t=sample(p.q,p.demo);
 lesson.innerHTML=progressBar()+title2(t.title)+
  '<div class="modelCaption">'+(t.caps.length>1?L('Progi ','Capacities ')+numList(t.caps):baseText(t.caps[0]))+'</div>'+
  '<p>'+t.body+'</p><div class="note math">'+t.line+'</div>'+
  '<div class="lbuttons">'+primary('nextSample',p.demo?L('Odpowiedz na pytanie','Answer the question'):L('Drugi pokaz','Second demo'))+
  '<div class="spread">'+(t.static?'':act('replaySample',icon('reset')+L('Powtórz pokaz','Replay demo')))+(p.demo?act('firstSample',L('Pierwszy pokaz','First demo')):act('question',L('Od razu do pytania','Go straight to the question')))+'</div></div>'+
  '<p class="soft topline">'+(slot&&canSave?followUp(p.q.ex):saveNotice())+'</p>';
 caption()
}
function totals(exs,roundOnly=false){
 const counts={ok:0,assisted:0,wrong:0,skipped:0};
 for(const ex of exs){
  const r=past(ex);if(!r)continue;
  if(roundOnly){if(done(ex))counts[r.last]++}
  else for(const k in counts)counts[k]+=r[k]
 }
 return counts
}
function tally(exs,roundOnly=false){
 const data=totals(exs,roundOnly);
 return '<div class="tally">'+Object.entries(resultNames()).map(([k,label])=>' <div><b>'+data[k]+'</b><span>'+label+'</span></div>').join('')+'</div>'
}
function paintFinish(){
 lesson.innerHTML=progressBar()+title2(L('Koniec serii','Round complete'))+tally(bank,true)+
 '<p>'+L('To ostatni wynik każdego zadania w tej serii. W kolejnej najpierw wrócimy do zadań, które wymagały pomocy lub zostały pominięte albo rozwiązane błędnie.','These are the last results for each task in this round. The next round prioritizes mistakes, assisted answers and skipped tasks.')+'</p>'+
 primary('newRound',L('Rozpocznij kolejną serię','Start a new round'))+act('backHome',L('Wróć do licznika','Return to counter'),'action');
 $('sceneLabel').textContent=L('Koniec serii','Round complete');
 $('message').textContent=L('W podstawie 4 jedna kulka w trzeciej rurce ma wartość 16.','In base 4, one marble in tube three is worth 16.')
}
function profilePanel(confirmReset=false){
 const box=$('profileBox');
 updateDraft();stopFrame();
 const kinds=kindNames();
 const rows=Object.entries(kinds).map(([k,label])=>{
  const data=bank.filter(x=>x.kind===k);
  if(!data.length)return '';
  const self=data.filter(e=>past(e)?.last==='ok').length;
  return '<li><span>'+label+'</span><b>'+self+' / '+data.length+'</b></li>'
 }).join('');
 const last=profile.last;
 const mark=resultNames()[last?.mark];
 const historyRows=bank.filter(past).map(ex=>{
   const r=past(ex);
   const attempts=r.ok+r.assisted+r.wrong+r.skipped;
   const note=r.usedHint?L('z podpowiedzią','hint used'):r.repeat?L('po powtórce','retry'):'';
   return '<li><div><b>'+cardTag(ex)+'</b> · '+kindNames()[ex.kind]+'<br><span class="soft">'+L('Próby','Attempts')+' · '+attempts+' · '+L('Seria ','Round ')+r.round+'</span></div><div>'+resultNames()[r.last]+(note?'<br><small>'+note+'</small>':'')+'</div></li>'
 }).join('');
 const recent=bank.find(e=>signature(e)===last?.key);
 box.innerHTML=`<div class="stack"><div class="spread"><h2 id="profileTitle">${L('Postępy w ćwiczeniach','Practice progress')}</h2><button class="glyph" type="button" data-close aria-label="${t('close')}">${icon('close')}</button></div>
 <div class="slotTabs" role="group" aria-label="${L('Profil','Profile')}">${[1,2,3,4,0].map(i=>act('switch-'+i,profileName(i),'','aria-pressed="'+(i===slot)+'"')).join('')}</div>
 <p class="soft">${saveNotice()} ${L('Na wspólnym urządzeniu wybierz własny numer. Każdy, kto korzysta z tej przeglądarki, może przełączyć profil.','Choose your own number on a shared device. Anyone using this browser can switch profiles.')}</p>
 <div class="spread"><h3>${L('Wszystkie próby','All attempts')}</h3><span class="soft">${L('Seria ','Round ')+profile.round+' · '+countDone()+' / '+bank.length}</span></div>
 ${tally(bank)}
 ${recent&&mark?'<p>'+L('Ostatnia próba','Last attempt')+' · '+cardTag(recent)+' · '+mark+'</p>':''}
 <h3>${L('Samodzielnie przy ostatniej próbie','Correct unaided on the last attempt')}</h3>
 <ul class="kindTotals">${rows}</ul>
 ${historyRows?'<details><summary>'+L('Ostatni wynik każdego zadania','Last result for each exercise')+'</summary><ul class="kindTotals attempts">'+historyRows+'</ul></details>':''}
 <details><summary>${L('Jak wybieramy kolejne pytanie?','How do we choose the next question?')}</summary><p>${L('Po błędzie lub poprawnej odpowiedzi z pomocą szukamy możliwie prostego zadania tego samego typu. Po pominięciu zmieniamy temat, jeśli się da. Automatycznie pokazujemy każde pytanie raz na serię. Prawidłową odpowiedź po pokazaniu rozwiązania w tej samej serii liczymy jako odpowiedź z pomocą. Kolejna seria daje pierwszeństwo powtórkom. Liczymy tylko zadania obecne w banku.','After an error or assisted success, we look for a simpler task of the same kind. After a skip we change topics when possible. Each task is suggested once per round. A correct retry after seeing the solution in that round counts as assisted. Reviews have priority in the next round. Only tasks in the current bank count.')}</p>
 <p>${L('Zapamiętujemy etap i wyniki ćwiczeń bez treści odpowiedzi. Wyniki quizu i sekcji Grupowanie są oddzielne. Usunięcie danych witryny usuwa lokalny zapis.','Only practice stages and outcomes are saved, without typed answers. The quiz and Grouping are separate. Clearing site data removes local progress.')}</p></details>
 ${confirmReset?'<div class="warm">'+L('Usunąć postępy tylko tego profilu? Bank ćwiczeń pozostanie bez zmian.','Clear only this profile’s progress? The exercise bank will stay intact.')+'</div><div class="spread">'+act('cancelClear',L('Anuluj','Cancel'),'action')+act('doClear',L('Usuń postępy','Delete progress'),'action')+'</div>':'<div class="spread">'+act('resetProfile',L('Wyzeruj ten profil','Reset this profile'))+act('resumePath',L('Wróć do nauki','Resume learning'),'key primary')+'</div>'}
 </div>`;
 box.onclick=e=>{
  const id=e.target.closest('button')?.dataset.do;if(!id)return;
  if(id==='resetProfile'){profilePanel(true);return}
  if(id==='cancelClear'){profilePanel();return}
  if(id==='resumePath'){box.close();return}
  if(id==='doClear'||id.startsWith('switch-')){
    const next=id==='doClear'?slot:Number(id.slice(7));
    if(next===slot&&id!=='doClear')return;
    if(id==='doClear')records.set(slot,freshProgress());
    slot=next;profile=readProgress(slot);persist();
    box.close();startRoute();
  }
 };
 if(!box.open)box.showModal();
}


function relabel(){
 headings();
 if(view==='intro')firstLesson.open();
 if(view==='advanced')paintGroups();
 if(practice){updateDraft();paintLesson()}
 if(view==='test'){
  const opened=all('#exam details').map(d=>d.open);
  const old=Object.fromEntries(all('#exam select,#previousID').filter(s=>s.id).map(s=>[s.id,s.value]));
  grab();paintExam();
  all('#exam details').forEach((d,i)=>d.open=opened[i]);
  Object.entries(old).forEach(([id,v])=>{if($(id))$(id).value=v})
 }
}
return {pauseIntro:()=>{if(view==='intro')firstLesson.leave()},relabel,active:()=>view!=='free',caption,open:navigate,updateProbe,exploring};
})();


translate();
tutor.relabel();
const initialMode = new URLSearchParams(location.search).get("mode");
if(initialMode==="intro"||(!initialMode&&!location.hash))tutor.open("intro");
if(initialMode==="quiz")tutor.open("test");
if(initialMode==="practice")tutor.open("practice");
if(initialMode==="advanced")tutor.open("advanced");
if(location.hash==='#resources' && !tutor.active()){
  $('resources').open=true;
  requestAnimationFrame(()=>$('resources').scrollIntoView());
}
if(location.protocol==='file:')$('returnLink').hidden=true;


