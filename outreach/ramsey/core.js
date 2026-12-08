(function (root) {
  'use strict';

  // Small, exact graph routines. Colours: 0 = uncoloured, 1 = red, 2 = blue.
  // No DOM, network, storage or mutable UI state is used by this module.
  const graphs = new Map();
  const patternCache = new Map();
  const goodColourings = new Map();

  function graph(n) {
    if (!Number.isInteger(n) || n < 2 || n > 30) throw new RangeError('Expected between 2 and 30 vertices.');
    if (graphs.has(n)) return graphs.get(n);
    const edges = [], index = Array.from({length:n}, function () { return Array(n).fill(-1); });
    for (let a=0; a<n; a++) for (let b=a+1; b<n; b++) {
      index[a][b] = index[b][a] = edges.length;
      edges.push([a,b]);
    }
    const triples = [];
    for (let a=0; a<n; a++) for (let b=a+1; b<n; b++) for (let c=b+1; c<n; c++) {
      triples.push({vertices:[a,b,c], edges:[index[a][b],index[a][c],index[b][c]]});
    }
    const result = {n:n, edges:edges, index:index, triples:triples};
    graphs.set(n,result);
    return result;
  }

  function coloursFor(n, colours) {
    const g = graph(n);
    if (!colours || colours.length !== g.edges.length) throw new RangeError('The number of edge colours does not match the graph.');
    const copy = Array.from(colours);
    if (copy.some(function (c) { return c!==0 && c!==1 && c!==2; })) throw new RangeError('Edge colours must be 0, 1 or 2.');
    return copy;
  }

  function makeEdges(n) {
    return graph(n).edges.map(function (edge) { return edge.slice(); });
  }

  const BUILTIN_TARGETS = Object.freeze({
    triangle:{id:'triangle',n:3,edges:[[0,1],[1,2],[2,0]],symbol:'C₃'},
    cycle4:{id:'cycle4',n:4,edges:[[0,1],[1,2],[2,3],[3,0]],symbol:'C₄'},
    clique4:{id:'clique4',n:4,edges:[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]],symbol:'K₄'},
    path3:{id:'path3',n:3,edges:[[0,1],[1,2]],symbol:'P₃'},
    path4:{id:'path4',n:4,edges:[[0,1],[1,2],[2,3]],symbol:'P₄'},
    star3:{id:'star3',n:4,edges:[[0,1],[0,2],[0,3]],symbol:'K₁,₃'},
    cycle5:{id:'cycle5',n:5,edges:[[0,1],[1,2],[2,3],[3,4],[4,0]],symbol:'C₅'}
  });

  function validateTarget(target) {
    if(target===undefined)target='triangle';
    if(typeof target==='string'){
      if(!Object.prototype.hasOwnProperty.call(BUILTIN_TARGETS,target))throw new RangeError('Unknown forbidden graph.');
      return target;
    }
    if(!target || typeof target!=='object' || Array.isArray(target) || target.id!=='custom')throw new RangeError('Use a built-in target or a custom graph descriptor.');
    if(Object.keys(target).some(function (key) {return !['id','n','edges','name'].includes(key);}))throw new RangeError('Unknown custom target property.');
    if(!Number.isInteger(target.n) || target.n<2 || target.n>6)throw new RangeError('A custom target must have between 2 and 6 vertices.');
    if(!Array.isArray(target.edges) || !target.edges.length || target.edges.length>15)throw new RangeError('A custom target requires a nonempty edge list.');
    const seen=new Set(),adj=Array.from({length:target.n},function () {return [];});
    const pairs=target.edges.map(function (pair) {
      if(!Array.isArray(pair) || pair.length!==2 || pair.some(function (v) {return !Number.isInteger(v)||v<0||v>=target.n;}) || pair[0]===pair[1])throw new RangeError('Custom target edges must join two different vertices.');
      const a=Math.min(pair[0],pair[1]),b=Math.max(pair[0],pair[1]),key=a+':'+b;
      if(seen.has(key))throw new RangeError('Custom target edges must be unique.');
      seen.add(key);adj[a].push(b);adj[b].push(a);return [a,b];
    }).sort(function (a,b) {return a[0]-b[0]||a[1]-b[1];});
    const reached=new Set([0]),queue=[0];
    for(let i=0;i<queue.length;i++)for(const v of adj[queue[i]])if(!reached.has(v)){reached.add(v);queue.push(v);}
    if(reached.size!==target.n)throw new RangeError('A custom target must be connected and have no isolated vertices.');
    let name={pl:'Własny graf',en:'Custom graph'};
    if(target.name!==undefined){
      if(typeof target.name==='string'){
        if(Array.from(target.name).length>160)throw new RangeError('Target name is too long.');
        name=target.name;
      }else{
        if(!target.name || typeof target.name!=='object' || Array.isArray(target.name) || !Object.keys(target.name).length || Object.keys(target.name).some(function (k) {return !['pl','en'].includes(k) || typeof target.name[k]!=='string' || Array.from(target.name[k]).length>160;}))throw new RangeError('Target name must be text or pl/en text.');
        name=Object.assign({},target.name);
      }
    }
    return {id:'custom',n:target.n,edges:pairs,name:name};
  }

  function targetDefinition(target) {
    const checked=validateTarget(target),def=typeof checked==='string'?BUILTIN_TARGETS[checked]:checked;
    return {id:def.id,n:def.n,edges:def.edges.map(function (e) {return e.slice();}),name:def.name,symbol:def.symbol||'G'};
  }
  function targetKey(target) {
    const checked=validateTarget(target);
    return typeof checked==='string'?checked:'custom:'+checked.n+':'+checked.edges.map(function (e) {return e.join('-');}).join(',');
  }
  function targetSymbol(target) {return targetDefinition(target).symbol;}
  // Retained internally to keep the six-vertex AI compatible with custom targets.
  function targetName(target) {return validateTarget(target);}

  // Exact placements on small complete graphs, deduplicated by their edge sets.
  // Extra host edges do not matter: copies are subgraphs, not induced subgraphs.
  function patternDefinitions(n,target) {
    const key=n+':'+targetKey(target);
    if(patternCache.has(key))return patternCache.get(key);
    if(n>6)throw new RangeError('Full pattern catalogues are restricted to at most 6 vertices. Use patterns() on larger boards.');
    const g=graph(n),def=targetDefinition(target),defs=[],seen=new Set(),mapping=Array(def.n).fill(-1),used=Array(n).fill(false);
    function place(depth){
      if(depth===def.n){
        const edgeIds=def.edges.map(function (e) {return g.index[mapping[e[0]]][mapping[e[1]]];}),edgeKey=edgeIds.slice().sort(function (a,b) {return a-b;}).join(',');
        if(!seen.has(edgeKey)){seen.add(edgeKey);defs.push({vertices:mapping.slice(),edges:edgeIds,mask:edgeIds.reduce(function (mask,e) {return mask|(1<<e);},0)});}
        return;
      }
      for(let v=0;v<n;v++)if(!used[v]){mapping[depth]=v;used[v]=true;place(depth+1);used[v]=false;}
    }
    if(def.n<=n)place(0);
    patternCache.set(key,defs);return defs;
  }

  function makePatterns(n,target) {
    return patternDefinitions(n,target).map(function (pattern) {return {vertices:pattern.vertices.slice(),edges:pattern.edges.slice()};});
  }

  function matchResult(items,complete,nodes) {
    Object.defineProperties(items,{complete:{value:complete},nodes:{value:nodes||0}});
    return items;
  }

  // Large-board matching is bounded. An empty array with complete=false is
  // UNKNOWN, never evidence that the colouring avoids the target.
  function patterns(n, colours, target, options) {
    const values=coloursFor(n,colours),def=targetDefinition(target),g=graph(n),result=[];
    options=options||{};
    const maxResults=options.maxResults===undefined?100:options.maxResults;
    const maxNodes=options.maxNodes===undefined?300000:options.maxNodes;
    if(!Number.isInteger(maxResults)||maxResults<1||!Number.isInteger(maxNodes)||maxNodes<1)throw new RangeError('Matching budgets must be positive integers.');
    if(def.n>n)return matchResult([],true,0);
    if(n<=6){
      const defs=patternDefinitions(n,target);
      for(let i=0;i<defs.length;i++){
        const p=defs[i],color=values[p.edges[0]];
        if(color && p.edges.every(function (e) {return values[e]===color;})){
          if(result.length===maxResults)return matchResult(result,false,i+1);
          result.push({vertices:p.vertices.slice(),edges:p.edges.slice(),color:color});
        }
      }
      return matchResult(result,true,defs.length);
    }
    const adj=Array.from({length:def.n},function () {return [];});
    for(const e of def.edges){adj[e[0]].push(e[1]);adj[e[1]].push(e[0]);}
    const order=[],remaining=new Set(Array.from({length:def.n},function (_,i) {return i;}));
    while(remaining.size){
      const next=Array.from(remaining).sort(function (a,b) {
        return adj[b].filter(function (v) {return !remaining.has(v);}).length-adj[a].filter(function (v) {return !remaining.has(v);}).length || adj[b].length-adj[a].length || a-b;
      })[0];order.push(next);remaining.delete(next);
    }
    let nodes=0,stopped=false;
    const mapping=Array(def.n).fill(-1),used=Array(n).fill(false),seen=new Set();
    for(const color of [1,2]){
      const hostNeighbors=Array.from({length:n},function () {return [];});
      for(let i=0;i<values.length;i++)if(values[i]===color){const e=g.edges[i];hostNeighbors[e[0]].push(e[1]);hostNeighbors[e[1]].push(e[0]);}
      if(hostNeighbors.reduce(function (s,a) {return s+a.length;},0)<2*def.edges.length)continue;
      function search(depth){
        if(stopped)return;
        if(depth===def.n){
          const ids=def.edges.map(function (e) {return g.index[mapping[e[0]]][mapping[e[1]]];}),key=ids.slice().sort(function (a,b) {return a-b;}).join(',');
          if(!seen.has(key)){
            seen.add(key);
            if(result.length===maxResults){stopped=true;return;}
            result.push({vertices:mapping.slice(),edges:ids,color:color});
          }
          return;
        }
        const v=order[depth],previous=adj[v].filter(function (w) {return mapping[w]>=0;});
        const anchor=previous.length?previous.reduce(function (a,b) {return hostNeighbors[mapping[a]].length<=hostNeighbors[mapping[b]].length?a:b;}):null;
        const candidates=anchor===null?Array.from({length:n},function (_,i) {return i;}):hostNeighbors[mapping[anchor]];
        for(const candidate of candidates){
          if(++nodes>maxNodes){stopped=true;return;}
          if(used[candidate] || hostNeighbors[candidate].length<adj[v].length || previous.some(function (w) {return values[g.index[candidate][mapping[w]]]!==color;}))continue;
          mapping[v]=candidate;used[candidate]=true;search(depth+1);used[candidate]=false;mapping[v]=-1;
          if(stopped)return;
        }
      }
      search(0);if(stopped)break;
    }
    return matchResult(result,!stopped,Math.min(nodes,maxNodes));
  }

  function triangles(n,colours) {return patterns(n,colours,'triangle');}
  function countColored(colours) {return Array.from(colours).reduce(function (count,c) {return count+(c===1 || c===2?1:0);},0);}

  function activeIndices(n,activeEdges) {
    const m=graph(n).edges.length;
    if(activeEdges===undefined)return Array.from({length:m},function (_,i) {return i;});
    if(!Array.isArray(activeEdges) || activeEdges.some(function (e) {return !Number.isInteger(e)||e<0||e>=m;}) || new Set(activeEdges).size!==activeEdges.length)throw new RangeError('Present edges must be unique valid edge indices.');
    return activeEdges.slice().sort(function (a,b) {return a-b;});
  }
  function exactBoard(n,colours,activeEdges) {
    if(!Number.isInteger(n)||n<3||n>6)throw new RangeError('Exact completion analysis supports 3–6 vertices.');
    const values=coloursFor(n,colours),active=activeIndices(n,activeEdges),set=new Set(active);
    if(values.some(function (c,i) {return c!==0&&!set.has(i);}))throw new RangeError('Absent board edges cannot be coloured.');
    return {values:values,active:active,mask:active.reduce(function (m,e) {return m|(1<<e);},0)};
  }
  function catalogue(n,target,activeMask) {
    const key=n+':'+targetKey(target)+':'+activeMask;
    if(goodColourings.has(key))return goodColourings.get(key);
    const good=[],defs=patternDefinitions(n,target).filter(function (p) {return (p.mask&activeMask)===p.mask;});
    let red=0;
    do{
      const blue=activeMask^red;
      if(!defs.some(function (p) {return (red&p.mask)===p.mask || (blue&p.mask)===p.mask;}))good.push(red);
      red=(red-activeMask)&activeMask;
    }while(red!==0);
    const compact=new Uint32Array(good);goodColourings.set(key,compact);return compact;
  }
  function fullColours(redMask,length,activeMask) {return Array.from({length:length},function (_,i) {return !(activeMask&(1<<i))?0:redMask&(1<<i)?1:2;});}
  function colourMasks(values) {
    let red=0,blue=0;
    for(let i=0;i<values.length;i++){if(values[i]===1)red|=1<<i;else if(values[i]===2)blue|=1<<i;}
    return {red:red,blue:blue};
  }
  function bitCount(bits) {let count=0;while(bits){bits&=bits-1;count++;}return count;}
  function completionAnalysis(n,colours,target,activeEdges) {
    const board=exactBoard(n,colours,activeEdges),values=board.values,masks=colourMasks(values);
    let count=0,witnessMask=null;
    for(const candidate of catalogue(n,target,board.mask))if((candidate&masks.red)===masks.red && (candidate&masks.blue)===0){count++;if(witnessMask===null)witnessMask=candidate;}
    return {count:count,witness:witnessMask===null?null:fullColours(witnessMask,values.length,board.mask),totalFreeCompletions:Math.pow(2,board.active.length-countColored(values)),exact:true};
  }
  function minimalRepair(n,colours,target,activeEdges) {
    const board=exactBoard(n,colours,activeEdges),values=board.values,masks=colourMasks(values);
    let bestMask=null,bestChanges=0,distance=Infinity;
    for(const candidate of catalogue(n,target,board.mask)){
      const conflicts=(masks.red&~candidate)|(masks.blue&candidate),count=bitCount(conflicts);
      if(count<distance){bestMask=candidate;bestChanges=conflicts;distance=count;if(count===0)break;}
    }
    if(bestMask===null)return null;
    const changes=[];
    for(let i=0;i<values.length;i++)if(bestChanges&(1<<i))changes.push(i);
    return {changes:changes,witness:fullColours(bestMask,values.length,board.mask),distance:distance};
  }

  function proofWitness(colours,pivot,chosenNeighbors) {
    const values=coloursFor(6,colours), g=graph(6);
    if (values.includes(0)) throw new Error('Complete the colouring before requesting a proof witness.');
    if (pivot===undefined) pivot=0;
    if (!Number.isInteger(pivot) || pivot<0 || pivot>5) throw new RangeError('The proof vertex must lie between 0 and 5.');
    const red=[], blue=[];
    for (let v=0;v<6;v++) if(v!==pivot) (values[g.index[pivot][v]]===1?red:blue).push(v);
    let spokeColor=red.length>=3?1:2;
    let neighbors=(spokeColor===1?red:blue).slice(0,3);
    if(chosenNeighbors!==undefined) {
      neighbors=Array.from(chosenNeighbors);
      if(neighbors.length!==3 || new Set(neighbors).size!==3 || neighbors.some(function (v) {return !Number.isInteger(v)||v<0||v>5||v===pivot;})) throw new RangeError('Choose three distinct neighbours of the proof vertex.');
      spokeColor=values[g.index[pivot][neighbors[0]]];
      if(neighbors.some(function (v) { return values[g.index[pivot][v]]!==spokeColor; })) throw new Error('The three selected edges must have the same colour.');
    }
    const spokeEdges=neighbors.map(function (v) { return g.index[pivot][v]; });
    const innerEdges=[g.index[neighbors[0]][neighbors[1]],g.index[neighbors[0]][neighbors[2]],g.index[neighbors[1]][neighbors[2]]];
    const matching=innerEdges.find(function (edge) { return values[edge]===spokeColor; });
    let triangle,branch;
    if (matching!==undefined) {
      const ends=g.edges[matching];
      triangle={vertices:[pivot,ends[0],ends[1]].sort(function (a,b) { return a-b; }),edges:[g.index[pivot][ends[0]],g.index[pivot][ends[1]],matching],color:spokeColor};
      branch='same';
    } else {
      triangle={vertices:neighbors.slice(),edges:innerEdges.slice(),color:3-spokeColor};
      branch='opposite';
    }
    return {pivot:pivot,spokeColor:spokeColor,neighbors:neighbors,spokeEdges:spokeEdges,innerEdges:innerEdges,triangle:triangle,branch:branch};
  }

  const FULL=(1<<15)-1,simClosings=new Map();
  function closingMasks(target) {
    const key=targetKey(target);
    if(simClosings.has(key))return simClosings.get(key);
    const result=Array.from({length:15},function () {return [];});
    for(const pattern of patternDefinitions(6,target))for(const e of pattern.edges)result[e].push(pattern.mask^(1<<e));
    simClosings.set(key,result);return result;
  }

  function playerNumber(player) {
    if (player!==1 && player!==2) throw new RangeError('A player must be 1 or 2.');
  }

  function masksFor(colours,player) {
    let own=0,other=0;
    for(let e=0;e<15;e++) {
      if(colours[e]===player) own|=1<<e;
      else if(colours[e]!==0) other|=1<<e;
    }
    return {own:own,other:other};
  }

  function safeMoves(own,free,closings) {
    const safe=[];
    for(let e=0;e<15;e++) if((free&(1<<e))!==0 && !closings[e].some(function (rest) { return (own&rest)===rest; })) safe.push(e);
    return safe;
  }

  function dangerousEdges(colours,player,target) {
    playerNumber(player);
    const values=coloursFor(6,colours), masks=masksFor(values,player),closings=closingMasks(target);
    return values.map(function (_,e) { return e; }).filter(function (e) {
      return values[e]===0 && closings[e].some(function (rest) { return (masks.own&rest)===rest; });
    });
  }

  function randomItem(items) { return items[Math.floor(Math.random()*items.length)]; }

  // Bounded search, never advertised as a perfect Sim player. A true exact flag
  // requires a completed search whose evaluated leaves were all terminal.
  function aiMove(colours,player,level,target) {
    playerNumber(player);
    const values=coloursFor(6,colours);
    target=targetName(target);
    level=level===undefined?2:Number(level);
    if (!Number.isInteger(level) || level<1 || level>4) throw new RangeError('AI level must lie between 1 and 4.');
    const legal=values.map(function (_,e) { return e; }).filter(function (e) { return values[e]===0; });
    if (!legal.length || patterns(6,values,target).length) return {edge:null,depth:0,nodes:0,exact:true};
    const masks=masksFor(values,player), free=FULL^(masks.own|masks.other);
    const closings=closingMasks(target),safe=safeMoves(masks.own,free,closings);
    if (!safe.length) return {edge:randomItem(legal),depth:1,nodes:1,exact:true};
    if (level===1) return {edge:randomItem(legal),depth:0,nodes:0,exact:false};
    if (level===2) return {edge:randomItem(safe),depth:1,nodes:legal.length,exact:false};

    const WIN=100000, LIMIT=level===3?18000:50000;
    const maxDepth=legal.length<=8?legal.length:(level===3?3:6);
    const context={nodes:0,horizon:false};
    const ABORT={};

    function ordered(own,other,available,prefer) {
      const freeNow=FULL^(own|other);
      return available.map(function (edge) {
        const after=freeNow^(1<<edge);
        const score=-20*safeMoves(other,after,closings).length+4*safeMoves(own|(1<<edge),after,closings).length;
        return {edge:edge,score:score+(edge===prefer?10000:0)};
      }).sort(function (a,b) { return b.score-a.score; }).map(function (move) { return move.edge; });
    }

    function search(own,other,depth,alpha,beta,ply) {
      context.nodes++;
      if(context.nodes>LIMIT) throw ABORT;
      const freeNow=FULL^(own|other);
      if(freeNow===0) return 0;
      const moves=safeMoves(own,freeNow,closings);
      if(!moves.length) return -WIN+ply+1;
      if(depth===0) {
        context.horizon=true;
        return 30*(moves.length-safeMoves(other,freeNow,closings).length);
      }
      let best=-Infinity;
      for(const edge of ordered(own,other,moves,-1)) {
        const score=-search(other,own|(1<<edge),depth-1,-beta,-alpha,ply+1);
        if(score>best) best=score;
        if(score>alpha) alpha=score;
        if(alpha>=beta) break;
      }
      return best;
    }

    let bestEdge=randomItem(safe), completedDepth=0, exact=false;
    for(let depth=1;depth<=maxDepth;depth++) {
      context.horizon=false;
      let candidate=bestEdge,bestScore=-Infinity,alpha=-Infinity;
      try {
        for(const edge of ordered(masks.own,masks.other,safe,bestEdge)) {
          const score=-search(masks.other,masks.own|(1<<edge),depth-1,-Infinity,-alpha,1);
          if(score>bestScore) {bestScore=score;candidate=edge;}
          if(score>alpha) alpha=score;
        }
      } catch(error) {
        if(error!==ABORT) throw error;
        break;
      }
      bestEdge=candidate;
      completedDepth=depth;
      exact=!context.horizon;
      if(exact) break;
    }
    return {edge:bestEdge,depth:completedDepth,nodes:Math.min(context.nodes,LIMIT),exact:exact};
  }

  const api=Object.freeze({validateTarget:validateTarget,targetDefinition:targetDefinition,targetKey:targetKey,targetSymbol:targetSymbol,makeEdges:makeEdges,makePatterns:makePatterns,patterns:patterns,triangles:triangles,countColored:countColored,completionAnalysis:completionAnalysis,minimalRepair:minimalRepair,proofWitness:proofWitness,dangerousEdges:dangerousEdges,aiMove:aiMove});
  root.RamseyCore=api;
  if(typeof module==='object' && module.exports) module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
