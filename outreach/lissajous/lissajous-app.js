(async function () {
  'use strict';
  const assetBase = new URL('.', document.currentScript.src);
  const C = window.LissajousCatalogue;
  const response = await fetch(new URL('Lissajous.config.json', assetBase));
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const catalogueText = await response.text();
  if (catalogueText.length > 1000000) throw new Error('Catalogue exceeds 1 MB');
  let catalogue = C.validate(JSON.parse(catalogueText));
  let loadSerial = 0;
  const M = window.HarmonographMath;
  const $ = id => document.getElementById(id);
  const STORAGE = 'pawel-dlotko-harmonograph-v1';
  let BASE = catalogue.defaults;
  const TEXT = {
    pl: {
      title:'Harmonograf',subtitle:'Dwa wahadła · krzywe Lissajous',drawing:'Twój rysunek',settings:'Ustawienia',
      animate:'Rysuj od początku',pause:'Pauza',resume:'Wznów',showAll:'Pokaż cały rysunek',progress:'Przebieg rysowania',speed:'Tempo animacji',guides:'Pokaż ruch X / Y',
      frequency:'Częstotliwości X : Y',ratioSlider:'Proporcja X : Y (stałe X)',phaseDifference:'Początkowa różnica faz (Y − X)',phaseY:'Faza wahadła Y',phaseX:'Faza wahadła X',damping:'Tłumienie X i Y',dampingX:'Tłumienie X',dampingY:'Tłumienie Y',duration:'Długość rysunku',durationHint:'Liczba pełnych drgań wahadła X.',
      color:'Kolor pisaka',width:'Grubość pisaka',advanced:'Dopasuj do harmonografu',amplitudeX:'Amplituda X',amplitudeY:'Amplituda Y',separateDecay:'Osobne tłumienie w osi Y',decayUnit:'Oba współczynniki tłumienia odnoszą się do czasu mierzonego w okresach X.',
      saveSettings:'Zapisz ustawienia',loadSettings:'Wczytaj ustawienia',savePNG:'Zapisz PNG',saveSVG:'Zapisz SVG',reset:'Reset',
      examples:'Spróbuj innego kształtu',examplesHint:'Wybierz przykład i zmień ustawienia.',howTo:'Jak to działa i jak dopasować prawdziwe wahadła?',
      tryTitle:'Co warto sprawdzić?',tryText:'Zacznij od 1:1 i tłumienia 0. Zmiana fazy zamienia odcinek w elipsę lub okrąg. Potem wybierz 2:3. Dodaj tłumienie, aby kolejne obiegi zbliżały się do środka.',detuneText:'Spróbuj też 2:3.01. Małe rozstrojenie zmienia wzór podczas kolejnych drgań.',speedText:'Tempo zmienia tylko szybkość animacji. Kształt i eksportowany pełny rysunek pozostają takie same.',
      matchTitle:'Dopasuj rzeczywisty rysunek',matchText:'Zmierz okresy obu wahadeł. Stosunek częstotliwości jest odwrotnością stosunku okresów: fY / fX = TX / TY. Następnie dopasuj fazy, amplitudy i tłumienie. Przykład: TX = 2 s, TY = 1⅓ s daje X:Y = 2:3.',halfText:'Jeśli amplituda spada o połowę w ciągu 10 okresów X, wpisz tłumienie około 0.0693. Osobne tłumienie Y znajdziesz w ustawieniach rozwijanych.',
      modelLimit:'To model dwóch prostopadłych, tłumionych drgań. Duże wychylenia, sprzężenia wahadeł i tarcie pisaka mogą zmieniać ślad rzeczywistego urządzenia.',
      modelTitle:'Model matematyczny',modelText:'u to czas w okresach wahadła X, r = fY / fX. Częstotliwości oznaczają obserwowane drgania. Fazy w równaniu są w radianach, a w panelu — w stopniach. Amplitudy i grubość pisaka mają skalę umowną.',
      exportText:'PNG i SVG zawierają cały rysunek, bez pomocniczych osi. PNG ma 2400 × 2400 pikseli. SVG zachowuje wektorową linię oraz parametry modelu w metadanych.',
      sources:'Źródła modelu:',offline:'Działa także bez internetu.',full:'Cały rysunek',running:'Rysowanie',paused:'Pauza',
      ratioNote:r=>'Y: '+r+' drgania na 1 drganie X.',decayNote:(x,y)=>'Po 20 drganiach X amplituda: '+(y===null?x+'%.':'X '+x+'%, Y '+y+'%.'),
      maxDuration:n=>'Dla tego stosunku częstotliwości długość ograniczono do '+n+' drgań X, aby zachować płynną linię.',
      invalid:'Sprawdź wartość: częstotliwości 0.25–12, amplitudy 0–1, tłumienie 0–1, grubość 0.3–8.',
      loaded:'Ustawienia wczytane. Pokazano cały rysunek.',invalidFile:'Ten plik nie zawiera poprawnych ustawień harmonografu.',fileLarge:'Plik ustawień jest zbyt duży (maks. 100 kB).',
      savedPNG:'Zapisano cały rysunek jako PNG.',savedSVG:'Zapisano cały rysunek jako SVG.',savedSettings:'Zapisano parametry harmonografu.',exportFailed:'Nie udało się zapisać pliku. Spróbuj ponownie.',
      canvasLabel:'Pełny lub częściowy rysunek dwóch tłumionych drgań',phaseXLabel:'Faza X w stopniach',phaseYLabel:'Faza Y w stopniach',cyclesLabel:'Liczba drgań X',dampingLabel:'Współczynnik tłumienia',settingsFile:'Plik ustawień JSON',
      circle:'Okrąg',eight:'Ósemka',lissajous:'Lissajous 2:3',spiral:'Spirala',rose:'Rozeta',harmonograph:'Harmonograf',colors:['Granat','Zieleń','Fiolet','Malina','Grafit']
    },
    en: {
      title:'Harmonograph',subtitle:'Two pendulums · Lissajous curves',drawing:'Your drawing',settings:'Settings',
      animate:'Draw from start',pause:'Pause',resume:'Resume',showAll:'Show full drawing',progress:'Drawing progress',speed:'Animation speed',guides:'Show X / Y motion',
      frequency:'Frequencies X : Y',ratioSlider:'X : Y ratio (fixed X)',phaseDifference:'Initial phase difference (Y − X)',phaseY:'Y pendulum phase',phaseX:'X pendulum phase',damping:'X and Y damping',dampingX:'X damping',dampingY:'Y damping',duration:'Drawing duration',durationHint:'Number of complete X pendulum oscillations.',
      color:'Pen colour',width:'Pen width',advanced:'Match your harmonograph',amplitudeX:'X amplitude',amplitudeY:'Y amplitude',separateDecay:'Separate damping for Y',decayUnit:'Both damping coefficients use time measured in X periods.',
      saveSettings:'Save settings',loadSettings:'Load settings',savePNG:'Save PNG',saveSVG:'Save SVG',reset:'Reset',
      examples:'Try another shape',examplesHint:'Choose an example, then change the settings.',howTo:'How does it work, and how can I match real pendulums?',
      tryTitle:'What can you explore?',tryText:'Start with 1:1 and zero damping. Change the phase to turn a line into an ellipse or circle. Then try 2:3. Add damping to make successive loops approach the centre.',detuneText:'Also try 2:3.01. A small frequency mismatch changes the pattern over successive oscillations.',speedText:'Speed only changes the animation. The shape and exported full drawing stay the same.',
      matchTitle:'Match a real drawing',matchText:'Measure both pendulum periods. The frequency ratio is the inverse period ratio: fY / fX = TX / TY. Then match the phases, amplitudes and damping. For example, TX = 2 s and TY = 1⅓ s give X:Y = 2:3.',halfText:'If the amplitude halves over 10 X periods, enter a damping coefficient of about 0.0693. Separate Y damping is available in the expandable settings.',
      modelLimit:'This is a model of two perpendicular damped oscillations. Large swings, pendulum coupling and pen friction may change the trace of a physical machine.',
      modelTitle:'Mathematical model',modelText:'u is time in X pendulum periods and r = fY / fX. Frequencies describe the observed oscillations. Phases are in radians in the equations and degrees in the controls. Amplitudes and pen width use relative units.',
      exportText:'PNG and SVG contain the full drawing without guide axes. PNG is 2400 × 2400 pixels. SVG keeps the vector line and model parameters in its metadata.',
      sources:'Model sources:',offline:'Works offline, too.',full:'Full drawing',running:'Drawing',paused:'Paused',
      ratioNote:r=>'Y: '+r+' oscillations per 1 X oscillation.',decayNote:(x,y)=>'After 20 X periods, amplitude: '+(y===null?x+'%.':'X '+x+'%, Y '+y+'%.'),
      maxDuration:n=>'At this frequency ratio, duration is limited to '+n+' X oscillations to keep the line smooth.',
      invalid:'Check the value: frequencies 0.25–12, amplitudes 0–1, damping 0–1, width 0.3–8.',
      loaded:'Settings loaded. The full drawing is shown.',invalidFile:'This file does not contain valid harmonograph settings.',fileLarge:'The settings file is too large (max. 100 kB).',
      savedPNG:'Saved the full drawing as PNG.',savedSVG:'Saved the full drawing as SVG.',savedSettings:'Saved harmonograph parameters.',exportFailed:'Could not save the file. Please try again.',
      canvasLabel:'Full or partial drawing of two damped oscillations',phaseXLabel:'X phase in degrees',phaseYLabel:'Y phase in degrees',cyclesLabel:'Number of X oscillations',dampingLabel:'Damping coefficient',settingsFile:'JSON settings file',
      circle:'Circle',eight:'Figure eight',lissajous:'Lissajous 2:3',spiral:'Spiral',rose:'Rosette',harmonograph:'Harmonograph',colors:['Navy','Green','Purple','Raspberry','Graphite']
    }
  };
  let PRESETS = catalogue.presets;
  let params = M.normalizeParams(BASE), lang = 'pl', separateDecay = catalogue.separateDecay, activePreset = '';
  let curve, fraction = 1, running = false, rafId = 0, previousTime = null, lastPainted = 0, refreshId = 0;
  let speed = 4, showGuides = false, pixelSize = 0;
  const canvas = $('drawing-canvas'), motion = $('motion-canvas');
  const ctx = canvas.getContext('2d'), motionCtx = motion.getContext('2d');
  const format = (value, digits=3) => Number(value).toLocaleString(lang==='pl'?'pl-PL':'en-GB',{maximumFractionDigits:digits});
  const t = key => TEXT[lang][key];
  function message(value, error=false) {
    $('message').textContent = value;
    $('message').hidden = !value;
    $('message').classList.toggle('error', error);
  }
  function persist() {
    try {localStorage.setItem(STORAGE,JSON.stringify({params,lang,separateDecay,showGuides,speed}));} catch (_) {}
  }
  function readStored() {
    try {
      const saved=JSON.parse(localStorage.getItem(STORAGE)||'null');
      if(saved) {
        const proposed=M.normalizeParams(saved.params);
        if(!M.getTiming(proposed).overBudget)params=proposed;
        lang=saved.lang==='en'?'en':'pl';
        separateDecay=saved.separateDecay===true;
        showGuides=saved.showGuides===true;
        speed=[0.5,1,2,4,8,16].includes(saved.speed)?saved.speed:4;
      }
    } catch (_) {}
    const pageLanguage=document.documentElement.dataset.defaultLanguage;
    if(pageLanguage==='pl'||pageLanguage==='en')lang=pageLanguage;
    const requested=new URLSearchParams(location.search).get('lang');
    if(requested==='pl'||requested==='en')lang=requested;
    if(!separateDecay)params=M.normalizeParams(Object.assign({},params,{decayY:params.decayX}));
  }
  function stop() {
    running=false;
    if(rafId)cancelAnimationFrame(rafId);
    rafId=0;previousTime=null;
  }
  function syncTransport() {
    $('pause').disabled=!running && (fraction<=0 || fraction>=1);
    $('pause').textContent=running?t('pause'):t('resume');
    $('drawing-status').textContent=running?t('running'):(fraction>=1?t('full'):t('paused'));
    $('progress').value=String(Math.round(fraction*1000));
    $('progress').setAttribute('aria-valuetext',Math.round(fraction*100)+'%');
    $('progress-value').value=Math.round(fraction*100)+'%';
  }
  function setLanguage(value) {
    lang=value;
    document.documentElement.lang=lang;
    document.title=t('title')+' · Lissajous';
    document.querySelectorAll('[data-i18n]').forEach(el=>{el.textContent=t(el.dataset.i18n);});
    $('lang-pl').setAttribute('aria-pressed',String(lang==='pl'));
    $('lang-en').setAttribute('aria-pressed',String(lang==='en'));
    $('drawing-canvas').setAttribute('aria-label',t('canvasLabel'));
    $('speed').setAttribute('aria-label',t('speed'));
    $('speed').title=t('speed');
    $('pen-color').setAttribute('aria-label',t('color'));
    $('phaseX-number').setAttribute('aria-label',t('phaseXLabel'));
    $('phaseY-number').setAttribute('aria-label',t('phaseYLabel'));
    $('cycles-number').setAttribute('aria-label',t('cyclesLabel'));
    $('decayX-number').setAttribute('aria-label',t('dampingLabel'));
    $('decayY-number').setAttribute('aria-label',t('dampingY'));
    $('amplitudeX-number').setAttribute('aria-label',t('amplitudeX'));
    $('amplitudeY-number').setAttribute('aria-label',t('amplitudeY'));
    $('settings-file').setAttribute('aria-label',t('settingsFile'));
    document.querySelectorAll('[data-color]').forEach((el,i)=>el.setAttribute('aria-label',t('colors')[i]));
    document.querySelectorAll('[data-preset]').forEach(el=>{el.querySelector('span').textContent=PRESETS.find(pr=>pr.id===el.dataset.preset).name[lang];});
    message('');
    catalogueStatus();syncControls();syncTransport();persist();
  }
  function durationLimit(p) {
    return Math.min(80,Math.floor(M.getTiming(p).maxCycles*10)/10);
  }
  function syncControls() {
    const limit=durationLimit(params);
    $('cycles').max=String(limit);$('cycles-number').max=String(limit);
    document.querySelectorAll('[data-param]').forEach(el=>{
      const value=params[el.dataset.param];
      if(el!==document.activeElement)el.value=String(el.dataset.transform==='square'?Math.sqrt(value)*1000:value);
      if(el.dataset.transform==='square')el.setAttribute('aria-valuetext',format(value,4));
      el.removeAttribute('aria-invalid');
    });
    const phaseDifference=(Math.round((params.phaseYDeg-params.phaseXDeg+360)*10)%3600)/10;
    const phaseText=format(phaseDifference,1)+'°';
    $('phase-difference').value=String(phaseDifference);
    $('phase-difference').setAttribute('aria-valuetext',phaseText);
    $('phase-difference-value').value=phaseText;
    $('pen-color').value=params.color;
    $('separate-decay').checked=separateDecay;
    $('decayY-control').hidden=!separateDecay;
    $('decay-label').textContent=t(separateDecay?'dampingX':'damping');
    $('width-value').value=format(params.penWidth,1);
    $('ratio-badge').textContent=format(params.freqX,3)+' : '+format(params.freqY,3);
    const ratioText=t('ratioNote')(format(params.freqY/params.freqX,4));
    $('ratio-note').textContent=ratioText;
    $('frequency-ratio').setAttribute('aria-valuetext',ratioText);
    const percentX=format(Math.exp(-params.decayX*20)*100,1);
    const percentY=separateDecay?format(Math.exp(-params.decayY*20)*100,1):null;
    $('decay-note').textContent=t('decayNote')(percentX,percentY);
    $('guides').checked=showGuides;$('speed').value=String(speed);
    document.querySelectorAll('[data-ratio]').forEach(el=>{
      const pair=el.dataset.ratio.split(',').map(Number);
      el.setAttribute('aria-pressed',String(Math.abs(pair[1]/pair[0]-params.freqY/params.freqX)<1e-10));
    });
    document.querySelectorAll('[data-color]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.color.toLowerCase()===params.color.toLowerCase())));
    document.querySelectorAll('[data-preset]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.preset===activePreset)));
  }
  function prepare(context,size,white) {
    context.setTransform(size/1000,0,0,size/1000,0,0);
    context.clearRect(0,0,1000,1000);
    if(white){context.fillStyle='#ffffff';context.fillRect(0,0,1000,1000);}
  }
  function strokeRange(context,start,end,partial=false) {
    if(!curve)return;
    context.strokeStyle=params.color;context.fillStyle=params.color;
    context.lineWidth=params.penWidth;context.lineCap='round';context.lineJoin='round';
    const first=M.toCanvas(curve.points[start]);
    context.beginPath();context.moveTo(first.x,first.y);
    for(let i=start+1;i<=end;i++){const pt=M.toCanvas(curve.points[i]);context.lineTo(pt.x,pt.y);}
    if(partial){const pt=M.toCanvas(M.pointAt(params,params.cycles*fraction));context.lineTo(pt.x,pt.y);}
    context.stroke();
    if(start===end&&!partial){context.beginPath();context.arc(first.x,first.y,params.penWidth/2,0,2*Math.PI);context.fill();}
  }
  function renderTrace() {
    prepare(ctx,pixelSize,true);
    if(!curve)return;
    const end=Math.floor(fraction*(curve.points.length-1));
    strokeRange(ctx,0,end,fraction>0&&fraction<1);
    lastPainted=end;
    renderMotion();syncTransport();
  }
  function renderMotion() {
    prepare(motionCtx,pixelSize,false);
    if(!curve)return;
    const pt=M.toCanvas(M.pointAt(params,params.cycles*fraction));
    if(showGuides) {
      motionCtx.lineWidth=1.5;motionCtx.strokeStyle='#d5dfda';
      motionCtx.beginPath();motionCtx.moveTo(80,48);motionCtx.lineTo(920,48);motionCtx.moveTo(48,80);motionCtx.lineTo(48,920);motionCtx.stroke();
      motionCtx.setLineDash([5,7]);motionCtx.strokeStyle='#a9bdb4';motionCtx.beginPath();motionCtx.moveTo(pt.x,48);motionCtx.lineTo(pt.x,pt.y);motionCtx.lineTo(48,pt.y);motionCtx.stroke();motionCtx.setLineDash([]);
      motionCtx.font='500 18px system-ui';motionCtx.textAlign='center';motionCtx.fillStyle='#7a558d';motionCtx.fillText('X',950,54);
      motionCtx.beginPath();motionCtx.arc(pt.x,48,7,0,Math.PI*2);motionCtx.fill();
      motionCtx.fillStyle='#197568';motionCtx.fillText('Y',48,960);
      motionCtx.beginPath();motionCtx.arc(48,pt.y,7,0,Math.PI*2);motionCtx.fill();
    }
    if(running||fraction<1||showGuides) {
      motionCtx.fillStyle='#fff';motionCtx.strokeStyle=params.color;motionCtx.lineWidth=3;
      motionCtx.beginPath();motionCtx.arc(pt.x,pt.y,7,0,Math.PI*2);motionCtx.fill();motionCtx.stroke();
    }
  }
  function resize() {
    const width=$('canvas-wrap').getBoundingClientRect().width;
    const next=Math.max(1,Math.min(2400,Math.round(width*(window.devicePixelRatio||1))));
    if(next===pixelSize)return;
    pixelSize=next;
    canvas.width=canvas.height=next;motion.width=motion.height=next;
    renderTrace();
  }
  function rebuild() {
    refreshId=0;
    curve=M.generateCurve(params);
    fraction=1;
    renderTrace();
  }
  function replaceParams(proposal,options={}) {
    loadSerial++;
    let next=M.normalizeParams(proposal);
    if(!separateDecay)next=M.normalizeParams(Object.assign({},next,{decayY:next.decayX}));
    const limit=durationLimit(next);
    let limited=false;
    if(next.cycles>limit){next=M.normalizeParams(Object.assign({},next,{cycles:limit}));limited=true;}
    params=next;activePreset=options.preset||'';
    stop();fraction=1;message(limited?t('maxDuration')(format(limit,1)):'');
    syncControls();syncTransport();persist();
    if(refreshId)cancelAnimationFrame(refreshId);
    refreshId=requestAnimationFrame(rebuild);
  }
  function ensureCurve() {
    if(refreshId){cancelAnimationFrame(refreshId);refreshId=0;curve=M.generateCurve(params);renderTrace();}
    return curve;
  }
  function all() {
    stop();ensureCurve();fraction=1;renderTrace();
  }
  function frame(now) {
    if(!running)return;
    if(previousTime!==null)fraction=Math.min(1,fraction+Math.min((now-previousTime)/1000,0.15)*speed/params.cycles);
    previousTime=now;
    const end=Math.floor(fraction*(curve.points.length-1));
    if(end>lastPainted){strokeRange(ctx,lastPainted,end);lastPainted=end;}
    renderMotion();syncTransport();
    if(fraction>=1){stop();renderTrace();return;}
    rafId=requestAnimationFrame(frame);
  }
  function start(fromBeginning) {
    stop();ensureCurve();
    if(fromBeginning||fraction>=1)fraction=0;
    renderTrace();running=true;syncTransport();
    rafId=requestAnimationFrame(frame);
  }
  function pause() {
    if(running){stop();renderTrace();}
    else if(fraction<1)start(false);
  }
  function download(blob,name) {
    const link=document.createElement('a');
    const url=URL.createObjectURL(blob);
    link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function filename(extension) {
    const ratio=String(params.freqX).replace('.','p')+'-'+String(params.freqY).replace('.','p');
    return 'Harmonograph_'+ratio+'.'+extension;
  }
  function exportSVG() {
    try {
      ensureCurve();
      const svg=M.exportSVG(params,curve,{title:t('title')+' · '+params.freqX+':'+params.freqY,description:t('exportText')+' © Paweł Dłotko'});
      download(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}),filename('svg'));
      message(t('savedSVG'));
    } catch(_){message(t('exportFailed'),true);}
  }
  function exportPNG() {
    ensureCurve();
    const output=document.createElement('canvas');output.width=output.height=2400;
    const context=output.getContext('2d');prepare(context,2400,true);
    strokeRange(context,0,curve.points.length-1);
    const name=filename('png');
    $('save-png').disabled=true;
    output.toBlob(blob=>{
      $('save-png').disabled=false;
      if(blob){download(blob,name);message(t('savedPNG'));}
      else message(t('exportFailed'),true);
    },'image/png');
  }
  function saveSettings() {
    const data={schemaVersion:1,model:'two-damped-orthogonal-oscillators-v1',timeUnit:'X-periods',params,separateDecay};
    download(new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'}),filename('json'));
    message(t('savedSettings'));
  }
  async function loadSettings(event) {
    const file=event.target.files&&event.target.files[0];
    if(!file)return;
    const mine=++loadSerial;
    try {
      if(file.size>100000)throw new Error('large');
      const data=JSON.parse(await file.text());
      if(mine!==loadSerial)return;
      if(!data||!data.params||typeof data.params!=='object'||Array.isArray(data.params))throw new Error('invalid');
      if(data.schemaVersion!==1||data.model!=='two-damped-orthogonal-oscillators-v1'||data.timeUnit!=='X-periods'||typeof data.separateDecay!=='boolean')throw new Error('invalid');
      const next=M.normalizeParams(data.params);
      if(M.getTiming(next).overBudget)throw new Error('invalid');
      separateDecay=data.separateDecay;
      replaceParams(next);message(t('loaded'));
    } catch(error) {if(mine===loadSerial)message(t(error.message==='large'?'fileLarge':'invalidFile'),true);}
    finally {event.target.value='';}
  }
  function createPresets() {
    const ns='http://www.w3.org/2000/svg';
    $('presets').replaceChildren();
    PRESETS.forEach(preset=>{
      const p=M.normalizeParams(preset.params);
      const generated=M.generateCurve(p);
      const button=document.createElement('button');button.type='button';button.className='preset';button.dataset.preset=preset.id;
      const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 1000 1000');svg.setAttribute('aria-hidden','true');
      const path=document.createElementNS(ns,'path');
      path.setAttribute('d',generated.points.filter((_,i)=>i===generated.points.length-1||i%Math.max(1,Math.ceil(generated.points.length/1200))===0).map((point,i)=>{const q=M.toCanvas(point);return (i?'L':'M')+q.x.toFixed(1)+' '+q.y.toFixed(1);}).join(''));
      path.setAttribute('fill','none');path.setAttribute('stroke','#365d6e');path.setAttribute('stroke-width',preset.params.decayX?4:8);path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');
      svg.appendChild(path);
      const label=document.createElement('span');label.textContent=preset.name[lang];button.append(svg,label);
      button.addEventListener('click',()=>{
        separateDecay=preset.separateDecay;
        const proposal=preset.preservePen?{...preset.params,color:params.color,penWidth:params.penWidth}:preset.params;
        replaceParams(proposal,{preset:preset.id});
        if(window.innerWidth<=690)$('drawing-title').scrollIntoView({block:'start',behavior:'auto'});
      });
      $('presets').appendChild(button);
    });
  }
  document.querySelectorAll('[data-param]').forEach(input=>{
    const update=()=>{
      const value=input.valueAsNumber;
      if(!Number.isFinite(value))return;
      const actual=input.dataset.transform==='square'?Math.round((value/1000)**2*1e6)/1e6:value;
      const proposal=Object.assign({},params,{[input.dataset.param]:actual});
      try {replaceParams(proposal);}
      catch(_){input.setAttribute('aria-invalid','true');message(t('invalid'),true);}
    };
    input.addEventListener('input',update);
    input.addEventListener('change',update);
    input.addEventListener('blur',()=>{const value=params[input.dataset.param];input.value=String(input.dataset.transform==='square'?Math.sqrt(value)*1000:value);input.removeAttribute('aria-invalid');});
  });
  $('phase-difference').addEventListener('input',event=>{
    replaceParams(Object.assign({},params,{phaseYDeg:params.phaseXDeg+event.target.valueAsNumber}));
  });
  document.querySelectorAll('[data-ratio]').forEach(button=>button.addEventListener('click',()=>{
    const values=button.dataset.ratio.split(',').map(Number);replaceParams(Object.assign({},params,{freqX:values[0],freqY:values[1]}));
  }));
  document.querySelectorAll('[data-color]').forEach(button=>button.addEventListener('click',()=>replaceParams(Object.assign({},params,{color:button.dataset.color}),{preset:activePreset})));
  $('pen-color').addEventListener('input',event=>replaceParams(Object.assign({},params,{color:event.target.value}),{preset:activePreset}));
  $('separate-decay').addEventListener('change',event=>{separateDecay=event.target.checked;replaceParams(params);});
  $('animate').addEventListener('click',()=>start(true));
  $('pause').addEventListener('click',pause);
  $('show-all').addEventListener('click',all);
  $('progress').addEventListener('input',event=>{stop();ensureCurve();fraction=Number(event.target.value)/1000;renderTrace();});
  $('speed').addEventListener('change',event=>{speed=Number(event.target.value);persist();});
  $('guides').addEventListener('change',event=>{showGuides=event.target.checked;renderMotion();persist();});
  $('lang-pl').addEventListener('click',()=>setLanguage('pl'));
  $('lang-en').addEventListener('click',()=>setLanguage('en'));
  $('save-svg').addEventListener('click',exportSVG);
  $('save-png').addEventListener('click',exportPNG);
  $('save-settings').addEventListener('click',saveSettings);
  $('load-settings').addEventListener('click',()=>$('settings-file').click());
  $('settings-file').addEventListener('change',loadSettings);
  $('reset').addEventListener('click',()=>{separateDecay=catalogue.separateDecay;showGuides=false;speed=4;replaceParams(BASE);});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&running){stop();renderTrace();}});
  Object.assign(TEXT.pl,{resourcesTitle:'Kształty i materiały',catalogueHint:'Wczytaj własny katalog JSON przygotowany w notebooku. Zmiana katalogu ustawi jego parametry początkowe.',loadCatalogue:'Wczytaj katalog JSON',saveCatalogue:'Pobierz bieżący katalog'});
  Object.assign(TEXT.en,{resourcesTitle:'Shapes and resources',catalogueHint:'Load a JSON catalogue prepared in the notebook. Loading a catalogue applies its default parameters.',loadCatalogue:'Load JSON catalogue',saveCatalogue:'Download current catalogue'});
  function catalogueStatus(error='') {
    const el=$('catalogue-status');el.dataset.error=String(Boolean(error));
    el.textContent=error||(lang==='pl'?'Przykłady w katalogu: ':'Presets in catalogue: ')+catalogue.presets.length;
  }
  function applyCatalogue(raw){
    const next=C.validate(raw);
    catalogue=next;BASE=next.defaults;PRESETS=next.presets;
    separateDecay=next.separateDecay;createPresets();replaceParams(BASE);catalogueStatus();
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
    }catch(error){if(mine===loadSerial)catalogueStatus(lang==='pl'?'Nieprawidłowy katalog. Wybierz JSON harmonografu (maks. 1 MB).':'Invalid catalogue. Choose a harmonograph JSON catalogue (max. 1 MB).');}
    finally{event.target.value='';}
  });
  $('save-catalogue').addEventListener('click',()=>download(new Blob([JSON.stringify(catalogue,null,2)+'\n'],{type:'application/json'}),'Lissajous.config.json'));
  window.LissajousCatalogueApp=Object.freeze({getCatalogue:()=>JSON.parse(JSON.stringify(catalogue)),loadCatalogue:applyCatalogue,getParams:()=>({...params})});
  readStored();createPresets();setLanguage(lang);
  curve=M.generateCurve(params);
  resize();
  if(typeof ResizeObserver==='function')new ResizeObserver(resize).observe($('canvas-wrap'));
  else window.addEventListener('resize',resize);
  window.addEventListener('resize',resize);
  // The initial view and every parameter change show the complete drawing.
  fraction=1;renderTrace();
})().catch(error=>{
  const el=document.getElementById('catalogue-status');
  el.dataset.error='true';
  el.textContent='Nie można wczytać danych harmonografu. Sprawdź pliki paczki i uruchom stronę przez HTTP (python start_local.py). / Cannot load harmonograph data. Check package files and use a local HTTP server.';
  console.error(error);
});
