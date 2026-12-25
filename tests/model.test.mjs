import test from 'node:test';
import assert from 'node:assert/strict';
import {prepare,searchRecords} from '../web/model.mjs';
const data=prepare([{id:'a',title:'Allée des Érables',history:'Du parc de l’été.',type:'voie',boroughs:['A','B'],topics:['Trees'],former:'Royal'},{id:'b',title:'Un autre parc',history:'Une mare.',type:'parc',boroughs:['B'],topics:[],former:''}]);
test('matches accents, former names, and multiple boroughs',()=>{
  for(const q of ['erables','royal',"l'été"]){assert.equal(searchRecords(data,{query:q,borough:'B'}).length,1);}
  assert.equal(searchRecords(data,{type:'parc',topic:'Trees'}).length,0);
  assert.equal(searchRecords(data,{id:'a'})[0].title,'Allée des Érables');
});

test('former-name filter preserves spelling and applies alongside existing filters',()=>{
  assert.deepEqual(searchRecords(data,{former:true}).map(r=>r.former), ['Royal']);
  assert.equal(searchRecords(data,{former:true,query:'ÉRABLES',borough:'B'}).length,1);
  assert.equal(searchRecords(data,{former:true,type:'parc'}).length,0);
  assert.equal(searchRecords(data,{former:false}).length,2);
});

import {readFileSync} from 'node:fs';
import {resolveTrails,trailState} from '../web/model.mjs';
const records=JSON.parse(readFileSync(new URL('../web/data/records.json',import.meta.url)));
const stories=JSON.parse(readFileSync(new URL('../web/trails.json',import.meta.url)));
test('every story still resolves to the cited municipal records and clues',()=>{
  const verified=resolveTrails(stories,records.toReversed());
  assert.equal(verified.length,stories.length);
  for(const item of verified){
    assert.equal(new Set(item.steps.map(step=>step.id)).size,item.steps.length);
    for (const [i,step] of item.steps.entries()) {
      assert.deepEqual(trailState(verified,'#sign='+item.id+'.'+step.id),{current:item,index:i});
      for (const [,text] of step.signs) assert.match(text,/^[^\[\]]*(\[[^\[\]]+\][^\[\]]*)?$/u);
    }
  }
  assert.deepEqual(verified.find(t=>t.id==='gilford').records.map(r=>r.sourceId),['979','1205']);
  assert.deepEqual(trailState(verified,'#sign=unknown.abc'),{current:verified[0],index:0});
});
test('withdraw a story when its record or clue changes, leave others usable',()=>{
  for (const rows of [
    records.filter(r=>r.id!=='979'),
    records.map(r=>r.id==='979'?{...r,history:r.history.replace('1804','1809')}:r)
  ]) {
    const usable=resolveTrails(stories,rows);
    assert.equal(usable.length,stories.length-1);
    assert.ok(usable.every(t=>t.id!=='gilford'));
  }
});
test('another pair of city records can be added without changing the reader',()=>{
  const more={...stories[0],id:'extra',records:data.map(r=>({id:r.id,title:r.title,clues:[r.history]}))};
  assert.deepEqual(resolveTrails([...stories,more],data)[0].records,data);
});
