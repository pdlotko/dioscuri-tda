'use strict';
importScripts('core.js?v=20261207');
self.onmessage = function (event) {
  try { const p=event.data; self.postMessage(RamseyCore.aiMove(p.colors,p.player,p.level,p.target)); }
  catch (error) { self.postMessage({error:String(error)}); }
};
