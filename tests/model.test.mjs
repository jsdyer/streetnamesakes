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
