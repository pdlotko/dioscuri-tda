/* Shared language, numeric formatting and neighbourhood controls. */
'use strict';
const $=id=>document.getElementById(id),text=(id,s)=>$(id).textContent=s,html=(id,s)=>$(id).innerHTML=s;
let en=new URLSearchParams(location.search).get('lang')==='en';
const T=(a,b)=>en?b:a,fmt=v=>v.toLocaleString(T('pl-PL','en-GB')),perc=(v,d=1)=>(100*v).toFixed(d).replace('.',T(',','.'))+'%',frac=(v,d=2)=>Number(v.toFixed(d)).toString().replace('.',T(',','.'));
const opt=(i,x,val)=>'<option value="'+i+'"'+(i===val?' selected':'')+'>'+x+'</option>';
const choose=(id,data,w,label)=>'<select id="'+id+'" aria-label="'+label+'">'+data.map(([i,x])=>opt(i,x,w)).join('')+'</select>';
const kb=(label,f)=>{const a=document.createElement('button');a.textContent=label;a.onclick=f;return a};
const unsigned=x=>Number.isSafeInteger(x)&&x>=0;
function count(x,pl,enOne,enMany=enOne+'s'){
 let forms=pl.split('|'),k=x===1?0:(x%10>=2&&x%10<=4&&!(x%100>=12&&x%100<=14)?1:2);
 return fmt(x)+' '+T(forms[k],x===1?enOne:enMany)
}
const boards=x=>count(x,'plansza|plansze|plansz','board');
const edges=x=>count(x,'krawędź|krawędzie|krawędzi','edge');
function download(data,name,type='text/csv;charset=utf-8'){
 const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name.endsWith('.ipynb')?name:'Lab_'+name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
// A selection is a mask over immutable adjacency lists. The two canvases share it.
function scopeControl(id,change,maxDepth=8){
 const state={local:false,depth:1,mask:null,size:0,links:0};
 const root=$(id);
 root.className='scope';
 function paint(){
  root.innerHTML='<div class="seg"><button aria-pressed="'+!state.local+'">'+T('Cały graf','Full graph')+'</button><button aria-pressed="'+state.local+'">'+T('Sąsiedztwo','Neighbourhood')+'</button></div>';
  [...root.querySelectorAll('button')].forEach((el,k)=>el.onclick=()=>{
    if(+state.local===k)return;state.local=!!k;paint();change()
  });
  if(!state.local)return;
  const r=document.createElement('div');r.className='radius';
  const move=x=>{state.depth+=x;paint();change()};
  const less=kb('−',()=>move(-1)),more=kb('+',()=>move(1));
  less.disabled=state.depth===0;more.disabled=state.depth===maxDepth;
  less.setAttribute('aria-label',T('Zmniejsz promień','Shrink radius'));more.setAttribute('aria-label',T('Powiększ promień','Grow radius'));
  const info=document.createElement('strong');info.textContent='r = '+state.depth;
  r.append(less,info,more);root.append(r)
 }
 state.paint=paint;
 state.mark=(key,i,N,next)=>{
   if(state.prev===key&&state.i===i&&state.r===(state.local?state.depth:-1))return;
   state.prev=key;state.i=i;state.r=state.local?state.depth:-1;
   state.mask=null;state.size=N;
   if(!state.local)return;
   const mask=new Uint8Array(N);mask[i]=1;
   let q=[i];
   for(let h=0;h<state.depth&&q.length;h++){
     const out=[];for(let u of q)for(let v of next(u))if(!mask[v]){mask[v]=1;out.push(v)}
     q=out
   }
   state.size=mask.reduce((s,x)=>s+x,0);state.mask=mask
 };
 return state
}
function scopeTitle(sc,N){
 return sc.local?T('Podświetlone konfiguracje · ','Highlighted positions · ')+fmt(sc.size)+' / '+fmt(N):T('Wszystkie konfiguracje · ','All positions · ')+fmt(N)
}
const vertices=v=>count(v,'wierzchołek|wierzchołki|wierzchołków','vertex','vertices');
const nodes=v=>count(v,'węzeł|węzły|węzłów','node');

// Pages own their state. The header only changes locale, URL and the active mode.
const LabShell=window.LabShell=(()=>{
  const el=$('labHeader'),page=el?.dataset.page;
  const root=page==='methods'?'../':'../../';
  const names={
    cars:['Autka','Sliding cars'],four:['Cztery w linii','Four in a line'],
    hanoi:['Wieże Hanoi','Towers of Hanoi'],nim:['Nim','Nim'],
    methods:['Metody wizualizacji','Visualisation methods'],custom:['Własna gra','Custom game']
  };
  const labels={play:['Graj','Play'],explore:['Eksploruj','Explore'],learn:['Zrozum','Learn']};
  let active='',opts={},available=[];
  if(!el)return {};
  el.innerHTML=`<div class="wrap labBar">
    <a class="labHome" id="labHome" href="${root}index.html"><svg width="32" height="32" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="10" fill="#113b3a"/><path d="M8 24L13 8L28 14L21 28L13 8M8 24L28 14" stroke="#90cfc1" stroke-width="1.5" fill="none"/><g fill="#bcfde2"><circle cx="8" cy="24" r="3.1"/><circle cx="13" cy="8" r="3.1"/><circle cx="28" cy="14" r="3.1"/></g><circle cx="21" cy="28" r="3.2" fill="#ff9162"/></svg><span>Visualization Lab</span></a>
    <span id="labPage"></span><div class="labModes" id="labModes" role="group"></div>
    <button id="lang" type="button"></button>
  </div>`;
  function reflect(){
    document.documentElement.lang=en?'en':'pl';
    const name=T(...names[page]);text('labPage',name);
    document.title=name+' · Visualization Lab';
    text('lang',T('EN','PL'));
    $('lang').setAttribute('aria-label',T('Switch to English','Zmień na polski'));
    $('labHome').href=root+'index.html?lang='+T('pl','en');
    $('labHome').title=T('Wszystkie gry','All games');
    $('labModes').setAttribute('aria-label',T('Tryb','Mode'));
    for(const b of $('labModes').children){
      b.textContent=T(...labels[b.dataset.mode]);
      b.setAttribute('aria-pressed',String(b.dataset.mode===active))
    }
    el.dataset.mode=active;
  }
  function remember(key,value){
    if(location.protocol==='file:')return;
    try{
      const u=new URL(location.href);
      u.searchParams.set(key,value);
      if(key==='mode')u.searchParams.delete('play');
      history.replaceState(null,'',u.href)
    }catch{}
  }
  function sync(k){
    if(!available.includes(k))return;
    active=k;reflect();remember('mode',k)
  }
  function setMode(k){
    if(!available.includes(k))return;
    sync(k);opts.changeMode?.(k)
  }
  function bind(config={}){
    opts=config;
    available=opts.modes||Object.keys(labels);
    const q=new URLSearchParams(location.search);
    let initial=opts.initial||q.get('mode')||(q.has('play')?(q.get('play')==='1'?'play':'explore'):null);
    if(!available.includes(initial))initial=matchMedia('(max-width:760px)').matches&&available.includes('play')?'play':available.includes('explore')?'explore':available[0];
    const group=$('labModes');group.replaceChildren();
    for(const k of available){
      const b=kb('',()=>setMode(k)); b.type='button'; b.dataset.mode=k; group.append(b)
    }
    group.hidden=available.length<=1;
    $('lang').onclick=()=>{
      en=!en;remember('lang',T('pl','en'));reflect();
      opts.changeLang?.();reflect()
    };
    active=initial;reflect();opts.changeMode?.(active)
  }
  reflect();
  return {bind,sync,setMode,get mode(){return active}}
})();
