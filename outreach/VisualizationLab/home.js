/* Preserve public bookmarks from the combined viewer, including language. */
'use strict';
function redirectLegacy(){
  const key=location.hash.slice(1);
  let page='', fragment='', params={};
  if(['cars','hard','moves','learn','population','sources'].includes(key)){
    page='games/cars';fragment=key==='cars'?'':key;
  }else if(['bridges','classic','free','sheet','blearn','bdata','bsources','four'].includes(key)||/^board-[4-8]x[4-6]$/.test(key)){
    page='games/four';fragment=key==='four'?'':key;
  }else if(/^(game-)?hanoi(-[234])?$/.test(key)){
    page='games/hanoi';params.disks=key.match(/[234]$/)?.[0]||3;
  }else if(['nim','game-nim'].includes(key))page='games/nim';
  else if(['custom','game-custom'].includes(key))page='games/custom';
  else if(['methods','methods-four','guide','labfiles','experiment','method-pca','method-mapper','method-ball','method-graph'].includes(key)){
    page='methods';
    if(key==='methods-four')params.example='bridges';
    else if(key!=='methods')fragment=key;
  }
  if(!page)return;
  const target=new URL(page+'/index.html',location.href);
  target.search=location.search;target.hash=fragment;
  for(const [k,v] of Object.entries(params))target.searchParams.set(k,v);
  location.replace(target.href);
}
redirectLegacy();
window.addEventListener('hashchange',redirectLegacy);
let english=new URL(location.href).searchParams.get('lang')==='en';
const button=document.getElementById('lang');
function render(){
  const lang=english?'en':'pl';
  document.documentElement.lang=lang;
  button.textContent=english?'PL':'EN';
  button.setAttribute('aria-label',english?'Zmień na polski':'Switch to English');
  for(const el of document.querySelectorAll('[data-t]'))el.textContent=el.dataset.t.split('|')[+english];
  for(const a of document.querySelectorAll('[data-nav]')){
    const u=new URL(a.href);
    u.searchParams.set('lang',lang);a.href=u.href;
  }
}
button.onclick=()=>{
  english=!english;render();
  if(location.protocol!=='file:'){
    const u=new URL(location.href);u.searchParams.set('lang',document.documentElement.lang);
    history.replaceState(null,'',u.href);
  }
};
render();
