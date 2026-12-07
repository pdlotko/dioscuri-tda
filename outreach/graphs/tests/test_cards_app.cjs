/* Card browser language and print contracts.
 * Run: node outreach/graphs/tests/test_cards_app.cjs
 * This small DOM model tests actual handlers and generated SVG, not browser layout.
 * No network or third-party packages are used.
 */
'use strict';
const fs=require('fs');const path=require('path');const vm=require('vm');
const camel=x=>x.replace(/-([a-z])/g,(_,c)=>c.toUpperCase());
class Events {
 constructor(){this.listeners={};}
 addEventListener(type,fn){(this.listeners[type]??=[]).push(fn);}
 removeEventListener(type,fn){this.listeners[type]=(this.listeners[type]||[]).filter(f=>f!==fn);}
 async dispatchEvent(event){event.target??=this;event.currentTarget=this;event.preventDefault??=()=>{};event.stopPropagation??=()=>{};for(const fn of this.listeners[event.type]||[])await fn.call(this,event);return true;}
 click(){return this.dispatchEvent({type:'click',target:this});}
}
class TextNode {constructor(value){this.nodeType=3;this.textContent=String(value);this.parentNode=null;}remove(){this.parentNode?.removeChild(this);}}
function matches(node,selector){
 if(!node||node.nodeType!==1)return false;
 selector=selector.trim();
 const parts=selector.split(/\s+(?![^\[]*\])/);
 if(parts.length>1){let at=node;if(!matches(at,parts.pop()))return false;while(parts.length){const target=parts.pop();at=at.parentNode;while(at&&!matches(at,target))at=at.parentNode;if(!at)return false;}return true;}
 const tag=selector.match(/^[a-zA-Z][\w-]*/);if(tag&&node.tagName!==tag[0].toUpperCase())return false;
 for(const m of selector.matchAll(/#([\w-]+)/g))if(node.id!==m[1])return false;
 for(const m of selector.matchAll(/\.([\w-]+)/g))if(!node.classList.contains(m[1]))return false;
 for(const m of selector.matchAll(/\[([\w-]+)(?:\s*=\s*["']?([^\]"']*)["']?)?\]/g)){if(!node.hasAttribute(m[1]))return false;if(m[2]!==undefined&&node.getAttribute(m[1])!==m[2].trim())return false;}
 return true;
}
function allChildren(node){return node.children.flatMap(n=>[n,...(n.children?allChildren(n):[])]);}
class Element extends Events {
 constructor(tag,doc){super();this.nodeType=1;this.tagName=tag.toUpperCase();this.nodeName=this.tagName;this.ownerDocument=doc;this.children=[];this.parentNode=null;this.attributes={};this.dataset={};this.style={setProperty(k,v){this[k]=v},removeProperty(k){delete this[k]}};this.value='';this.checked=false;this.disabled=false;this.hidden=false;this.open=false;this.width=1000;this.height=1000;this.clientWidth=600;this.clientHeight=600;this.files=[];const self=this;this.classList={contains(c){return self.className.split(/\s+/).includes(c)},add(...cs){self.className=[...new Set([...self.className.split(/\s+/).filter(Boolean),...cs])].join(' ')},remove(...cs){self.className=self.className.split(/\s+/).filter(c=>!cs.includes(c)).join(' ')},toggle(c,force){const add=force===undefined?!this.contains(c):Boolean(force);add?this.add(c):this.remove(c);return add}};}
 get id(){return this.attributes.id||''}set id(v){this.attributes.id=String(v)}
 get className(){return this.attributes.class||''}set className(v){this.attributes.class=String(v)}
 get textContent(){return this.children.map(n=>n.textContent).join('')}set textContent(v){this.replaceChildren(new TextNode(v??''))}
 get valueAsNumber(){return Number(this.value)}set valueAsNumber(v){this.value=String(v)}
 get firstChild(){return this.children[0]||null}get lastChild(){return this.children.at(-1)||null}
 get childNodes(){return this.children}get parentElement(){return this.parentNode}
 get src(){const v=this.getAttribute('src');return v?new URL(v,this.ownerDocument.baseURI).href:''}set src(v){this.setAttribute('src',v)}
 get href(){const v=this.getAttribute('href');return v?new URL(v,this.ownerDocument.baseURI).href:''}set href(v){this.setAttribute('href',v)}
 get innerHTML(){return this.textContent}set innerHTML(value){this.replaceChildren();parseInto(value,this,this.ownerDocument)}
 setAttributeNS(ns,k,v){this.setAttribute(k,v)}
 setAttribute(k,v){v=String(v);this.attributes[k]=v;if(k.startsWith('data-'))this.dataset[camel(k.slice(5))]=v;if(k==='value')this.value=v;if(['checked','disabled','hidden','open','selected'].includes(k))this[k]=true;if(['width','height'].includes(k))this[k]=Number(v);}
 getAttribute(k){if(k.startsWith('data-')&&camel(k.slice(5)) in this.dataset)return String(this.dataset[camel(k.slice(5))]);return Object.hasOwn(this.attributes,k)?this.attributes[k]:null;}
 hasAttribute(k){return this.getAttribute(k)!==null}
 removeAttribute(k){delete this.attributes[k];if(k.startsWith('data-'))delete this.dataset[camel(k.slice(5))];if(['checked','disabled','hidden','open'].includes(k))this[k]=false;}
 appendChild(node){if(node.nodeType===11){for(const child of [...node.children])this.appendChild(child);return node;}node.parentNode?.removeChild(node);this.children.push(node);node.parentNode=this;return node;}
 append(...nodes){for(const n of nodes)this.appendChild(typeof n==='string'?new TextNode(n):n)}
 removeChild(node){const i=this.children.indexOf(node);if(i>=0)this.children.splice(i,1);node.parentNode=null;return node;}
 replaceChildren(...nodes){for(const n of this.children)n.parentNode=null;this.children=[];this.append(...nodes)}
 remove(){this.parentNode?.removeChild(this)}
 after(node){if(!this.parentNode)return;const p=this.parentNode;const i=p.children.indexOf(this);p.children.splice(i+1,0,node);node.parentNode=p;}
 replaceWith(node){if(!this.parentNode)return;const p=this.parentNode;const i=p.children.indexOf(this);p.children.splice(i,1,node);node.parentNode=p;this.parentNode=null;}
 querySelectorAll(selector){const sels=selector.split(',');return allChildren(this).filter(n=>sels.some(s=>matches(n,s)))}
 querySelector(selector){return this.querySelectorAll(selector)[0]||null}
 matches(selector){return matches(this,selector)}
 closest(selector){let n=this;while(n){if(matches(n,selector))return n;n=n.parentNode}return null}
 getBoundingClientRect(){return {x:0,y:0,left:0,top:0,right:this.clientWidth,bottom:this.clientHeight,width:this.clientWidth,height:this.clientHeight}}
 scrollIntoView(){}focus(){}setCustomValidity(v){this.validationMessage=v}reportValidity(){return !this.validationMessage}
 getContext(){if(!this.context)this.context=new Proxy({canvas:this,measureText:s=>({width:String(s).length*8}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})}, {get(obj,key){if(key in obj)return obj[key];return (...args)=>{}},set(obj,key,v){obj[key]=v;return true}});return this.context}
 toBlob(callback,type){callback(new Blob(['fake-image'],{type:type||'image/png'}))}
 toDataURL(){return 'data:image/png;base64,AA=='}
}
function parseInto(html,parent,doc){
 const stack=[parent];const voids=new Set(['AREA','BASE','BR','COL','EMBED','HR','IMG','INPUT','LINK','META','PARAM','SOURCE','TRACK','WBR']);
 for(const token of html.matchAll(/<!--[\s\S]*?-->|<![^>]*>|<\/?[A-Za-z][^>]*>|[^<]+/g)){
  const s=token[0];if(s.startsWith('<!'))continue;
  if(s.startsWith('</')){const name=s.match(/^<\/([^\s>]+)/)[1].toUpperCase();for(let i=stack.length-1;i>0;i--)if(stack[i].tagName===name){stack.length=i;break;}continue;}
  if(s.startsWith('<')){const m=s.match(/^<([^\s/>]+)([\s\S]*?)\/?\s*>$/);if(!m)continue;const node=doc.createElement(m[1]);for(const a of m[2].matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g))node.setAttribute(a[1],a[2]??a[3]??a[4]??'');stack.at(-1).appendChild(node);if(!voids.has(node.tagName)&&!s.endsWith('/>'))stack.push(node);}
  else stack.at(-1).appendChild(new TextNode(s));
 }
}
class Document extends Events {
 constructor(html='',url='https://example.test/'){super();this.nodeType=9;this.children=[];this.baseURI=url;this.readyState='complete';this.hidden=false;this.currentScript=null;parseInto(html,this,this);this.documentElement=this.querySelector('html')||this.createElement('html');if(!this.documentElement.parentNode)this.appendChild(this.documentElement);this.head=this.querySelector('head')||this.createElement('head');if(!this.head.parentNode)this.documentElement.appendChild(this.head);this.body=this.querySelector('body')||this.createElement('body');if(!this.body.parentNode)this.documentElement.appendChild(this.body);}
 createElement(tag){return new Element(tag,this)}createElementNS(ns,tag){return this.createElement(tag)}createTextNode(text){return new TextNode(text)}
 createDocumentFragment(){const n=new Element('fragment',this);n.nodeType=11;return n;}
 appendChild(node){this.children.push(node);node.parentNode=this;return node}removeChild(node){this.children=this.children.filter(n=>n!==node);node.parentNode=null;return node;}
 querySelectorAll(selector){const sels=selector.split(',');return allChildren(this).filter(n=>sels.some(s=>matches(n,s)))}querySelector(selector){return this.querySelectorAll(selector)[0]||null}getElementById(id){return allChildren(this).find(n=>n.id===id)||null}
}
function createHarness({root,html,page='index.html',url}={}){
 const base=url||'https://example.test/'+page;const document=new Document(html??fs.readFileSync(path.join(root,page),'utf8'),base);
 const errors=[],logs=[],requests=[],frames=new Map(),timers=new Map(),storage=new Map();let frameId=0,timerId=0,now=0;
 const events=new Events();const context={document,URL,URLSearchParams,Blob,TextEncoder,TextDecoder,Intl,Math,JSON,Number,String,Boolean,Array,Object,Map,Set,RegExp,Date,Promise,Error,TypeError,RangeError,SyntaxError,Uint8Array,performance:{now:()=>now},location:new URL(base),navigator:{language:'pl-PL'},innerWidth:1000,devicePixelRatio:1,console:{log:(...x)=>logs.push(x),error:(...x)=>errors.push(x),warn:(...x)=>logs.push(x)},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)},sessionStorage:{getItem:k=>storage.get('session:'+k)??null,setItem:(k,v)=>storage.set('session:'+k,String(v)),removeItem:k=>storage.delete('session:'+k)},requestAnimationFrame:fn=>{frames.set(++frameId,fn);return frameId},cancelAnimationFrame:id=>frames.delete(id),setTimeout:(fn,delay)=>{timers.set(++timerId,{fn,delay});return timerId},clearTimeout:id=>timers.delete(id),setInterval:()=>0,clearInterval:()=>{},addEventListener:events.addEventListener.bind(events),removeEventListener:events.removeEventListener.bind(events),dispatchEvent:events.dispatchEvent.bind(events),ResizeObserver:class{constructor(fn){this.fn=fn}observe(){}disconnect(){}},Event:class{constructor(type,options={}){this.type=type;Object.assign(this,options)}},CustomEvent:class{constructor(type,options={}){this.type=type;Object.assign(this,options)}},DOMParser:class{parseFromString(source){return new Document(source,base)}},getComputedStyle:()=>({getPropertyValue:()=>''}),fetch:async input=>{const target=new URL(String(input),base);requests.push(target.href);const file=path.resolve(root,'.'+decodeURIComponent(target.pathname));if(target.origin!==new URL(base).origin||!(file===path.resolve(root)||file.startsWith(path.resolve(root)+path.sep)))throw new Error('Rejected fetch path');try{const data=fs.readFileSync(file,'utf8');return{ok:true,status:200,url:target.href,text:async()=>data,json:async()=>JSON.parse(data)}}catch(error){return{ok:false,status:404,text:async()=>'',json:async()=>{throw error}}}},confirm:()=>true,alert:()=>{}};
 context.window=context;context.self=context;context.globalThis=context;document.defaultView=context;const sandbox=vm.createContext(context);
 async function runScript(file){const absolute=path.resolve(root,file);const script=document.createElement('script');script.src=new URL(file,base).href;document.currentScript=script;const result=vm.runInContext(fs.readFileSync(absolute,'utf8'),sandbox,{filename:absolute});document.currentScript=null;if(result&&typeof result.then==='function')await result;await Promise.resolve();return result;}
 async function runScripts(){for(const el of document.querySelectorAll('script[src]')){const file=new URL(el.src,base).pathname.slice(1);await runScript(file);}}
 async function flushFrames(limit=100){for(let i=0;i<limit&&frames.size;i++){const pending=[...frames];frames.clear();now+=16;for(const [,fn]of pending)await fn(now);}return frames.size;}
 async function trigger(id,type='click',props={}){const el=document.getElementById(id);if(!el)throw new Error('Missing element '+id);await el.dispatchEvent({type,target:el,...props});await Promise.resolve();}
 return {context,sandbox,document,errors,logs,requests,frames,timers,storage,runScript,runScripts,flushFrames,trigger};
}

const assert = require('node:assert/strict');
const ROOT = path.resolve(__dirname, '..');
const DECK = JSON.parse(fs.readFileSync(path.join(ROOT, 'graphs.json'), 'utf8'));
const PLAIN = value => JSON.parse(JSON.stringify(value));
const LANGUAGE_KEY = 'pawel-dlotko-graphs-language';
const tests = [];
function test(name, fn) { tests.push({name, fn}); }
async function harness({lang, stored, storageBlocked = false} = {}) {
  const h = createHarness({root: ROOT, page: 'cards.html', url: 'https://example.test/cards.html' + (lang ? '?lang=' + lang : '')});
  if (stored) h.storage.set(LANGUAGE_KEY, stored);
  if (storageBlocked) h.context.localStorage = {getItem() { throw new Error('Blocked'); }, setItem() { throw new Error('Blocked'); }};
  h.context.print = () => { h.printCalls = (h.printCalls || 0) + 1; };
  h.document.getElementById('printScope').value = 'all';
  h.document.getElementById('printMode').value = 'duplex';
  await h.runScript('cards-app.js');
  for (let i = 0; i < 10; i++) await Promise.resolve();
  h.api = h.context.GraphCards;
  assert.equal(h.api.getState().card_count, 60);
  return h;
}
function visibleText(h) { return h.document.querySelector('main').textContent; }
function vectors(h) {
  const kinds = new Set(['SVG', 'RECT', 'LINE', 'CIRCLE', 'IMAGE']);
  const geometry = attributes => Object.fromEntries(Object.entries(attributes).filter(([name]) => name !== 'aria-label'));
  const walk = element => element.children.flatMap(child => child.nodeType === 1 ? [
    ...(kinds.has(child.tagName) ? [{tag: child.tagName, attributes: geometry(child.attributes)}] : []),
    ...walk(child)
  ] : []);
  return walk(h.document.getElementById('printRoot'));
}

test('English URL loads all cards, translates static and dynamic UI, and sets accessible labels', async () => {
  const h = await harness({lang: 'en'});
  assert.equal(h.document.documentElement.getAttribute('lang'), 'en');
  assert.equal(h.document.title, 'Game of Graphs — cards');
  assert.equal(h.document.getElementById('lang-en').getAttribute('aria-pressed'), 'true');
  assert.equal(h.document.getElementById('lang-pl').getAttribute('aria-pressed'), 'false');
  assert.equal(h.document.getElementById('deckTitle').textContent, 'Game of Graphs — 60 cards with cycles');
  assert.equal(h.document.getElementById('fileInput').getAttribute('aria-label'), 'JSON file containing a card deck');
  assert.equal(h.document.getElementById('previous').getAttribute('aria-label'), 'Previous card');
  assert.equal(h.document.getElementById('search').getAttribute('placeholder'), 'Card number or number of points');
  assert.match(h.document.getElementById('status').textContent, /^Loaded 60 cards/);
  assert.match(h.document.getElementById('cardPreview').textContent, /Build a graph/);
  assert.match(h.document.querySelector('[data-game-link]').getAttribute('href'), /Game_of_Graphs\.html\?lang=en$/);
  assert.doesNotMatch(visibleText(h).replaceAll('Paweł Dłotko', ''), /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/);
});

test('Switching language preserves card, reverse side, selection, search and print settings', async () => {
  const h = await harness({lang: 'pl'});
  h.api.showCard(29); h.api.flip();
  const first = h.document.getElementById('cardList').querySelector('input');
  first.checked = false; await first.dispatchEvent({type: 'change'});
  h.document.getElementById('search').value = '9 vertices';
  await h.trigger('search', 'input');
  h.document.getElementById('printScope').value = 'selected';
  h.document.getElementById('printMode').value = 'backs';
  h.api.buildPrint([DECK.cards[29].id], 'duplex');
  const before = PLAIN(h.api.getState());
  await h.trigger('lang-en');
  const after = PLAIN(h.api.getState());
  assert.equal(after.language, 'en'); delete after.language; delete before.language;
  assert.deepEqual(after, before);
  assert.equal(h.document.getElementById('search').value, '9 vertices');
  assert.equal(h.document.getElementById('printScope').value, 'selected');
  assert.equal(h.document.getElementById('printMode').value, 'backs');
  assert.equal(h.document.getElementById('cardList').querySelectorAll('.card-row').length, 1);
  assert.match(h.document.getElementById('cardPreview').textContent, /Solutions: 2/);
  assert.equal(h.document.getElementById('cardPreview').querySelectorAll('.graph-figure').length, 2);
  assert.equal(h.storage.get(LANGUAGE_KEY), 'en');
  await h.trigger('lang-pl');
  assert.equal(h.api.getState().index, 29); assert.equal(h.api.getState().back, true);
  assert.match(h.document.getElementById('cardPreview').textContent, /Rozwiązania: 2/);
});

test('Stored preference is used, URL has precedence, and blocked storage does not prevent loading', async () => {
  assert.equal((await harness({stored: 'en'})).api.getState().language, 'en');
  assert.equal((await harness({stored: 'en', lang: 'pl'})).api.getState().language, 'pl');
  const h = await harness({storageBlocked: true, lang: 'en'});
  await h.trigger('lang-pl');
  assert.equal(h.api.getState().language, 'pl');
});

test('PL and EN print plans retain all 60 cards, 61 solutions, A4 cuts and mirrored backs', async () => {
  const h = await harness({lang: 'pl'});
  const planPL = PLAIN(h.api.buildPrint('all', 'duplex'));
  const geometryPL = vectors(h);
  const originalIDs = DECK.cards.map(card => card.id);
  assert.equal(planPL.length, 30);
  assert.deepEqual(planPL.filter(p => p.side === 'front').flatMap(p => p.slots.map(s => s.card_id)), originalIDs);
  assert.equal(planPL.filter(p => p.side === 'back').flatMap(p => p.slots).reduce((n, slot) => n + slot.solution_count, 0), 61);
  for (let i = 0; i < 30; i += 2) {
    const ids = planPL[i].slots.map(s => s.card_id);
    assert.deepEqual(planPL[i + 1].slots.map(s => s.card_id), [ids[1], ids[0], ids[3], ids[2]]);
  }
  await h.trigger('lang-en');
  assert.deepEqual(PLAIN(h.api.getState().print_plan), planPL);
  assert.deepEqual(vectors(h), geometryPL);
  assert.match(h.document.getElementById('printRoot').textContent, /Build a graph/);
  assert.doesNotMatch(h.document.getElementById('printRoot').textContent.replaceAll('Paweł Dłotko', ''), /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/);
  assert.equal(h.document.getElementById('printRoot').querySelectorAll('.cut-lines').length, 30);
});

test('Partly filled English print sheets include translated instruction cards', async () => {
  const h = await harness({lang: 'en'});
  const plan = h.api.buildPrint([DECK.cards[0].id], 'duplex');
  assert.equal(plan.length, 2);
  assert.equal(plan[0].slots.filter(s => s.kind === 'instruction').length, 3);
  const text = h.document.getElementById('printRoot').textContent;
  assert.match(text, /How to play/); assert.match(text, /How to count trails/);
  assert.match(text, /Use each edge at most once/); assert.match(text, /endpoints must be different/);
  assert.doesNotMatch(text.replaceAll('Paweł Dłotko', ''), /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/);
});

test('Validation errors switch language without replacing an already loaded deck', async () => {
  const h = await harness({lang: 'pl'});
  h.api.showCard(29); h.api.flip();
  const invalid = PLAIN(DECK); invalid.cards[0].solutions[0].edges[0] = [0, 0];
  const data = JSON.stringify(invalid);
  h.document.getElementById('fileInput').files = [{name: 'bad.json', size: data.length, text: async () => data}];
  await h.trigger('fileInput', 'change');
  assert.match(h.document.getElementById('status').textContent, /pętle są niedozwolone/);
  await h.trigger('lang-en');
  assert.match(h.document.getElementById('status').textContent, /Card 1, Solution 1: self-loops are not allowed/);
  assert.equal(h.api.getState().index, 29); assert.equal(h.api.getState().back, true);
  assert.equal(h.api.getState().card_count, 60);
  assert.doesNotMatch(h.document.getElementById('status').textContent, /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/);
});

test('Malformed JSON and print-selection errors are actionable in English', async () => {
  const h = await harness({lang: 'en'});
  h.document.getElementById('fileInput').files = [{name: 'bad.json', size: 2, text: async () => '{!'}];
  await h.trigger('fileInput', 'change');
  assert.match(h.document.getElementById('status').textContent, /file is not valid JSON/);
  await h.trigger('selectNone'); h.document.getElementById('printScope').value = 'selected';
  await h.trigger('printButton');
  assert.match(h.document.getElementById('status').textContent, /Select at least one card/);
  assert.equal(h.printCalls || 0, 0);
});

test('The print action waits for card fonts and rebuilds using the selected language', async () => {
  const h = await harness({lang: 'en'});
  let releaseFonts; h.document.fonts = {ready: new Promise(resolve => { releaseFonts = resolve; })};
  h.document.getElementById('printScope').value = 'current';
  const pending = h.trigger('printButton'); await Promise.resolve();
  assert.equal(h.frames.size, 0);
  releaseFonts(); await pending; await h.flushFrames();
  assert.equal(h.printCalls, 1);
  assert.equal(h.api.getState().print_plan.length, 2);
  assert.match(h.document.getElementById('status').textContent, /Prepared 2 A4 pages/);
  assert.match(h.document.getElementById('printRoot').textContent, /How to play/);
});

test('A custom deck title is retained as author-supplied content', async () => {
  const h = await harness({lang: 'en'});
  const custom = PLAIN(DECK); custom.title = 'My workshop';
  h.api.loadDeck(custom, 'workshop.json');
  assert.equal(h.document.getElementById('deckTitle').textContent, 'My workshop');
  await h.trigger('lang-pl');
  assert.equal(h.document.getElementById('deckTitle').textContent, 'My workshop');
});

(async () => {
  let failed = 0;
  for (const {name, fn} of tests) {
    try { await fn(); console.log('PASS ' + name); }
    catch (error) { failed++; console.error('FAIL ' + name); console.error(error.stack || error); }
  }
  console.log((tests.length - failed) + '/' + tests.length + ' card browser tests passed (mock DOM; not browser rendering).');
  if (failed) process.exitCode = 1;
})();
