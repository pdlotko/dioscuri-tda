(function (root, factory) {
  'use strict';
  const core=root.RamseyCore || (typeof module==='object' && module.exports ? require('./core.js') : null);
  const api=factory(core);
  root.RamseyConfig=api;
  if(typeof module==='object' && module.exports) module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this,function (Core) {
  'use strict';
  if(!Core) throw new Error('RamseyCore must be loaded before RamseyConfig.');
  const MAX_BYTES=1024*1024;
  const VERSION='ramsey-lab/v1';
  const SLUG=/^[a-z][a-z0-9_-]{0,63}$/;
  const own=function (obj,key) {return Object.prototype.hasOwnProperty.call(obj,key);};
  const ROOT_KEYS=['schema','id','title','description','tasks','metadata'];
  const TASK_KEYS=['id','title','description','mode','target','difficulty','n','boardEdges','edges','moves','settings','metadata'];
  const SETTINGS_KEYS=['opponent','humanColor','aiLevel'];
  const DEFAULT_SETTINGS=Object.freeze({opponent:'local',humanColor:'red',aiLevel:2});

  function fail(code,path,message) {
    const error=new Error(message);
    error.name='RamseyConfigError';error.code=code;error.path=path;
    throw error;
  }
  function at(path,key) {return path+'/'+String(key).replace(/~/g,'~0').replace(/\//g,'~1');}
  function utf8Bytes(text) {
    let bytes=0;
    for(let i=0;i<text.length;i++){
      const code=text.charCodeAt(i);
      if(code<0x80)bytes++;
      else if(code<0x800)bytes+=2;
      else if(code>=0xd800 && code<=0xdbff && i+1<text.length && text.charCodeAt(i+1)>=0xdc00 && text.charCodeAt(i+1)<=0xdfff){bytes+=4;i++;}
      else bytes+=3;
    }
    return bytes;
  }
  function object(value) {return value!==null && typeof value==='object' && !Array.isArray(value);}
  function define(target,key,value) {Object.defineProperty(target,key,{value:value,enumerable:true,writable:true,configurable:true});}

  // Clone only genuine JSON data. An iterative walk avoids recursion limits,
  // never invokes getters/toJSON, and keeps metadata keys such as __proto__
  // inert. Metadata is copied as data; only documented activity flags affect the UI.
  function cloneJSON(input) {
    const holder={};
    const ancestors=new Set();
    const stack=[{value:input,target:holder,key:'value',path:''}];
    let bytes=0;
    function addBytes(amount,path) {bytes+=amount;if(bytes>MAX_BYTES)fail('TOO_LARGE',path,'A challenge pack must be at most 1 MiB of UTF-8 JSON.');}
    while(stack.length){
      const frame=stack.pop();
      if(frame.exit){ancestors.delete(frame.value);continue;}
      const value=frame.value,type=typeof value;
      if(value===null || type==='string' || type==='boolean' || type==='number'){
        if(type==='number' && !Number.isFinite(value))fail('INVALID_JSON_VALUE',frame.path,'JSON numbers must be finite.');
        addBytes(utf8Bytes(JSON.stringify(value)),frame.path);
        define(frame.target,frame.key,Object.is(value,-0)?0:value);
        continue;
      }
      if(type!=='object')fail('INVALID_JSON_VALUE',frame.path,'Only JSON strings, finite numbers, booleans, null, arrays and objects are allowed.');
      const isArray=Array.isArray(value),proto=Object.getPrototypeOf(value);
      if(!isArray && proto!==Object.prototype && proto!==null)fail('INVALID_JSON_VALUE',frame.path,'Only plain JSON objects are allowed.');
      if(ancestors.has(value))fail('INVALID_JSON_VALUE',frame.path,'JSON data must not contain a circular reference.');
      const keys=Reflect.ownKeys(value).filter(function (key) {return !(isArray && key==='length');});
      if(keys.some(function (key) {return typeof key!=='string';}))fail('INVALID_JSON_VALUE',frame.path,'JSON objects cannot have symbol keys.');
      if(isArray && (keys.length!==value.length || keys.some(function (key) {return !/^(0|[1-9][0-9]*)$/.test(key) || Number(key)>=value.length;})))fail('INVALID_JSON_VALUE',frame.path,'JSON arrays must contain consecutive values without additional properties.');
      const copy=isArray?[]:{};
      define(frame.target,frame.key,copy);
      addBytes(2+Math.max(0,keys.length-1),frame.path);
      ancestors.add(value);
      stack.push({exit:true,value:value});
      for(let i=keys.length-1;i>=0;i--){
        const key=keys[i],descriptor=Object.getOwnPropertyDescriptor(value,key),childPath=at(frame.path,key);
        if(!descriptor || !own(descriptor,'value') || !descriptor.enumerable)fail('INVALID_JSON_VALUE',childPath,'JSON properties must be ordinary enumerable data properties.');
        if(!isArray)addBytes(utf8Bytes(JSON.stringify(key))+1,childPath);
        stack.push({value:descriptor.value,target:copy,key:key,path:childPath});
      }
    }
    return holder.value;
  }
  function requireObject(value,path) {if(!object(value))fail('INVALID_TYPE',path,'Expected a JSON object.');}
  function checkKeys(value,allowed,path) {
    for(const key of Object.keys(value))if(!allowed.includes(key))fail('UNKNOWN_KEY',at(path,key),'Unknown property: '+key+'.');
  }
  function required(value,key,path) {if(!own(value,key))fail('MISSING_FIELD',at(path,key),'Required property is missing: '+key+'.');}
  function identifier(value,path) {if(typeof value!=='string' || !SLUG.test(value))fail('INVALID_ID',path,'Use a lower-case identifier starting with a letter, with at most 64 letters, digits, hyphens or underscores.');return value;}
  function localized(value,path,limit) {
    function text(content,where) {
      if(typeof content!=='string')fail('INVALID_LOCALIZED',where,'Localized text must be a string.');
      if(Array.from(content).length>limit)fail('TEXT_TOO_LONG',where,'Text exceeds the maximum of '+limit+' Unicode characters.');
      return content;
    }
    if(typeof value==='string')return text(value,path);
    if(!object(value))fail('INVALID_LOCALIZED',path,'Use a string or an object containing pl and/or en strings.');
    checkKeys(value,['pl','en'],path);
    if(!own(value,'pl') && !own(value,'en'))fail('INVALID_LOCALIZED',path,'Localized text needs at least one of pl or en.');
    const result={};
    if(own(value,'pl'))result.pl=text(value.pl,at(path,'pl'));
    if(own(value,'en'))result.en=text(value.en,at(path,'en'));
    return result;
  }
  function metadata(value,path) {if(!object(value))fail('INVALID_METADATA',path,'Metadata must be a JSON object.');return value;}
  function edgeNames(n) {return Core.makeEdges(n).map(function (pair) {return String.fromCharCode(65+pair[0])+String.fromCharCode(65+pair[1]);});}

  function boardEdges(value,n,path) {
    if(!Array.isArray(value))fail('INVALID_TYPE',path,'Board edges must be an array of canonical edge names.');
    const names=edgeNames(n),allowed=new Set(names),seen=new Set();
    for(let i=0;i<value.length;i++){
      if(typeof value[i]!=='string'||!allowed.has(value[i]))fail('INVALID_EDGE',at(path,i),'Use a canonical uppercase edge name on this board.');
      if(seen.has(value[i]))fail('DUPLICATE_EDGE',at(path,i),'A board edge may occur only once.');
      seen.add(value[i]);
    }
    return names.filter(function (name) {return seen.has(name);});
  }
  function edges(value,n,path,complete,presentEdges) {
    requireObject(value,path);
    const names=edgeNames(n),allowed=new Set(presentEdges===undefined?names:presentEdges),result={};
    for(const name of Object.keys(value)){
      if(!allowed.has(name))fail('INVALID_EDGE',at(path,name),'Use a canonical uppercase edge name between vertices on this board, such as AB.');
      if(value[name]!=='red' && value[name]!=='blue')fail('INVALID_COLOR',at(path,name),'An edge colour must be red or blue; omit an edge to leave it blank.');
    }
    if(complete && names.some(function (name) {return !own(value,name);}))fail('INCOMPLETE_PROOF',path,'A proof task requires all 15 edges of K6 to be coloured.');
    for(const name of names)if(own(value,name))result[name]=value[name];
    return result;
  }
  function settings(value,path) {
    requireObject(value,path);checkKeys(value,SETTINGS_KEYS,path);
    const result={opponent:DEFAULT_SETTINGS.opponent,humanColor:DEFAULT_SETTINGS.humanColor,aiLevel:DEFAULT_SETTINGS.aiLevel};
    if(own(value,'opponent')){
      if(value.opponent!=='local' && value.opponent!=='ai')fail('INVALID_SETTING',at(path,'opponent'),'The opponent must be local or ai.');
      result.opponent=value.opponent;
    }
    if(own(value,'humanColor')){
      if(value.humanColor!=='red' && value.humanColor!=='blue')fail('INVALID_SETTING',at(path,'humanColor'),'The human colour must be red or blue.');
      result.humanColor=value.humanColor;
    }
    if(own(value,'aiLevel')){
      if(!Number.isInteger(value.aiLevel) || value.aiLevel<1 || value.aiLevel>4)fail('INVALID_SETTING',at(path,'aiLevel'),'AI difficulty must be an integer from 1 to 4.');
      result.aiLevel=value.aiLevel;
    }
    return result;
  }
  function moves(value,path,target,n,presentEdges) {
    if(!Array.isArray(value))fail('INVALID_TYPE',path,'Sim moves must be an array of canonical edge names.');
    const names=edgeNames(n),allowed=new Set(presentEdges===undefined?names:presentEdges),seen=new Set(),colours=Array(names.length).fill(0),result=[];
    if(!allowed.size)fail('TERMINAL_SIM',path,'A Sim board requires at least one edge.');
    for(let i=0;i<value.length;i++){
      const name=value[i],where=at(path,i),edge=names.indexOf(name);
      if(typeof name!=='string' || edge<0 || !allowed.has(name))fail('INVALID_MOVE',where,'A Sim move must be a present canonical uppercase edge name.');
      if(seen.has(name))fail('DUPLICATE_MOVE',where,'A Sim edge may only be played once.');
      seen.add(name);colours[edge]=i%2===0?1:2;
      const matches=Core.patterns(n,colours,target);
      if(matches.length)fail('TERMINAL_SIM',where,'The saved Sim sequence already ends the game with a monochromatic target.');
      if(matches.complete===false)fail('UNCERTAIN_SIM',where,'The search budget was exhausted while checking this Sim position. Its legality was not established.');
      if(seen.size===allowed.size)fail('TERMINAL_SIM',where,'A fully coloured Sim board is a terminal draw, not a position to continue.');
      result.push(name);
    }
    return result;
  }
  function task(value,index) {
    const path='/tasks/'+index;
    requireObject(value,path);checkKeys(value,TASK_KEYS,path);
    for(const key of ['id','title','mode','difficulty','n'])required(value,key,path);
    const result={id:identifier(value.id,at(path,'id')),title:localized(value.title,at(path,'title'),160),description:own(value,'description')?localized(value.description,at(path,'description'),4000):''};
    if(!['experiment','proof','sim'].includes(value.mode))fail('INVALID_MODE',at(path,'mode'),'The mode must be experiment, proof or sim.');
    result.mode=value.mode;
    try{result.target=Core.validateTarget(own(value,'target')?value.target:'triangle');}catch(error){fail('INVALID_TARGET',at(path,'target'),error.message);}
    if(result.mode==='proof'&&result.target!=='triangle')fail('INVALID_TARGET',at(path,'target'),'Interactive proof tasks support triangle only.');
    if(!Number.isInteger(value.difficulty) || value.difficulty<1 || value.difficulty>4)fail('INVALID_DIFFICULTY',at(path,'difficulty'),'Task difficulty must be an integer from 1 to 4.');
    result.difficulty=value.difficulty;
    if(!Number.isInteger(value.n) || value.n<3 || value.n>18 || (value.mode==='proof'&&value.n!==6))fail('INVALID_N',at(path,'n'),'Experiments and local Sim support 3–18 vertices; proof tasks require 6.');
    result.n=value.n;
    if(own(value,'boardEdges')){
      if(value.mode==='proof')fail('FORBIDDEN_FIELD',at(path,'boardEdges'),'Proof tasks use the complete graph K6.');
      result.boardEdges=boardEdges(value.boardEdges,value.n,at(path,'boardEdges'));
    }
    if(value.mode==='sim'){
      if(own(value,'edges'))fail('FORBIDDEN_FIELD',at(path,'edges'),'Sim tasks use moves rather than a free edge colouring.');
      result.settings=settings(own(value,'settings')?value.settings:{},at(path,'settings'));
      if(result.settings.opponent==='ai'&&(result.n!==6||(result.boardEdges!==undefined&&result.boardEdges.length!==15)))fail('INVALID_SETTING',at(path,'settings'),'The computer opponent requires the complete six-vertex board. Use a local opponent on other boards.');
      result.moves=moves(own(value,'moves')?value.moves:[],at(path,'moves'),result.target,result.n,result.boardEdges);
    }else{
      for(const key of ['moves','settings'])if(own(value,key))fail('FORBIDDEN_FIELD',at(path,key),'Only Sim tasks accept '+key+'.');
      if(value.mode==='proof')required(value,'edges',path);
      result.edges=edges(own(value,'edges')?value.edges:{},value.n,at(path,'edges'),value.mode==='proof',result.boardEdges);
    }
    if(own(value,'metadata'))result.metadata=metadata(value.metadata,at(path,'metadata'));
    if(result.mode==='sim'&&result.settings.opponent==='ai'&&result.metadata&&result.metadata.playRule==='make')fail('INVALID_SETTING',at(path,'settings'),'The computer opponent supports avoidance only. First-to-create games require a local opponent.');
    return result;
  }

  function validate(input) {
    const value=cloneJSON(input);
    requireObject(value,'');checkKeys(value,ROOT_KEYS,'');
    for(const key of ['schema','id','title','tasks'])required(value,key,'');
    if(value.schema!==VERSION)fail('UNSUPPORTED_SCHEMA','/schema','The supported challenge format is '+VERSION+'.');
    const result={schema:VERSION,id:identifier(value.id,'/id'),title:localized(value.title,'/title',160),description:own(value,'description')?localized(value.description,'/description',4000):''};
    if(!Array.isArray(value.tasks))fail('INVALID_TYPE','/tasks','Tasks must be an array.');
    if(value.tasks.length<1 || value.tasks.length>200)fail('TASK_COUNT','/tasks','A pack must contain between 1 and 200 tasks.');
    const ids=new Set();
    result.tasks=value.tasks.map(function (entry,index) {
      const normalized=task(entry,index);
      if(ids.has(normalized.id))fail('DUPLICATE_ID','/tasks/'+index+'/id','Task identifiers must be unique within a pack.');
      ids.add(normalized.id);return normalized;
    });
    if(own(value,'metadata'))result.metadata=metadata(value.metadata,'/metadata');
    return result;
  }
  function parse(text) {
    if(typeof text!=='string')fail('INVALID_TYPE','','A challenge file must contain JSON text.');
    if(utf8Bytes(text)>MAX_BYTES)fail('TOO_LARGE','','A challenge file must be at most 1 MiB of UTF-8 JSON.');
    if(text.charCodeAt(0)===0xfeff)text=text.slice(1);
    let input;
    try{input=JSON.parse(text);}catch(error){fail('INVALID_JSON','','The challenge file is not valid JSON.');}
    return validate(input);
  }
  function colors(taskValue) {
    const normalized=task(cloneJSON(taskValue),0),names=edgeNames(normalized.n),result=Array(names.length).fill(0);
    if(normalized.mode==='sim')normalized.moves.forEach(function (name,i) {result[names.indexOf(name)]=i%2===0?1:2;});
    else names.forEach(function (name,i) {result[i]=normalized.edges[name]==='red'?1:normalized.edges[name]==='blue'?2:0;});
    return result;
  }
  return Object.freeze({parse:parse,validate:validate,colors:colors,MAX_BYTES:MAX_BYTES});
});
