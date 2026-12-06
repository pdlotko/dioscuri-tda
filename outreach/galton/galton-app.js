(async function () {
  'use strict';
  const assetBase = new URL('.', document.currentScript.src);
  const C = window.GaltonCatalogue;
  const response = await fetch(new URL('Galton.config.json', assetBase));
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const catalogueText = await response.text();
  if (catalogueText.length > 1000000) throw new Error('Catalogue exceeds 1 MB');
  let catalogue = C.validate(JSON.parse(catalogueText));
  let loadSerial = 0;
  const M = window.GaltonMath;
  const TEXT = window.GALTON_TEXTS;
  const $ = id => document.getElementById(id);
  let DEFAULTS = catalogue.defaults;
  let PRESETS = Object.fromEntries(catalogue.presets.map(preset => [preset.id,preset.parameters]));
  const LIMITS = C.LIMITS;
  const P = Object.assign({}, DEFAULTS);
  const G = {width:1000,height:850,left:80,right:920,top:90,pegBottom:445,exit:500,histTop:558,floor:780};
  const canvas = $('board-canvas');
  const ctx = canvas.getContext('2d');
  let lang = new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'pl';
  let counts=[], pmf=[], active=[], launched=0, landed=0, mode='ready';
  let simTime=0, accumulator=0, lastFrame=0, lastHUD=0, raf=0, job=0;
  let fit=null, binFit=null, normalBins=null, lastPath=null, hovered=-1, pegLayer=null;
  let messageTimer=0;
  const n = () => P.bins - 1;
  const p = () => P.probability / 100;
  const dx = () => (G.right-G.left)/P.bins;
  const binX = k => G.left + (k+0.5)*dx();
  const stepTime = () => Math.max(0.055, Math.min(0.19, 3.6/n()));
  const flightTime = () => 0.35+n()*stepTime()+0.5;
  const t = (key, vars={}) => (TEXT[lang][key] || TEXT.pl[key] || key).replace(/\{(\w+)\}/g, (_,k) => vars[k] === undefined ? '{'+k+'}' : vars[k]);
  const fmt = (value,digits=0) => value === null || !Number.isFinite(value) ? '—' : value.toLocaleString(lang==='pl'?'pl-PL':'en-GB',{minimumFractionDigits:digits,maximumFractionDigits:digits});
  const circle = (c,x,y,r,fill) => {c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=fill;c.fill();};

  Object.assign(TEXT.pl, {sourcesLabel:'Źródło modelu:', mobileChartNote:'Oś pozioma: numer kubełka. Dokładne liczby znajdziesz w tabeli wyników.', waitingToLand:'Kulki są w drodze do kubełków', fitWaiting:'Parametry pojawią się, gdy pierwsze kulki dotrą do kubełków.', hoverBin:'Kubełek', hoverCount:'kulek', livePause:'Animacja została wstrzymana, gdy karta była w tle.', csvOutside:'outside_board', rangeError:'Wpisz liczbę całkowitą od {min} do {max}.', exportEmpty:'Najpierw uruchom eksperyment lub pokaż cały wynik.'});
  Object.assign(TEXT.en, {sourcesLabel:'Model reference:', mobileChartNote:'Horizontal axis: bin index. Exact counts are available in the results table.', waitingToLand:'Balls are on their way to the bins', fitWaiting:'Parameters will appear when the first balls reach the bins.', hoverBin:'Bin', hoverCount:'balls', livePause:'The animation was paused while the tab was in the background.', csvOutside:'outside_board', rangeError:'Enter an integer from {min} to {max}.', exportEmpty:'Start an experiment or show the full result first.'});

  function setText(id, text) { const e=$(id); if(e && e.textContent!==text)e.textContent=text; }
  function settingsNotes() {
    setText('board-badge',t('boardBadge',{n:n(),bins:P.bins}));
    setText('rows-note',t('rowsNote',{n:n()}));
    setText('probability-note',t('probabilityNote',{left:fmt(100-P.probability),right:fmt(P.probability)}));
    const seconds=(P.total-1)/P.rate;
    const duration=seconds<120?t('seconds',{value:fmt(seconds,seconds<10?1:0)}):seconds<7200?t('minutes',{value:fmt(seconds/60,1)}):t('hours',{value:fmt(seconds/3600,1)});
    setText('duration-note',t('durationNote',{duration:duration}));
    setText('theory-mean',fmt(n()*p(),3));
    setText('theory-sd',fmt(Math.sqrt(n()*p()*(1-p())),3));
    const theorySd=Math.sqrt(n()*p()*(1-p()));
    setText('theory-skewness',fmt(theorySd>0?(1-2*p())/theorySd:null,3));
    $('probability').setAttribute('aria-valuetext',t('probabilityNote',{left:100-P.probability,right:P.probability}));
    for(const el of document.querySelectorAll('[data-preset]')) {
      const pr=PRESETS[el.dataset.preset];
      el.setAttribute('aria-pressed',String(Object.keys(pr).every(key=>P[key]===pr[key])));
    }
  }
  function syncControls() {
    for(const key of Object.keys(LIMITS)){
      $(key).value=P[key]; $(key+'-number').value=P[key];
      $(key+'-number').removeAttribute('aria-invalid'); $(key+'-number').setCustomValidity('');
    }
    settingsNotes();
  }
  function setLanguage(value) {
    lang=value;
    document.documentElement.lang=lang;
    document.title=t('pageTitle');
    for(const el of document.querySelectorAll('[data-i18n]')) el.textContent=t(el.dataset.i18n);
    $('lang-pl').setAttribute('aria-pressed',String(lang==='pl'));
    $('lang-en').setAttribute('aria-pressed',String(lang==='en'));
    canvas.setAttribute('aria-label',t('canvasLabel'));
    $('message').hidden=true;
    for(const el of document.querySelectorAll('[data-preset]'))el.textContent=catalogue.presets.find(pr=>pr.id===el.dataset.preset).name[lang];
    catalogueStatus(); settingsNotes(); updateHUD(); updateTable(); requestDraw();
  }
  function refreshStats(){
    fit=M.stats(counts);
    binFit=M.fitBinomial(counts);
    normalBins=fit.N>1&&fit.sd>0?M.normalBinCounts(n(),fit.N,fit.mean,fit.sd):null;
  }
  function updateComparisons(){
    $('legend-fit').hidden=!$('show-fit').checked;
    $('legend-binomial').hidden=!$('show-binomial').checked;
    $('legend-normal').hidden=!$('show-normal').checked||!normalBins;
    const note=$('normal-note');
    note.hidden=!$('show-normal').checked;
    let message=normalBins?t('normalComparisonNote'):t('normalUnavailable');
    if(normalBins&&normalBins.outsideProbability>=0.0001)message+=' '+t('normalOutside',{percent:fmt(100*normalBins.outsideProbability,2)});
    note.textContent=message;
  }
  function updateHUD() {
    if(!fit)return;
    setText('landed-count',fmt(landed));
    setText('flying-count',fmt(active.length));
    setText('remaining-count',fmt(P.total-launched));
    $('progress').value=landed/P.total;
    $('progress').setAttribute('aria-valuetext',fmt(landed)+' / '+fmt(P.total));
    let status={ready:'statusReady',running:'statusRunning',paused:'statusPaused',filling:'statusFinishing',complete:'statusComplete'}[mode];
    if(mode==='running'&&launched===P.total)status='statusDraining';
    setText('status-text',t(status));
    setText('pause-btn',t(mode==='paused'?'resume':'pause'));
    $('pause-btn').disabled=mode!=='running'&&mode!=='paused';
    $('finish-btn').disabled=mode==='complete'||mode==='filling';
    $('save-png').disabled=landed===0;
    $('save-csv').disabled=landed===0;
    setText('fit-mean',fmt(binFit.mean,3));
    setText('fit-sd',fmt(binFit.sd,3));
    setText('fit-variance',fmt(binFit.variance,3));
    setText('fit-p',binFit.pHat===null?'—':fmt(100*binFit.pHat,2)+'%');
    setText('fit-skewness',fmt(binFit.skewness,3));
    setText('empirical-sd',fmt(fit.sd,3));
    setText('empirical-skewness',fmt(fit.skewness,3));
    setText('sample-note',fit.N?t('sampleNote',{N:fmt(fit.N)}):t('sampleEmpty'));
    setText('fit-summary',binFit.N?t('fitSummary',{n:n(),p:fmt(binFit.pHat,4)}):'');
    let key=active.length?'fitWaiting':'fitEmpty';
    if(fit.N>0){
      if(binFit.sd===0)key='fitDegenerate';
      else if(fit.N<30)key='fitSmallSample';
      else if(Math.abs(binFit.skewness)<0.1)key='fitSymmetric';
      else key=binFit.skewness<0?'fitLeftTail':'fitRightTail';
    }
    setText('fit-message',t(key));
    $('fit-message').classList.toggle('warning',key==='fitSmallSample'||key==='fitDegenerate');
    updateComparisons();
    if($('data-details').open)updateTable();
  }
  function updateTable(){
    if(!fit)return;
    const frag=document.createDocumentFragment();
    for(let k=0;k<P.bins;k++){
      const row=document.createElement('tr');
      [String(k),fmt(counts[k]),binFit.probabilities?fmt(fit.N*binFit.probabilities[k],3):'—',fmt(fit.N*pmf[k],3),normalBins?fmt(normalBins.counts[k],3):'—'].forEach((s,i)=>{
        const el=document.createElement(i===0?'th':'td'); if(i===0)el.scope='row'; el.textContent=s; row.appendChild(el);
      }); frag.appendChild(row);
    }
    $('data-body').replaceChildren(frag);
  }
  function resetExperiment(){
    job++; mode='ready'; active=[]; launched=0; landed=0; simTime=0; accumulator=0;
    lastFrame=0; lastPath=null; hovered=-1; counts=Array(P.bins).fill(0);
    pmf=M.binomialPMF(n(),p()); refreshStats(); makePegs();
    $('message').hidden=true; updateHUD(); updateTable(); requestDraw();
  }
  function start(){
    resetExperiment(); mode='running'; spawn(0); lastFrame=0; updateHUD(); requestDraw();
  }
  function spawn(birth){
    if(launched>=P.total)return;
    const path=M.samplePath(n(),p());
    active.push({path:path.path,bin:path.bin,birth:birth,id:launched});
    lastPath=path.path; launched++;
  }
  function pause(){
    if(mode==='running')mode='paused';
    else if(mode==='paused'){mode='running';lastFrame=0;requestDraw();}
    updateHUD();
  }
  function finish(){
    if(mode==='complete'||mode==='filling')return;
    mode='filling'; const mine=++job;
    for(const b of active){counts[b.bin]++;landed++;}
    active=[]; refreshStats(); updateHUD(); requestDraw();
    function chunk(){
      if(mine!==job||mode!=='filling')return;
      const end=Math.min(launched+4000,P.total), rows=n(), prob=p();
      for(;launched<end;launched++){
        let k=0;
        if(launched===P.total-1){const path=M.samplePath(rows,prob);k=path.bin;lastPath=path.path;}
        else for(let r=0;r<rows;r++)if(Math.random()<prob)k++;
        counts[k]++;landed++;
      }
      refreshStats();
      if(launched===P.total){mode='complete';updateTable();}
      updateHUD();requestDraw();
      if(mode==='filling')requestAnimationFrame(chunk);
    }
    requestAnimationFrame(chunk);
  }
  function frame(now){
    raf=0;
    if(mode==='running'){
      const dt=lastFrame?Math.min((now-lastFrame)/1000,0.25):0;
      lastFrame=now;simTime+=dt;
      if(launched<P.total){
        accumulator+=dt*P.rate;
        while(accumulator>=1&&launched<P.total){accumulator-=1;spawn(simTime-accumulator/P.rate);}
      }
      let changed=false;
      active=active.filter(b=>{
        if(simTime-b.birth>=flightTime()){counts[b.bin]++;landed++;changed=true;return false;}
        return true;
      });
      if(changed)refreshStats();
      if(landed===P.total){mode='complete';updateHUD();updateTable();}
      else if(now-lastHUD>100){lastHUD=now;updateHUD();}
    }
    draw();
    if(mode==='running')requestDraw();
  }
  function requestDraw(){if(!raf)raf=requestAnimationFrame(frame);}
  function pegY(row){return G.top+(G.pegBottom-G.top)*row/Math.max(1,n()-1);}
  function pathNode(path,i){return {x:500+(path[i]-i/2)*dx(),y:i===n()?G.exit:pegY(i)};}
  function makePegs(){
    pegLayer=document.createElement('canvas');pegLayer.width=2000;pegLayer.height=1100;
    const c=pegLayer.getContext('2d');c.scale(2,2);
    c.fillStyle='#f5f8f6';c.strokeStyle='#e2eae5';c.lineWidth=1.5;
    c.beginPath();c.moveTo(500,G.top-28);
    for(let r=0;r<n();r++)c.lineTo(500-r*dx()/2-14,pegY(r));
    c.lineTo(G.left,G.exit+16);c.lineTo(G.right,G.exit+16);
    for(let r=n()-1;r>=0;r--)c.lineTo(500+r*dx()/2+14,pegY(r));
    c.closePath();c.fill();c.stroke();
    const radius=Math.max(2.1,Math.min(5,dx()*0.105));
    for(let r=0;r<n();r++)for(let j=0;j<=r;j++){
      const x=500+(j-r/2)*dx(), y=pegY(r);
      circle(c,x,y+1,radius,'#b5c8bd');circle(c,x,y,radius,'#719b87');circle(c,x-radius*0.28,y-radius*0.3,radius*0.28,'#c4d9ce');
    }
  }
  function scaleMax(){
    let peak=Math.max(1,...counts);
    if($('show-fit').checked&&binFit.probabilities)peak=Math.max(peak,...binFit.probabilities.map(x=>x*landed));
    if($('show-binomial').checked)peak=Math.max(peak,...pmf.map(x=>x*landed));
    if($('show-normal').checked&&normalBins)peak=Math.max(peak,landed/(fit.sd*Math.sqrt(2*Math.PI)));
    const raw=peak*1.16, power=Math.pow(10,Math.floor(Math.log10(raw)));
    return Math.ceil(raw/power*2)/2*power;
  }
  function drawFittedMasses(c,yFor){
    // A monotone Hermite guide joins discrete PMF points without overshoot.
    // Its interpolated height is not a continuous probability density.
    const ys=binFit.probabilities.map(q=>yFor(landed*q));
    c.strokeStyle='#cb6743';c.lineWidth=4;c.setLineDash([]);
    if(binFit.sd===0){
      const k=Math.round(binFit.mean);c.beginPath();c.moveTo(binX(k),G.floor);c.lineTo(binX(k),ys[k]);c.stroke();
      circle(c,binX(k),ys[k],4.5,'#cb6743');return;
    }
    const deltas=ys.slice(1).map((y,i)=>y-ys[i]);
    const slopes=ys.map((_,i)=>{
      if(i===0)return deltas[0];if(i===ys.length-1)return deltas[deltas.length-1];
      const a=deltas[i-1],b=deltas[i];return a*b<=0?0:2*a*b/(a+b);
    });
    c.beginPath();c.moveTo(binX(0),ys[0]);
    for(let i=0;i<ys.length-1;i++)c.bezierCurveTo(binX(i)+dx()/3,ys[i]+slopes[i]/3,binX(i+1)-dx()/3,ys[i+1]-slopes[i+1]/3,binX(i+1),ys[i+1]);
    c.stroke();
    for(let k=0;k<P.bins;k++)if(binFit.probabilities[k]>0.0001)circle(c,binX(k),ys[k],Math.max(2.6,Math.min(4,dx()*0.1)),'#cb6743');
  }
  function particlePosition(b,maxScale){
    const age=Math.max(0,simTime-b.birth), step=stepTime();
    const radius=Math.max(2.5,Math.min(6,dx()*0.16));
    const pegR=Math.max(2.1,Math.min(5,dx()*0.105));
    if(age<0.35)return {x:500,y:24+(G.top-radius-pegR-24)*Math.pow(age/0.35,1.5),r:radius};
    const a=(age-0.35)/step;
    if(a<n()){
      const i=Math.floor(a), f=a-i, u=pathNode(b.path,i),v=pathNode(b.path,i+1);
      const arc=Math.min(9,(v.y-u.y)*0.28);
      return {x:u.x+(v.x-u.x)*f,y:u.y+(v.y-u.y)*f-radius-pegR-arc*Math.sin(Math.PI*f),r:radius};
    }
    const f=Math.min(1,(age-0.35-n()*step)/0.5);
    const target=G.floor-(G.floor-G.histTop)*counts[b.bin]/maxScale-radius;
    return {x:binX(b.bin),y:G.exit+(target-G.exit)*f*f,r:radius};
  }
  function lineText(c,text,x,y,size=20,color='#61756f',align='left'){
    c.font='500 '+(size*(c._galtonLabelScale||1))+'px system-ui, sans-serif';c.fillStyle=color;c.textAlign=align;c.fillText(text,x,y);
  }
  function drawScene(c,particles=true){
    const compact=particles&&canvas.clientWidth<560;
    c._galtonLabelScale=compact?Math.min(2.15,620/Math.max(canvas.clientWidth,280)):1;
    c.fillStyle='#ffffff';c.fillRect(0,0,G.width,G.height);
    if(pegLayer)c.drawImage(pegLayer,0,0,1000,550);
    // Funnel and probability labels stay separate from the data chart.
    c.beginPath();c.moveTo(474,12);c.lineTo(526,12);c.lineTo(507,47);c.lineTo(507,66);c.lineTo(493,66);c.lineTo(493,47);c.closePath();
    c.fillStyle='#e5eee9';c.strokeStyle='#7e9d8d';c.lineWidth=2;c.fill();c.stroke();
    lineText(c,t('leftLabel')+' '+fmt(100-P.probability)+'%',82,37,22,'#365b4b');
    lineText(c,t('rightLabel')+' '+fmt(P.probability)+'%',918,37,22,'#365b4b','right');
    const max=scaleMax(), h=G.floor-G.histTop, bw=dx();
    const yFor=value=>G.floor-h*value/max;
    c.fillStyle='#f7f9f8';c.fillRect(G.left,G.histTop,G.right-G.left,h);
    for(let i=0;i<=4;i++){
      const y=G.floor-h*i/4;
      c.strokeStyle='#e1e9e4';c.lineWidth=1;c.beginPath();c.moveTo(G.left,y);c.lineTo(G.right,y);c.stroke();
      const value=max*i/4;
      const axisNumber=compact&&value>=1000?fmt(value/1000,value<10000?1:0)+'k':fmt(value,max<4?1:0);
      lineText(c,axisNumber,G.left-12,y+6,compact?16:17,'#61756f','right');
    }
    lineText(c,t('countAxis'),G.left,540,20);
    for(let k=0;k<P.bins;k++){
      const x=G.left+k*bw;
      if(k===hovered){c.fillStyle='#e1eee6';c.fillRect(x,G.histTop,bw,h);}
      c.fillStyle=k===hovered?'#245a48':'#327965';
      const barHeight=h*counts[k]/max, gap=Math.max(1.2,Math.min(4,bw*0.1));
      if(counts[k])c.fillRect(x+gap,G.floor-barHeight,bw-2*gap,barHeight);
      c.strokeStyle='#cadbd1';c.lineWidth=1;c.beginPath();c.moveTo(x,G.histTop);c.lineTo(x,G.floor);c.stroke();
    }
    c.beginPath();c.moveTo(G.right,G.histTop);c.lineTo(G.right,G.floor);c.stroke();
    // The configured model and optional normal comparison sit behind the fit.
    c.save();c.beginPath();c.rect(G.left,G.histTop-2,G.right-G.left,h+2);c.clip();
    if(landed&&$('show-binomial').checked){
      c.strokeStyle='#365e91';c.lineWidth=2.8;c.setLineDash([7,5]);c.beginPath();
      for(let k=0;k<P.bins;k++){const y=yFor(landed*pmf[k]);if(!k)c.moveTo(binX(k),y);else c.lineTo(binX(k),y);}
      c.stroke();c.setLineDash([]);
      for(let k=0;k<P.bins;k++)circle(c,binX(k),yFor(landed*pmf[k]),Math.max(2,Math.min(3.5,bw*0.08)),'#365e91');
    }
    if(normalBins&&$('show-normal').checked){
      c.strokeStyle='#8a8999';c.lineWidth=2.5;c.setLineDash([10,6]);c.beginPath();
      // Include the fitted mean exactly, even for a very narrow bell.
      const positions=[];for(let j=0;j<=1000;j++)positions.push(-0.5+P.bins*j/1000);
      positions.push(fit.mean);positions.sort((a,b)=>a-b);
      positions.forEach((k,i)=>{const x=binX(k),y=yFor(landed*M.normalPDF(k,fit.mean,fit.sd));if(!i)c.moveTo(x,y);else c.lineTo(x,y);});c.stroke();c.setLineDash([]);
    }
    if(binFit.probabilities&&$('show-fit').checked)drawFittedMasses(c,yFor);
    c.restore();
    if($('show-counts').checked&&(!compact||P.bins<=12)){
      const skip=Math.max(1,Math.ceil(P.bins/25));
      for(let k=0;k<P.bins;k++)if(counts[k]>0&&(k%skip===0||k===hovered)){
        lineText(c,fmt(counts[k]),binX(k),yFor(counts[k])-8,Math.min(18,Math.max(12,bw*0.56)),'#294c3b','center');
      }
    }
    c.strokeStyle='#7e9d8d';c.lineWidth=1.8;c.beginPath();c.moveTo(G.left,G.floor);c.lineTo(G.right,G.floor);c.stroke();
    const tickEvery=Math.max(1,Math.ceil(n()/(compact?6:12)));
    for(let k=0;k<P.bins;k++)if(k%tickEvery===0||k===n())lineText(c,String(k),binX(k),compact?820:804,compact?22:19,'#365b4b','center');
    if(!compact)lineText(c,t('binAxis'),500,836,20,'#61756f','center');
    if(!landed)lineText(c,t(active.length?'waitingToLand':'emptyBoard'),500,670,compact?20:22,'#758a7d','center');
    if($('show-trail').checked&&lastPath){
      const focus=active.length?active[0]:null, path=focus?focus.path:lastPath;
      const reached=focus?Math.max(0,Math.min(n(),(simTime-focus.birth-0.35)/stepTime())):n();
      c.beginPath();c.moveTo(500,G.top-10);
      for(let i=1;i<=Math.floor(reached);i++){const v=pathNode(path,i);c.lineTo(v.x,v.y-10);}
      if(focus){const pos=particlePosition(focus,max);c.lineTo(pos.x,pos.y);}
      c.strokeStyle='#d39b46';c.lineWidth=3;c.globalAlpha=0.6;c.stroke();c.globalAlpha=1;
    }
    if(particles)for(const b of active){
      const pos=particlePosition(b,max);
      circle(c,pos.x,pos.y,pos.r,'#e6a54c');
      if(pos.r>3.5)circle(c,pos.x-pos.r*0.25,pos.y-pos.r*0.28,pos.r*0.25,'#ffe2a0');
    }
    if(hovered>=0){
      const label=t('hoverBin')+' '+hovered+': '+fmt(counts[hovered])+' '+t('hoverCount');
      c.font='600 '+(20*c._galtonLabelScale)+'px system-ui, sans-serif';const w=c.measureText(label).width+28;
      const x=Math.max(80,Math.min(920-w,binX(hovered)-w/2));
      c.fillStyle='#173d36';c.fillRect(x,488,w,36*c._galtonLabelScale);lineText(c,label,x+14,488+25*c._galtonLabelScale,20,'white');
    }
    c._galtonLabelScale=1;
  }
  function draw(){
    ctx.setTransform(canvas.width/G.width,0,0,canvas.height/G.height,0,0);
    drawScene(ctx);
  }
  function resize(){
    const size=$('canvas-wrap').getBoundingClientRect();
    const ratio=Math.min(2,window.devicePixelRatio||1);
    const w=Math.max(800,Math.round(size.width*ratio));
    canvas.width=w;canvas.height=Math.round(w*G.height/G.width);requestDraw();
  }
  function toast(key){
    const el=$('message');el.textContent=t(key);el.hidden=false;
    clearTimeout(messageTimer);messageTimer=setTimeout(()=>{el.hidden=true;},6000);
  }
  function download(blob,name){
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
  }
  function exportCSV(){
    if(!landed){toast('exportEmpty');return;}
    const header=['bin_k','observed_count','observed_fraction','fitted_binomial_probability','fitted_binomial_expected_count','configured_binomial_probability','configured_binomial_expected_count','normal_interval_probability','normal_interval_expected_count','rows_n','configured_probability_right','target_balls','landed_balls','estimated_probability_right','fitted_binomial_mean','fitted_binomial_sd','fitted_binomial_variance','fitted_binomial_skewness','empirical_mean','empirical_sd','empirical_variance','empirical_skewness','configured_mean','configured_sd','configured_skewness'];
    const theoreticalSd=Math.sqrt(n()*p()*(1-p()));
    const suffix=[n(),p(),P.total,landed,binFit.pHat,binFit.mean,binFit.sd,binFit.variance,binFit.skewness,fit.mean,fit.sd,fit.variance,fit.skewness,n()*p(),theoreticalSd,theoreticalSd>0?(1-2*p())/theoreticalSd:null];
    const rows=[header.join(',')];
    for(let k=0;k<P.bins;k++)rows.push([k,counts[k],counts[k]/landed,binFit.probabilities[k],binFit.probabilities[k]*landed,pmf[k],pmf[k]*landed,normalBins?normalBins.probabilities[k]:'',normalBins?normalBins.counts[k]:'',...suffix].join(','));
    if(normalBins)rows.push(['outside_board',0,0,0,0,0,0,normalBins.outsideProbability,normalBins.outsideCount,...suffix].join(','));
    download(new Blob(['\ufeff'+rows.join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'}),'Galton_results.csv');toast('csvSaved');
  }
  function exportPNG(){
    if(!landed){toast('exportEmpty');return;}
    const out=document.createElement('canvas');out.width=1800;out.height=2000;
    const c=out.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,out.width,out.height);
    lineText(c,t('pngTitle'),90,82,42,'#173d36');
    lineText(c,t('pngParameters',{n:n(),p:fmt(p(),2),N:fmt(landed)}),90,128,26);
    c.save();c.translate(0,155);c.scale(1.8,1.8);const old=hovered;hovered=-1;drawScene(c,false);hovered=old;c.restore();
    lineText(c,t('pngFit',{p:fmt(binFit.pHat,4),mean:fmt(binFit.mean,4),sd:fmt(binFit.sd,4),skew:fmt(binFit.skewness,4)}),90,1740,28,'#173d36');
    lineText(c,t('pngEmpirical',{sd:fmt(fit.sd,4),skew:fmt(fit.skewness,4)}),90,1790,25);
    const labels=[[t('drawLegend'),'#327965']];
    if($('show-fit').checked)labels.push([t('fittedLegend'),'#cb6743']);
    if($('show-binomial').checked)labels.push([t('binomialLegend'),'#365e91']);
    if($('show-normal').checked&&normalBins)labels.push([t('normalLegend'),'#8a8999']);
    labels.forEach((item,i)=>lineText(c,item[0],90+(i%2)*820,1850+Math.floor(i/2)*42,24,item[1]));
    lineText(c,'© Paweł Dłotko',90,1960,22);
    out.toBlob(blob=>{if(blob){download(blob,'Galton_board.png');toast('pngSaved');}else toast('exportError');},'image/png');
  }
  function applySetting(key,value){
    loadSerial++;
    if(P[key]===value)return;
    P[key]=value; $(key).value=value;$(key+'-number').value=value;
    settingsNotes();
    if(key==='rate'){accumulator=0;return;}
    resetExperiment();
  }
  for(const key of Object.keys(LIMITS)){
    $(key).addEventListener('input',()=>applySetting(key,Number($(key).value)));
    const input=$(key+'-number');
    const validate=()=>{
      const value=Number(input.value),[min,max]=LIMITS[key];
      const valid=input.value.trim()!==''&&Number.isFinite(value)&&Number.isInteger(value)&&value>=min&&value<=max;
      input.setAttribute('aria-invalid',String(!valid));
      input.setCustomValidity(valid?'':t('rangeError',{min:min,max:max}));
      if(valid)applySetting(key,value);
      return valid;
    };
    input.addEventListener('input',validate);
    input.addEventListener('change',()=>{if(!validate())input.reportValidity();});
    input.addEventListener('blur',()=>{if(!validate()){input.value=P[key];input.removeAttribute('aria-invalid');input.setCustomValidity('');}});
  }
  $('start-btn').addEventListener('click',start);
  $('pause-btn').addEventListener('click',pause);
  $('finish-btn').addEventListener('click',finish);
  $('clear-btn').addEventListener('click',resetExperiment);
  $('reset-btn').addEventListener('click',()=>{
    loadSerial++; Object.assign(P,DEFAULTS);syncControls();
    $('show-fit').checked=true;$('show-normal').checked=false;$('show-binomial').checked=false;$('show-trail').checked=false;$('show-counts').checked=true;
    resetExperiment();finish();
  });

  for(const id of ['show-fit','show-normal','show-binomial','show-trail','show-counts'])$(id).addEventListener('change',()=>{updateComparisons();requestDraw();});
  $('lang-pl').addEventListener('click',()=>setLanguage('pl'));
  $('lang-en').addEventListener('click',()=>setLanguage('en'));
  $('save-csv').addEventListener('click',()=>{try{exportCSV();}catch(_){toast('exportError');}});
  $('save-png').addEventListener('click',()=>{try{exportPNG();}catch(_){toast('exportError');}});
  $('data-details').addEventListener('toggle',()=>{if($('data-details').open)updateTable();});
  canvas.addEventListener('pointermove',ev=>{
    const rect=canvas.getBoundingClientRect(),x=(ev.clientX-rect.left)*1000/rect.width,y=(ev.clientY-rect.top)*850/rect.height;
    const k=x>=G.left&&x<G.right&&y>=G.histTop&&y<G.floor?Math.floor((x-G.left)/dx()):-1;
    if(k!==hovered){hovered=k;requestDraw();}
  });
  canvas.addEventListener('pointerleave',()=>{hovered=-1;requestDraw();});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&mode==='running'){mode='paused';lastFrame=0;updateHUD();}
  });
  const source=document.createElement('p');source.className='hint';
  const sourceLabel=document.createElement('span');sourceLabel.dataset.i18n='sourcesLabel';source.appendChild(sourceLabel);source.append(' ');
  const link=document.createElement('a');link.href='https://www.itl.nist.gov/div898/handbook/eda/section3/eda366i.htm';link.textContent='NIST · Binomial Distribution';link.target='_blank';link.rel='noopener';source.appendChild(link);
  document.querySelector('#model .model-content').appendChild(source);
  const caption=document.createElement('p');caption.className='mobile-chart-note';caption.dataset.i18n='mobileChartNote';
  $('canvas-wrap').after(caption);
  Object.assign(TEXT.pl,{resourcesTitle:'Eksperymenty i materiały',catalogueHint:'Wczytaj własny katalog JSON przygotowany w notebooku. Zmiana katalogu ustawi jego parametry początkowe.',loadCatalogue:'Wczytaj katalog JSON',saveCatalogue:'Pobierz bieżący katalog'});
  Object.assign(TEXT.en,{resourcesTitle:'Experiments and resources',catalogueHint:'Load a JSON catalogue prepared in the notebook. Loading a catalogue applies its default parameters.',loadCatalogue:'Load JSON catalogue',saveCatalogue:'Download current catalogue'});
  function catalogueStatus(error='') {
    const el=$('catalogue-status');el.dataset.error=String(Boolean(error));
    el.textContent=error||(lang==='pl'?'Przykłady w katalogu: ':'Presets in catalogue: ')+catalogue.presets.length;
  }
  function createPresets(){
    $('presets').replaceChildren();
    for(const preset of catalogue.presets){
      const button=document.createElement('button');button.type='button';button.dataset.preset=preset.id;button.textContent=preset.name[lang];
      button.addEventListener('click',()=>{loadSerial++;Object.assign(P,preset.parameters);syncControls();resetExperiment();finish();});
      $('presets').appendChild(button);
    }
  }
  function applyCatalogue(raw){
    const next=C.validate(raw);
    catalogue=next;DEFAULTS=next.defaults;PRESETS=Object.fromEntries(next.presets.map(pr=>[pr.id,pr.parameters]));
    loadSerial++;Object.assign(P,DEFAULTS);createPresets();syncControls();resetExperiment();finish();catalogueStatus();
  }
  $('load-catalogue').addEventListener('click',()=>$('catalogue-file').click());
  $('catalogue-file').addEventListener('change',async event=>{
    const file=event.target.files&&event.target.files[0];if(!file)return;
    const mine=++loadSerial;
    try{
      if(file.size>1000000)throw new Error('1 MB');
      const raw=JSON.parse(await file.text());
      if(mine!==loadSerial)return;
      applyCatalogue(raw);
    }catch(error){if(mine===loadSerial)catalogueStatus(lang==='pl'?'Nieprawidłowy katalog. Wybierz JSON Galtona (maks. 1 MB).':'Invalid catalogue. Choose a Galton JSON catalogue (max. 1 MB).');}
    finally{event.target.value='';}
  });
  $('save-catalogue').addEventListener('click',()=>download(new Blob([JSON.stringify(catalogue,null,2)+'\n'],{type:'application/json'}),'Galton.config.json'));
  window.GaltonCatalogueApp=Object.freeze({getCatalogue:()=>JSON.parse(JSON.stringify(catalogue)),loadCatalogue:applyCatalogue});
  createPresets();
  syncControls();resetExperiment();setLanguage(lang);resize();
  if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe($('canvas-wrap'));
  else window.addEventListener('resize',resize);
  finish();
  // Read-only snapshot for accessibility integrations and numerical verification.
  Object.defineProperty(window,'GaltonState',{value:()=>({parameters:Object.assign({},P),mode:mode,counts:counts.slice(),landed:landed,launched:launched,inFlight:active.length,fit:Object.assign({},fit),binomialFit:Object.assign({},binFit,{probabilities:binFit.probabilities?binFit.probabilities.slice():null}),normalOutside:normalBins?normalBins.outsideProbability:null}),writable:false});
})().catch(error=>{
  const el=document.getElementById('catalogue-status');
  el.dataset.error='true';
  el.textContent='Nie można wczytać danych Galtona. Sprawdź pliki paczki i uruchom stronę przez HTTP (python start_local.py). / Cannot load Galton data. Check package files and use a local HTTP server.';
  console.error(error);
});
