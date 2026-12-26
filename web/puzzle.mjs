import {shiftTile,pickEntry,entryLink,alternatives} from './puzzle-model.mjs';

const $=id=>document.getElementById(id);
function button(label,click){
  const b=document.createElement('button');
  b.type='button';
  b.textContent=label;
  b.onclick=click;
  return b;
}
export function originalHistory(row,names){
  const node=document.createElement('span');
  const parts=[...names].sort((a,b)=>b.length-a.length).map(name=>name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
  const matches=row.history.split(new RegExp('('+parts.join('|')+')','ug'));
  for (const [i,chunk] of matches.entries()){
    if(i%2===0) node.append(chunk);
    else {
      const mark=document.createElement('mark');
      mark.textContent=chunk;
      node.append(mark);
    }
  }
  return node;
}
const jumps=($node,container)=>{
  $node.focus({preventScroll:true});
  container.scrollIntoView({block:'nearest'});
};

export function puzzles(entries,csv){
  if(!entries.length)return;
  const panel=$('corner'),tiles=$('tiles'),picker=$('round');
  const ids=new Map(entries.map((n,i)=>[n.slug,i]));
  const stanley=ids.get('stanley');
  let current=0,shown=false,held=-1,drag;
  const route=()=>entryLink(entries[current].slug,shown);
  const tileList=()=>[...tiles.children];
  const selected=(index)=>{
    held=index;
    tileList().forEach((b,i)=>b.setAttribute('aria-pressed',String(i===held)));
  };
  const say=t=>{$('feedback').textContent=t;};
  function move(from,to){
    if(shown)return;
    selected(-1);
    if(from===to){say('Pick a letter, then choose a different spot.');return;}
    const trial=shiftTile('STANLEY',from,to);
    if(trial!=='TANSLEY'){
      say(trial+' isn’t the spelling in the city record. Try moving the first letter.');
      return;
    }
    solve();
  }
  function choose(index) {
    if(held>=0)move(held,index);
    else {
      selected(index);
      say('Move '+tileList()[index].textContent+' to which spot? Pick its new position.');
    }
  }
  function clearDrag(){
    if(!drag)return;
    const {tile}=drag;
    tile.style.transform='';
    tile.classList.remove('dragging');
    tileList().forEach(n=>n.classList.remove('target'));
    drag=null;
  }
  // Keyboard and single-tap users can select a letter, then select its destination.
  // A horizontal drag inserts at the same position as two taps.
  function tile(letter,i){
    const node=button(letter,e=>{
      if(!shown && (e.detail===0||node.dataset.moved!=='true'))choose(i);
    });
    node.setAttribute('aria-label',letter+', position '+(i+1));
    node.onpointerdown=e=>{
      if(shown||e.button!==0||!e.isPrimary)return;
      node.dataset.moved='false';
      node.setPointerCapture(e.pointerId);
      const positions=tileList().map(n=>n.getBoundingClientRect());
      drag={tile:node,start:e.clientX,positions,to:i};
    };
    node.onpointermove=e=>{
      if(!e.isPrimary || drag?.tile!==node)return;
      const {start,positions}=drag;
      const dx=e.clientX-start;
      if(Math.abs(dx)<6 && node.dataset.moved!=='true')return;
      node.dataset.moved='true';
      const end=Math.min(positions.at(-1).x,Math.max(positions[0].x,positions[i].x+dx));
      node.style.transform='translate('+(end-positions[i].x)+'px,-9px)';
      node.classList.add('dragging');
      drag.to=positions.reduce((closest,r,j)=>Math.abs(end-r.x)<Math.abs(end-positions[closest].x)?j:closest,0);
      tileList().forEach((n,j)=>n.classList.toggle('target',j===drag.to && j!==i));
    };
    node.onpointerup=e=>{
      if(!e.isPrimary || drag?.tile!==node)return;
      const {to}=drag;
      clearDrag();
      if(node.dataset.moved==='true')move(i,to);
    };
    node.onlostpointercapture=node.onpointercancel=clearDrag;
    return node;
  }
  function solve(){
    shown=true;
    render(true);
    jumps($('sign-answer'),panel);
  }
  function go(i) {
    current=i;
    shown=false;
    render(true);
    jumps($('street-question'),panel);
  }
  function render(write=false,missing=false){
    const n=entries[current],letters=n.slug==='stanley';
    const {row}=n,old=n.names[0];
    panel.hidden=false;
    panel.classList.toggle('revealed',shown);
    panel.setAttribute('aria-labelledby',shown?'sign-answer':'street-question');
    picker.value=String(current);
    $('lost').hidden=!missing;
    $('sent').textContent='';
    $('copy-fallback').hidden=true;
    $('play-area').hidden=shown;
    $('solved').hidden=!shown;
    $('again').hidden=!shown;
    $('copy-sign').textContent=shown?'Copy answer':'Copy puzzle';
    $('record-no').textContent='Ville de Montréal · #'+row.sourceId;
    $('original').replaceChildren(originalHistory(row,n.names));
    $('reference').textContent=row.reference;
    $('evidence-card').open=false;
    $('location').textContent=row.boroughs.join(' · ');
    $('round-count').textContent=(current+1)+' / '+entries.length;
    $('give-hint').setAttribute('aria-expanded','false');
    $('hint').hidden=true;
    $('hint').textContent=n.hint;
    $('board-caption').textContent=letters?'RUE':shown?'NEW SIGN':'EARLIER NAME';
    $('street-bottom').textContent=shown?old+' → '+row.title:(letters?'Montréal · 1894':'Montréal · Old street names');
    $('painted-name').hidden=letters;
    $('painted-name').textContent=letters?'':shown?row.title:old;
    tiles.hidden=!letters;
    say('');
    clearDrag();
    tiles.replaceChildren();
    if(letters){
      const spelling=shown?'TANSLEY':'STANLEY';
      tiles.setAttribute('aria-label',shown?'Tansley':'Stanley. Pick a letter and its new position.');
      for(const [i,letter] of Array.from(spelling).entries()){
        const node=shown?document.createElement('span'):tile(letter,i);
        node.textContent=letter;
        if(shown && i===3)node.className='moved';
        tiles.append(node);
      }
      selected(-1);
    }
    $('street-question').textContent=letters?'Two streets called Stanley. Can you fix the sign?':'What did this street become?';
    $('instruction').textContent=letters?'Move one letter to make the new name. Drag it, or tap it and then its new spot.':'Which name does Montréal’s directory give this street today?';
    $('options').replaceChildren();
    if(!letters && !shown){
      const choices=alternatives(entries,n);
      choices.forEach(title=>{
        const b=button(title,()=>{
          if(title===row.title)solve();
          else {
            say('That’s another Montréal street. Try a different sign or ask for a clue.');
            b.disabled=true;
          }
        });
        b.lang='fr';
        $('options').append(b);
      });
    }
    $('sign-answer').textContent=letters?'Stanley became Tansley':row.title;
    $('fact').textContent=n.note;
    $('evidence-label').textContent=shown?'See the hidden name':'Check the clue';
    $('read-one').href='?id='+encodeURIComponent(row.id)+'#rows';
    $('new-sign').textContent=current===entries.length-1?'First sign ↻':'Next sign →';
    $('new-sign').hidden=$('shuffle').hidden=entries.length<2;
    if(write)history.replaceState(null,'',route());
  }
  picker.replaceChildren(...entries.map((n,i)=>new Option(n.names[0],i)));
  picker.onchange=()=>{current=Number(picker.value);shown=false;render(true);};
  $('new-sign').onclick=()=>go((current+1)%entries.length);
  $('again').onclick=()=>go(current);
  $('shuffle').onclick=()=>go((current+1+Math.floor(Math.random()*(entries.length-1)))%entries.length);
  $('give-hint').onclick=()=>{
    $('hint').hidden=!$('hint').hidden;
    $('give-hint').setAttribute('aria-expanded',String(!$('hint').hidden));
  };
  $('reveal').onclick=solve;
  $('street-csv').href=csv;
  $('copy-sign').onclick=async()=>{
    const url=location.origin+location.pathname+route();
    try{
      await navigator.clipboard.writeText(url);
      $('sent').textContent='Link copied';
    }catch{
      $('copy-fallback').value=url;
      $('copy-fallback').hidden=false;
      $('copy-fallback').select();
    }
  };
  $('shortcuts').hidden=false;
  $('play-sign').href=location.pathname+entryLink(entries[stanley??0].slug);
  const restore=()=>{
    if(location.hash.startsWith('#puzzle=') || (!location.search && !location.hash)){
      const state=pickEntry(entries,location.hash);
      current=state.index;
      shown=state.shown;
      render(false,state.missing);
      if(location.hash.startsWith('#puzzle='))panel.scrollIntoView({block:'nearest'});
    }
  };
  $('play-sign').onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    go(stanley??0);
    panel.scrollIntoView({block:'start'});
  };
  window.addEventListener('hashchange',restore);
  restore();
}
