'use strict';
importScripts('graph_engine.js');
self.onmessage = function(event) {
  const p = event.data;
  try {
    const options = {maxStates:p.maxStates};
    const result = p.checking ? GraphGameEngine.checkGraph(p.target,p.n,p.edges,options) : GraphGameEngine.analyzeGraph(p.n,p.edges,options);
    self.postMessage({ok:true,result});
  } catch (error) { self.postMessage({ok:false,error:{message:error.message,code:error.code}}); }
};
