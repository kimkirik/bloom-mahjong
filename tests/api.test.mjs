import test from 'node:test';
import assert from 'node:assert/strict';
import {newGame,findPair,applyEvent} from '../lib/game.ts';
const base=process.env.BASE_URL||'http://127.0.0.1:5173';
const post=async(path,data)=>{const r=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});return {status:r.status,data:await r.json()};};
test('score save persists exact replay score and is idempotent under concurrent retries',async()=>{const {status,data:session}=await post('/api/sessions');assert.equal(status,201);let state=newGame(session.seed);const [a,b]=findPair(state.board);const events=[{kind:'pair',a,b,elapsed:0},{kind:'quit',elapsed:0}];for(const e of events)state=applyEvent(state,e);const body={...session,name:'QA 자동검증',events,score:99999999};const results=await Promise.all([post('/api/scores',body),post('/api/scores',body)]);for(const r of results){assert.equal(r.status,201);assert.equal(r.data.record.score,200);assert.equal(r.data.record.matched,1);}const read=await (await fetch(base+'/api/scores')).json();assert.equal(read.scores.filter(s=>s.id===session.id).length,1);assert.equal(read.scores.find(s=>s.id===session.id).score,state.score);});
test('invalid name, forged token, active game, premature timeout, malformed body and cross-origin are rejected',async()=>{const {data:s}=await post('/api/sessions');const body={...s,name:'QA',events:[{kind:'quit',elapsed:0}]};assert.equal((await post('/api/scores',{...body,name:'  '})).status,400);assert.equal((await post('/api/scores',{...body,name:'x'.repeat(17)})).status,400);assert.equal((await post('/api/scores',{...body,token:'forged'})).status,403);assert.equal((await post('/api/scores',{...body,events:[]})).status,400);assert.equal((await post('/api/scores',{...body,events:[{kind:'timeout',elapsed:0}]})).status,400);assert.equal((await post('/api/scores',{...body,events:[{kind:'imaginary',elapsed:0}]})).status,400);assert.equal((await post('/api/scores',{...body,events:[{kind:'quit',elapsed:9999999}]})).status,400);assert.equal((await fetch(base+'/api/scores',{method:'POST',body:'{bad'})).status,400);assert.equal((await fetch(base+'/api/sessions',{method:'POST',headers:{Origin:'https://unrelated.invalid'}})).status,403);});
test('nine-stage sessions, archived sessions and legacy sessions cannot be forged',async()=>{
 const modern=await post('/api/sessions',{stageCount:9});assert.equal(modern.status,201);assert.equal(modern.data.stageCount,9);
 const archive=await post('/api/sessions',{stageCount:20});assert.equal(archive.status,201);assert.equal(archive.data.stageCount,20);
 const legacy=await post('/api/sessions');assert.equal(legacy.data.stageCount,6);
 for(const session of [modern.data,archive.data,legacy.data]){
  const game=newGame(session.seed,session.stageCount),[a,b]=findPair(game.board);
  const body={...session,name:'QA 캠페인 검증',events:[{kind:'pair',a,b,elapsed:0},{kind:'quit',elapsed:0}]};
  const forged=session.stageCount===9?session.token.replace(/^bloom9\./,''):session.stageCount===20?session.token.replace(/^bloom20\./,''):'bloom9.'+session.token;
  assert.equal((await post('/api/scores',{...body,token:forged})).status,403);
  const saved=await post('/api/scores',body);assert.equal(saved.status,201);assert.equal(saved.data.record.score,200);
 }
 assert.equal((await post('/api/sessions',{stageCount:21})).status,400);
 assert.equal((await post('/api/sessions',{stageCount:'20'})).status,400);
});
