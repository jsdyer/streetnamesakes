import {prepare, searchRecords, typeLabel} from './model.mjs?v=rues';
const $ = id => document.getElementById(id);
function el(tag,text) {
  const element=document.createElement(tag);
  if (text !== undefined) element.textContent=text;
  return element;
}
function fr(tag,text) {
  const element=el(tag,text);element.lang='fr';return element;
}
function values(select, list, selection, first) {
  select.replaceChildren(new Option(first,''),...list.map(([key,label])=>new Option(label,key)));
  select.value=list.some(([key])=>key===selection)?selection:'';
}
async function load(path) {
  const response=await fetch(new URL(path, import.meta.url));
  if (!response.ok) throw new Error('Could not read data');
  return response.json();
}
async function start() {
  const [cfg,index,download]=await Promise.all([load('config.json'),load('data/index.json'),load('data/records.json')]);
  const rows=prepare(download);
  const size=10;
  let page=0, matches=[], story=-1, state;
  function restore() {
    const params=new URLSearchParams(location.search);
    $('q').value=params.has('q')?params.get('q'):(params.size?'':cfg.default.query);
    values($('borough'),index.boroughs.map(b=>[b,b]),(params.size ? params.get('borough') : cfg.default.borough),'All boroughs');
    values($('topic'),index.topics.map(t=>[t,t]),(params.size ? params.get('topic') : cfg.default.topic),'All topics');
    values($('type'),index.types.map(t=>[t,typeLabel[t]||t]),(params.size ? params.get('type') : cfg.default.type),'All types');
    $('former').checked=params.get('former')==='1';
    state=readForm(params.get('id') || '');
    matches=searchRecords(rows,state);
    story=matches.findIndex(r=>r.id===params.get('story'));
    const requested=Number(params.get('page'));
    page=Number.isSafeInteger(requested) && requested>0 && requested<=Math.ceil(matches.length/size) ? requested-1 : 0;
    if (story>=0) page=Math.floor(story/size);
    draw();
  }
  function readForm(id='') {
    return {id,query:$('q').value.trim(),type:$('type').value,borough:$('borough').value,
      topic:$('topic').value,former:$('former').checked};
  }
  function updateUrl() {
    const url=new URL(location.href);
    url.search='';
    for (const [k,v] of Object.entries(state)) {
      if (v||k==='query') url.searchParams.set(k==='query'?'q':k,k==='former'?'1':v);
    }
    if (story>=0) url.searchParams.set('story',matches[story].id);
    else if (page>0) url.searchParams.set('page',String(page+1));
    history.replaceState(null,'',url);
  }
  function navigate() {
    updateUrl();
    draw();
    $('list-start').focus({preventScroll:true});
    $('list-start').scrollIntoView({block:'start'});
  }
  function read(index) {
    if (index<0 || index>=matches.length) return;
    story=index;
    page=Math.floor(index/size);
    navigate();
  }
  function draw() {
    const reading=story>=0;
    const start=reading?story:page*size;
    const slice=matches.slice(start,start+(reading?1:size));
    const n=matches.length.toLocaleString('en-CA');
    $('reader').hidden=!reading;
    $('earlier').disabled=story<1;
    $('later').disabled=story+1>=matches.length;
    $('prev').parentElement.hidden=reading;
    $('status').textContent=reading ? `Place ${story+1} of ${n} · Search results`
      : matches.length ? `${n} matching ${matches.length===1?'record':'records'} · Showing ${start+1}–${start+slice.length}`
      : 'No matching place names. Try another spelling or clear filters.';
    const cards=slice.map((row,i)=>{
      const card=el('article');card.className='history';const h=fr('h3',row.title);
      const loc=el('p',[typeLabel[row.type]||row.type,...row.boroughs].join(' · '));loc.className='meta';
      card.append(h,loc);
      if(row.date)card.append(el('p','Designation: '+row.date));
      if(row.former)card.append(fr('p','Former name: '+row.former));
      card.append(fr('p',row.history));
      if(row.reference||row.topics.length||row.sourceId) {
        const detail=el('details');detail.append(el('summary','City references and topics'));
        if(row.reference)detail.append(fr('p',row.reference));
        if(row.topics.length)detail.append(fr('p',row.topics.join(' · ')));
        if(row.sourceId)detail.append(el('p','Municipal record ID '+row.sourceId));
        card.append(detail);
      }
      const permalink=new URL(location.pathname,location.origin);permalink.searchParams.set('id',row.id);
      const actions=el('div');
      actions.className='actions';
      if (!reading && matches.length>1) {
        const button=el('button','Read one at a time');
        button.className='solo';
        button.setAttribute('aria-label','Read one at a time · '+row.title);
        button.addEventListener('click',()=>read(start+i));
        actions.append(button);
      }
      const a=el('a','Link to this place');
      a.href=permalink;
      actions.append(a);
      card.append(actions);
      return card;
    });
    $('rows').replaceChildren(...cards);$('prev').disabled=page===0;$('next').disabled=(page+1)*size>=matches.length;
  }
  function filter(jump=false) {
    state=readForm();
    matches=searchRecords(rows,state);
    page=0;
    story=-1;
    if(jump) navigate();
    else {updateUrl();draw();}
  }
  function reset() {
    for(const k of ['q','type','borough','topic']) $(k).value='';
    $('former').checked=false;
  }
  $('lookup').addEventListener('submit',e=>{e.preventDefault();filter(true);});
  for (const k of ['borough','type','topic','former']) $(k).addEventListener('change',()=>filter());
  $('clear').onclick=()=>{reset();filter();$('q').focus();};
  $('edit').onclick=()=>$('q').focus();
  $('next').onclick=()=>{page++;navigate();};
  $('prev').onclick=()=>{page--;navigate();};
  $('earlier').onclick=()=>read(story-1);
  $('later').onclick=()=>read(story+1);
  $('back').onclick=()=>{
    const offset=story%size;
    story=-1;
    navigate();
    $('rows').querySelectorAll('.solo')[offset]?.focus();
  };
  $('random').disabled=!rows.length;
  $('random').onclick=()=>{
    reset();
    state=readForm();
    matches=rows;
    read(Math.floor(Math.random()*rows.length));
  };
  restore();
}
start().catch(()=>{$('status').textContent='The municipal directory could not load. Use one of the saved place histories below.';});
