import {prepare, searchRecords, typeLabel} from './model.mjs';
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
  const params=new URLSearchParams(location.search);
  let selected=params.get('id')||'', page=0, matches=[];
  $('q').value=params.has('q')?params.get('q'):(params.size?'':cfg.default.query);
  values($('borough'),index.boroughs.map(b=>[b,b]),(params.size ? params.get('borough') : cfg.default.borough),'All boroughs');
  values($('topic'),index.topics.map(t=>[t,t]),(params.size ? params.get('topic') : cfg.default.topic),'All topics');
  values($('type'),index.types.map(t=>[t,typeLabel[t]||t]),(params.size ? params.get('type') : cfg.default.type),'All types');
  function draw() {
    const size=10, slice=matches.slice(page*size,(page+1)*size);
    $('status').textContent=matches.length ? `${matches.length.toLocaleString('en-CA')} matching records · Showing ${page*size+1}–${page*size+slice.length}`:'No matching place names. Try another spelling or clear filters.';
    const cards=slice.map(row=>{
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
      const a=el('a','Link to this place');a.href=permalink;card.append(a);return card;
    });
    $('rows').replaceChildren(...cards);$('prev').disabled=page===0;$('next').disabled=(page+1)*size>=matches.length;
  }
  function filter(update=true) {
    const state={id:selected,query:$('q').value.trim(),type:$('type').value,borough:$('borough').value,topic:$('topic').value};
    matches=searchRecords(rows,state);page=0;
    if(update){
      const url=new URL(location.href);url.search='';
      for(const [k,v] of Object.entries(state))if(v||k==='query')url.searchParams.set(k==='query'?'q':k,v);
      history.replaceState(null,'',url);
    }
    draw();
  }
  $('lookup').addEventListener('submit',e=>{e.preventDefault();selected='';filter();});
  for (const k of ['borough','type','topic']) $(k).addEventListener('change',()=>{selected='';filter();});
  $('clear').addEventListener('click',()=>{selected='';for(const k of ['q','type','borough','topic'])$(k).value='';filter();$('q').focus();});
  $('next').addEventListener('click',()=>{page++;draw();$('status').scrollIntoView({block:'nearest'});});
  $('prev').addEventListener('click',()=>{page--;draw();$('status').scrollIntoView({block:'nearest'});});
  filter(false);
}
start().catch(()=>{$('status').textContent='The municipal directory could not load. Use one of the saved place histories below.';});
