/* Only the bundled Nim dataset uses this renderer. Imported boards use the
 * general grid. It makes no assumptions about a user-supplied game slug. */
window.NimView=(()=>{
  const height=(pack,i,col)=>pack.boards[i].reduce((n,row)=>n+Number(!!row[col]),0);
  const x=col=>50+100*col;
  const y=k=>117-34*k;
  function board(pack,i){
    const heaps=[0,1,2].map(col=>height(pack,i,col));
    let out='<svg viewBox="0 0 300 164" role="img" aria-label="'+
      T('Kamienie na stosach','Stones in the heaps')+' · '+heaps.join(', ')+'">';
    for(const [col,h] of heaps.entries()){
      const cx=x(col),color=['#91ecd3','#ffcc7c','#bfacff'][col];
      out+='<rect x="'+(cx-42)+'" y="7" width="84" height="126" rx="14" fill="#204853"/>';
      for(let k=0;k<h;k++){
        const cy=y(k)-5;
        out+='<g data-stone="'+col+'-'+(h-k)+'">'+
          '<rect x="'+(cx-37)+'" y="'+(cy-18)+'" width="74" height="34" fill="transparent"/>'+
          '<ellipse cx="'+cx+'" cy="'+(cy+4)+'" rx="32" ry="12" fill="#0c2530"/>'+
          '<ellipse cx="'+cx+'" cy="'+cy+'" rx="32" ry="13" fill="'+color+'"/>'+
          '<ellipse cx="'+(cx-8)+'" cy="'+(cy-5)+'" rx="15" ry="3" fill="white" opacity=".39"/></g>';
      }
      out+='<text x="'+cx+'" y="155" text-anchor="middle" fill="#e3faf7" font-size="16" font-weight="650">'+
        T('Stos ','Heap ')+(col+1)+'</text>';
    }
    return out+'</svg>';
  }
  function controls(pack,i,go){
    const el=$('mBoard');
    const moves=new Map();
    for(const [u,v] of pack.graph.edges){
      if(u!==i)continue;
      for(let col=0;col<3;col++){
        const taken=height(pack,u,col)-height(pack,v,col);
        if(taken)moves.set(col+'-'+taken,v);
      }
    }
    // A selected stone and everything above it form one move. Always
    // verify the destination against the directed graph in the pack.
    el.querySelectorAll('[data-stone]').forEach(g=>{
      const key=g.dataset.stone;
      if(!moves.has(key))return;
      g.onclick=()=>go(moves.get(key));
      g.onpointerenter=()=>{
        const [col,num]=key.split('-');
        el.querySelectorAll('[data-stone]').forEach(s=>{
          const [c,n]=s.dataset.stone.split('-');
          s.classList.toggle('nim-taken',c===col&&+n<=+num);
        });
      };
      g.onpointerleave=()=>el.querySelectorAll('.nim-taken').forEach(s=>s.classList.remove('nim-taken'));
    });
    text('packTurn',moves.size?
      T('Ruch ','Turn ')+pack.players[i]+T(' · Wybierz kamień, by zabrać go wraz z kamieniami powyżej.',
      ' · Select a stone to take it and the stones above it.'):T('Brak dalszych ruchów','No further moves'));
  }
  return {board,controls};
})();
