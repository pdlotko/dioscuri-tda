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

  function targetName(target) {
    if(target===undefined)target='triangle';
    if(!['triangle','cycle4','clique4'].includes(target))throw new RangeError('The target must be triangle, cycle4 or clique4.');
    return target;
  }

  function patternDefinitions(n,target) {
    target=targetName(target);
    const key=n+':'+target;
    if(patternCache.has(key))return patternCache.get(key);
    const g=graph(n),defs=[];
    if(target==='triangle') {
      for(const triple of g.triples)defs.push({vertices:triple.vertices.slice(),edges:triple.edges.slice()});
    }else{
      for(let a=0;a<n;a++)for(let b=a+1;b<n;b++)for(let c=b+1;c<n;c++)for(let d=c+1;d<n;d++){
        if(target==='clique4')defs.push({vertices:[a,b,c,d],edges:[[a,b],[a,c],[a,d],[b,c],[b,d],[c,d]].map(function (pair) {return g.index[pair[0]][pair[1]];})});
        else for(const cycle of [[a,b,c,d],[a,b,d,c],[a,c,b,d]])defs.push({vertices:cycle,edges:cycle.map(function (v,i) {return g.index[v][cycle[(i+1)%4]];})});
      }
    }
    if(g.edges.length<=30)for(const def of defs)def.mask=def.edges.reduce(function (mask,e) {return mask|(1<<e);},0);
    patternCache.set(key,defs);
    return defs;
  }

  function makePatterns(n,target) {
    return patternDefinitions(n,target).map(function (pattern) {return {vertices:pattern.vertices.slice(),edges:pattern.edges.slice()};});
  }

  function patterns(n, colours, target) {
    const values = coloursFor(n,colours);
    return patternDefinitions(n,target).filter(function (pattern) {
      const c = values[pattern.edges[0]];
      return c!==0 && pattern.edges.every(function (e) {return values[e]===c;});
    }).map(function (pattern) {
      return {vertices:pattern.vertices.slice(),edges:pattern.edges.slice(),color:values[pattern.edges[0]]};
    });
  }

  function triangles(n,colours) {return patterns(n,colours,'triangle');}

  function countColored(colours) {
    return Array.from(colours).reduce(function (count,c) { return count+(c===1 || c===2 ? 1 : 0); },0);
  }

  function catalogue(n,target) {
    if (n!==4 && n!==5 && n!==6) throw new RangeError('Exact completion catalogues support 4, 5 or 6 vertices.');
    target=targetName(target);
    const key=n+':'+target;
    if (goodColourings.has(key)) return goodColourings.get(key);
    const g=graph(n), good=[], full=(1<<g.edges.length)-1, defs=patternDefinitions(n,target);
    for (let red=0; red<=full; red++) {
      const blue=full^red;
      const bad=defs.some(function (pattern) {
        return (red&pattern.mask)===pattern.mask || (blue&pattern.mask)===pattern.mask;
      });
      if (!bad) good.push(red);
    }
    const compact=new Uint32Array(good);
    goodColourings.set(key,compact);
    return compact;
  }

  function fullColours(redMask,length) {return Array.from({length:length},function (_,i) {return redMask&(1<<i)?1:2;});}
  function colourMasks(values) {
    let red=0,blue=0;
    for(let i=0;i<values.length;i++){if(values[i]===1)red|=1<<i;else if(values[i]===2)blue|=1<<i;}
    return {red:red,blue:blue};
  }
  function bitCount(bits) {let count=0;while(bits){bits&=bits-1;count++;}return count;}

  function completionAnalysis(n, colours, target) {
    if (n!==4 && n!==5 && n!==6) throw new RangeError('Completion analysis supports 4, 5 or 6 vertices.');
    const values=coloursFor(n,colours);
    const totalFreeCompletions=Math.pow(2,values.length-countColored(values));
    const masks=colourMasks(values);
    let count=0,witnessMask=null;
    for(const candidate of catalogue(n,target))if((candidate&masks.red)===masks.red && (candidate&masks.blue)===0){count++;if(witnessMask===null)witnessMask=candidate;}
    return {count:count,witness:witnessMask===null?null:fullColours(witnessMask,values.length),totalFreeCompletions:totalFreeCompletions};
  }

  function minimalRepair(n, colours, target) {
    const values=coloursFor(n,colours),masks=colourMasks(values);
    let bestMask=null,bestChanges=0,distance=Infinity;
    for(const candidate of catalogue(n,target)){
      const conflicts=(masks.red&~candidate)|(masks.blue&candidate),count=bitCount(conflicts);
      if(count<distance){bestMask=candidate;bestChanges=conflicts;distance=count;if(count===0)break;}
    }
    if(bestMask===null)return null;
    const changes=[];
    for(let i=0;i<values.length;i++)if(bestChanges&(1<<i))changes.push(i);
    return {changes:changes,witness:fullColours(bestMask,values.length),distance:distance};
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
    target=targetName(target);
    if(simClosings.has(target))return simClosings.get(target);
    const result=Array.from({length:15},function () {return [];});
    for(const pattern of patternDefinitions(6,target))for(const e of pattern.edges)result[e].push(pattern.mask^(1<<e));
    simClosings.set(target,result);return result;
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

  const api=Object.freeze({makeEdges:makeEdges,makePatterns:makePatterns,patterns:patterns,triangles:triangles,countColored:countColored,completionAnalysis:completionAnalysis,minimalRepair:minimalRepair,proofWitness:proofWitness,dangerousEdges:dangerousEdges,aiMove:aiMove});
  root.RamseyCore=api;
  if(typeof module==='object' && module.exports) module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
