import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {Miniflare} from 'miniflare';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const temp=await mkdtemp(join(tmpdir(),'conubia-workerd-'));let mf;
try{
 // This subclass exists only in this temporary local fixture. No test route is deployed.
 const script=join(temp,'worker.mjs');await build({stdin:{contents:`import {ConubiaGameRoom} from './worker/conubia-game-room';
 export class FixtureRoom extends ConubiaGameRoom{
  async alarm(){await super.alarm();await this.ctx.storage.put('fixture-alarm-seen',Date.now())}
  async fetch(request){if(new URL(request.url).pathname==='/fixture-alarm-proof')return Response.json({seen:await this.ctx.storage.get('fixture-alarm-seen')||null});return super.fetch(request)}
 }
 export default {fetch(){return new Response('Local test only')}};`,resolveDir:new URL('../',import.meta.url).pathname},outfile:script,bundle:true,platform:'neutral',format:'esm',external:['cloudflare:workers']});
 // The installed local workerd supports this date; production keeps its existing 2026-08-26 date.
 mf=new Miniflare({modules:true,modulesRoot:temp,scriptPath:script,compatibilityDate:'2026-07-30',durableObjects:{GAME:{className:'FixtureRoom',useSQLite:true}}});
 const namespace=await mf.getDurableObjectNamespace('GAME'),room=namespace.get(namespace.idFromName('isolated-runtime'));
 const catalogue=JSON.parse(await readFile(new URL('../public/conubia/playlist-base.json',import.meta.url),'utf8'));
 const answerModule=join(temp,'answers.mjs');await build({entryPoints:[new URL('../shared/conubia-answers.ts',import.meta.url).pathname],outfile:answerModule,bundle:true,platform:'node',format:'esm'});const {initialPlaylist}=await import('file://'+answerModule);const songs=initialPlaylist().slice(0,2);
 const owner={accountId:'runtime-owner',role:'owner'},first={accountId:'runtime-first',role:'guest'},second={accountId:'runtime-second',role:'guest'};
 const call=async(actor,action='state',data={})=>{const r=await room.fetch('http://room/',{method:'POST',body:JSON.stringify({actor,action,data})});return {status:r.status,body:await r.json()}};
 let result=await call(owner,'setup',{mode:'individual',songs});assert.equal(result.status,201);const gameId=result.body.game.id;
 const a=await call(first,'join',{gameId,firstName:'Alice',lastName:'Fictive'}),b=await call(second,'join',{gameId,firstName:'Bruno',lastName:'Fictif'});assert.equal(a.status,201);assert.equal(b.status,201);
 result=await call(owner,'next',{gameId,controlRevision:0});assert.equal(result.status,200);const r1=result.body.rounds[0];
 result=await call(first,'answer',{gameId,participantId:a.body.profile.id,roundId:r1.id,answerRevision:0,artist:'wrong'});assert.equal(result.status,200);const firstDeadline=result.body.rounds[0].closesAt;assert.equal(firstDeadline-result.body.rounds[0].startedAt,180000);assert.equal(result.body.rounds[0].correct,undefined);
 result=await call(owner,'next',{gameId,controlRevision:1});assert.equal(result.status,200);assert.equal(result.body.rounds[0].closesAt,firstDeadline);const r2=result.body.rounds[1];
 result=await call(second,'answer',{gameId,participantId:b.body.profile.id,roundId:r2.id,answerRevision:0,title:songs[1].title,artist:songs[1].artists[0],year:songs[1].years[0]});assert.equal(result.status,200);const lastDeadline=result.body.rounds[1].closesAt;
 await new Promise(resolve=>setTimeout(resolve,300));
 result=await call(first,'answer',{gameId,participantId:a.body.profile.id,roundId:r1.id,answerRevision:1,title:songs[0].title,artist:songs[0].artists[0],year:songs[0].years[0]});assert.equal(result.status,200);assert.ok(result.body.ranking.every(p=>p.points===0));
 result=await call(owner,'finish',{gameId,controlRevision:2});assert.equal(result.status,200);assert.equal(result.body.game.phase,'finishing');assert.equal(result.body.rounds[0].closed,false);
 console.log('Native Workers SQLite: independent deadlines persisted; waiting for the real 180-second alarms. No accelerated clock.');
 let lastLogged=Infinity;while(Date.now()<lastDeadline+1500){const remaining=Math.max(0,lastDeadline-Date.now());if(lastLogged-remaining>29000){console.log('Real timer: '+Math.ceil(remaining/1000)+' seconds remaining');lastLogged=remaining}await new Promise(resolve=>setTimeout(resolve,Math.min(15000,Math.max(1,lastDeadline+1500-Date.now()))))}
 const proof=await (await room.fetch('http://room/fixture-alarm-proof')).json();assert.ok(proof.seen,'native alarm fired independently of any state polling');
 result=await call(first,'state',{participantId:a.body.profile.id});assert.equal(result.status,200);assert.equal(result.body.game.phase,'finished');assert.equal(result.body.game.validatedMax,10);assert.ok(result.body.ranking.every(p=>p.points===5&&p.rank===1));assert.ok(result.body.rounds.every(r=>r.closed));
 const late=await call(first,'answer',{gameId,participantId:a.body.profile.id,roundId:r1.id,answerRevision:2,title:'late'});assert.equal(late.status,409);
 const again=await call(owner);assert.ok(again.body.ranking.every(p=>p.points===5));
 console.log('PASS native workerd/SQLite and real 180s alarms: delayed finalization, automatic scoring, shared ties, no premature disclosure and late edit refused.');
}finally{await mf?.dispose();await rm(temp,{recursive:true,force:true})}
