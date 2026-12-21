'use strict';
(()=>{
 const root=document.documentElement;
 const $=s=>document.querySelector(s);
 const q=new URLSearchParams(location.search);
 const langButtons=[...document.querySelectorAll('button[data-language]')];
 const deck=$('#choose');
 let lg='pl',pos=0;
 function setLang(value,save=false){
   lg=value==='en'?'en':'pl';root.lang=lg;
   document.title=root.dataset[lg]+' · Dioscuri TDA';
   for(const b of langButtons) b.setAttribute('aria-pressed',String(b.dataset.language===lg));
   for(const e of document.querySelectorAll('[data-name-pl]'))e.setAttribute('aria-label',lg==='en'?e.dataset.nameEn:e.dataset.namePl);
   if(save){
     try{localStorage.setItem('dioscuri-outreach-language',lg)}catch(_){}
     const st=$('#notify');
     st.textContent=lg==='en'?'Language changed to English.':'Wybrano język polski.';
     setUrl();
   }
 }
 function setUrl(){
   const url=new URL(location.href);
   url.searchParams.set('lang',lg);
   if(deck)url.searchParams.set('card',pos+1);
   try{history.replaceState(null,'',url)}catch(_){}
 }
 let initial=q.get('lang');
 if(initial!=='pl'&&initial!=='en'){
   try{initial=localStorage.getItem('dioscuri-outreach-language')}catch(_){}
 }
 setLang(initial||'pl');
 for(const b of langButtons)b.addEventListener('click',()=>setLang(b.dataset.language,true));
 if(deck){
   const all=[...document.querySelectorAll('article.task')];
   const prev=$('#prev'),next=$('#next');
   const show=(v,notify)=>{
     const n=all.length;
     const ix=Number.isInteger(v)&&v>=0&&v<n?v:0;
     const old=all[pos];
     if(pos!==ix)old.querySelector('details').open=false;
     old.hidden=true;pos=ix;all[ix].hidden=false;
     deck.value=String(ix+1);
     prev.setAttribute('aria-disabled',String(ix===0));
     next.setAttribute('aria-disabled',String(ix===n-1));
     if(notify){
       setUrl();
       $('#notify').textContent=all[ix].querySelector('h3 [data-l='+lg+']').textContent+' · '+all[ix].querySelector('.facts [data-l='+lg+']').innerText;
     }
   };
   prev.addEventListener('click',()=>{if(pos>0)show(pos-1,true)});
   next.addEventListener('click',()=>{if(pos+1<all.length)show(pos+1,true)});
   deck.addEventListener('change',()=>show(+deck.value-1,true));
   show(Number(q.get('card'))-1,false);
 }
})();
