import {prepare, searchRecords, typeLabel, resolveTrails, trailState} from './model.mjs?v=signs';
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
  const [cfg,index,download,accounts]=await Promise.all([
    load('config.json'),load('data/index.json'),load('data/records.json'),load('trails.json').catch(()=>[])
  ]);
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
    url.hash='';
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
  if (location.hash === '#rows') $('rows').scrollIntoView();
  // A missing editorial file must never block the search and reader.
  const trails=resolveTrails(accounts, rows);
  if (trails.length) signs(trails, cfg.sources[0].files['municipal.csv']);

}
function signs(trails, csv) {
  const panel=$('signs');
  const route=(trail,i)=>'#sign='+trail.id+'.'+trail.steps[i].id;
  const selected=(group,index)=>[...group.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
  let active;
  function zoom(enabled) {
    $('zoom').setAttribute('aria-pressed',enabled);
    $('zoom-label').textContent=enabled ? 'Show full detail −' : 'Zoom in on Gilford +';
  }
  $('zoom').onclick=()=>zoom($('zoom').getAttribute('aria-pressed')!=='true');
  function render(jump=false) {
    const {current, index}=trailState(trails,location.hash);
    const step=current.steps[index];
    if (current!==active) {
      $('puzzle').textContent=current.question;
      $('stops').replaceChildren(...current.steps.map((s,i)=>control(s.label,current,i)));
      $('originals').replaceChildren(...current.records.map(row=>{
        const article=el('article');
        const link=fr('a',row.title);
        link.href='?id='+encodeURIComponent(row.id)+'#rows';
        const head=el('h3');
        head.append(link);
        const meta=el('p',[...row.boroughs,row.date,'ID '+row.sourceId].filter(Boolean).join(' · '));
        meta.className='meta';
        article.append(head,meta,fr('p',row.history),fr('small',row.reference));
        return article;
      }));
      $('evidence').open=false;
      active=current;
    }
    selected($('trails'),trails.indexOf(current));
    selected($('stops'),index);
    $('plates').replaceChildren(...step.signs.map(([title,sign])=>{
      const plate=el('div');
      const word=el('strong');
      const [left,middle,right]=sign.split(/[\[\]]/u);
      word.append(left);
      if(middle) word.append(el('mark',middle),right);
      plate.append(el('span',title),word);
      return plate;
    }));
    $('caption').textContent=step.text;
    $('atlas').hidden=!step.atlas;
    if(step.atlas) {
      const image=$('scan').querySelector('img');
      if(!image.hasAttribute('src')) image.src=new URL('hopkins-1879.jpg',import.meta.url);
      zoom(false);
    }
    const link=$('further');
    link.hidden=!step.link;
    if(step.link) [link.textContent,link.href]=step.link;
    $('sign-link').href=location.pathname+route(current,index);
    const last=index===current.steps.length-1;
    const next=last ? trails[(trails.indexOf(current)+1)%trails.length] : current;
    $('advance').textContent=last ? (next===current?'Start again':next.label+' →') : 'Show '+current.steps[index+1].label+' →';
    $('advance').onclick=()=>choose(next,last ? 0 : index+1);
    panel.hidden=false;
    if(jump) panel.scrollIntoView({block:'start'});
  }
  function choose(trail,i) {
    history.replaceState(null,'',route(trail,i));
    render(panel.getBoundingClientRect().top<0);
  }
  function control(label,trail,i) {
    const button=el('button',label);
    button.type='button';
    button.onclick=()=>choose(trail,i);
    return button;
  }
  $('trails').replaceChildren(...trails.map(t=>control(t.label,t,0)));
  $('municipal').href=csv;
  const openRoute=()=>{
    if(location.hash.startsWith('#sign=')) render(true);
  };
  window.addEventListener('hashchange',openRoute);
  if(location.hash.startsWith('#sign=') || (!location.search && !location.hash)) render(location.hash.startsWith('#sign='));
  else {
    const show=el('button','Explore the street signs');
    show.className='secondary';
    show.onclick=()=>{show.remove();choose(trails[0],0);panel.scrollIntoView();$('trails').firstChild.focus({preventScroll:true});};
    $('random').before(show);
  }
}

start().catch(()=>{$('status').textContent='The municipal directory could not load. Use one of the saved place histories below.';});
