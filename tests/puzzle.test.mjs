import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepare,searchRecords} from '../web/model.mjs';
import {resolveRenames,entryLink,pickEntry,shiftTile,alternatives} from '../web/puzzle-model.mjs';

const load=file=>JSON.parse(readFileSync(new URL('../web/'+file,import.meta.url)));
const rows=load('data/records.json');
const notes=load('renames.json');
const games=resolveRenames(rows,notes);
const catalog=prepare(rows,games);

test('every puzzle cites a history with a blank earlier-name field',()=>{
  assert.ok(notes.length>=16);
  assert.deepEqual(games.map(n=>n.id),notes.map(n=>n.id));
  assert.equal(new Set(notes.map(n=>n.id)).size,notes.length);
  assert.equal(new Set(notes.map(n=>n.slug)).size,notes.length);
  for(const n of games){
    assert.match(n.slug,/^[a-z0-9-]+$/);
    assert.ok(n.note && n.hint && n.clue.length>30);
    assert.equal(n.row.former,'');
    const choices=alternatives(games,n);
    assert.equal(new Set(choices).size,3);
    assert.ok(choices.includes(n.title));
    assert.ok(choices.every(t=>games.some(g=>g.row.title===t)));
  }
});

test('only moving S into position four turns the old sign into Tansley',()=>{
  const {names,title,id}=games[0];
  assert.equal(id,'2138');
  const sign=names[0].toUpperCase();
  const goal=title.slice(4).toUpperCase();
  const winning=[];
  for(let from=0;from<7;from++)for(let to=0;to<7;to++){
    if(shiftTile(sign,from,to)===goal)winning.push([from,to]);
  }
  assert.equal(goal,'TANSLEY');
  assert.deepEqual(winning,[[0,3]]);
  assert.equal(shiftTile(goal,3,0),sign);
  for(const bad of [-1,7,1.5,null])assert.equal(shiftTile(sign,0,bad),sign);
});

test('play links hide the answer and stale links never reveal another answer',()=>{
  games.forEach(({slug},index)=>{
    for(const shown of [true,false]){
      assert.deepEqual(pickEntry(games,entryLink(slug,shown)),{index,shown,missing:false});
    }
  });
  for(const invalid of ['#puzzle=lost&view=answer','#puzzle=smith&puzzle=stanley&view=answer']){
    assert.deepEqual(pickEntry(games,invalid),{index:0,shown:false,missing:true});
  }
});

test('reviewed names extend the filter without modifying city records',()=>{
  const city=searchRecords(catalog,{former:true,origin:'city'});
  const history=searchRecords(catalog,{former:true,origin:'history'});
  assert.equal(city.length,rows.filter(row=>row.former).length);
  assert.ok(city.every(r=>r.former && !r.rename));
  assert.ok(history.every(r=>!r.former && r.rename));
  assert.equal(history.length,notes.length);
  assert.equal(searchRecords(catalog,{former:true}).length,city.length+history.length);
  const earlier={former:true,query:'stanley 2nd',borough:'Ville-Marie'};
  assert.equal(searchRecords(catalog,earlier)[0].title,'rue Tansley');
  assert.ok(!searchRecords(catalog,{...earlier,origin:'city'}).some(r=>r.id==='2138'));
  assert.ok(searchRecords(catalog,{former:true,query:"rue de l’eglise",origin:'history'}).some(r=>r.title==='avenue Bureau'));
});

test('stale names, facts and IDs retire independently, and new evidence can add a sign',()=>{
  const [a,b]=games;
  assert.deepEqual(resolveRenames(rows,null),[]);
  for(const change of [{id:'absent'},{title:'new'},{date:''},{former:'Stanley'},
      {history:a.row.history.replace(a.clue,'')},{history:a.row.history.replace('Stanley 2nd','')}]) {
    const result=resolveRenames([{...a.row,...change},b.row],notes);
    assert.deepEqual(result.map(n=>n.slug),[b.slug]);
  }
  const extra={...a.row,id:'111111',title:'rue Exemple',history:'Autrefois Deux, à la demande des résidents.'};
  const note={...notes[0],id:extra.id,title:extra.title,names:['Deux'],clue:extra.history,slug:'deux'};
  const expanded=resolveRenames([...rows,extra],[...notes,note]);
  assert.equal(expanded.length,games.length+1);
  assert.equal(pickEntry(expanded,entryLink(note.slug)).index,games.length);
  assert.equal(alternatives(expanded,expanded.at(-1)).length,3);
});
