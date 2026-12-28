import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);let esbuild;try{esbuild=require('esbuild')}catch{esbuild=require('../tools/node_modules/esbuild')}
const root=new URL('../',import.meta.url),temp=await mkdtemp(join(tmpdir(),'conubia-auth-'));
const records=new Map(),sent=[];let seq=0,ipSeq=0;
const bucket={get:async k=>{const row=records.get(k);return row?{etag:row.etag,json:async()=>JSON.parse(row.value)}:null},put:async(k,v,o={})=>{const row=records.get(k);if(o.onlyIf?.etagDoesNotMatch==='*'&&row||o.onlyIf?.etagMatches&&o.onlyIf.etagMatches!==row?.etag)return null;const item={value:v,etag:String(++seq)};records.set(k,item);return item},delete:async k=>records.delete(k),list:async({prefix})=>({objects:[...records.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false})};
const env={WEDDING_BUCKET:bucket,CONUBIA_EMAIL_FROM:'test@example.invalid',CONUBIA_EMAIL:{send:async m=>{sent.push(m);return {messageId:'test-'+sent.length}}}};
async function build(name){const output=join(temp,name+'.mjs');await esbuild.build({entryPoints:[new URL('worker/'+name+'.ts',root).pathname],outfile:output,bundle:true,platform:'node',format:'esm'});return import(pathToFileURL(output))}
const tokenFromMail=m=>new URL(m.text.match(/https:\/\/test\.invalid\/conubia\/compte\/[^\s]+/)[0]).hash.slice(7);
try{
 const {handleAccounts}=await build('conubia-accounts');const {digest,rateLimit}=await build('conubia-session');
 const api=async(path,body,options={})=>{const url=new URL('https://test.invalid/api/conubia/account'+path);const response=await handleAccounts(new Request(url,{method:options.method||(body?'POST':'GET'),headers:{Origin:options.origin||url.origin,Cookie:options.cookie||'','Content-Type':'application/json','cf-connecting-ip':options.ip||'fixture-'+(++ipSeq)},body:body?JSON.stringify(body):undefined}),options.env||env,url);const cookie=response.headers.get('set-cookie');let data;try{data=await response.json()}catch{}return {status:response.status,body:data,cookie:cookie?.split(';')[0],headers:response.headers}};
 const input={email:'one@example.invalid',password:'test-password-long-1',termsAccepted:true,legalVersion:'2026-12-28.1'};
 assert.equal((await api('/register',{...input,termsAccepted:false})).status,400);
 const empty={...env,CONUBIA_EMAIL:undefined};assert.equal((await api('/register',input,{env:empty})).status,503);assert.equal([...records.keys()].filter(k=>k.includes('/users/')).length,0);
 const signup=await api('/register',input);assert.equal(signup.status,202);assert.equal(signup.body.emailVerified,false);assert.equal(sent.length,1);assert.ok(signup.cookie);
 assert.equal((await api('/project',null,{cookie:signup.cookie})).status,403);
 assert.equal((await api('',null,{cookie:signup.cookie})).body.emailVerified,false);
 const verification=tokenFromMail(sent[0]);assert.equal(signup.body.token,undefined);assert.equal(signup.body.verificationUrl,undefined);
 await api('/verify',null,{method:'GET',cookie:signup.cookie});
 const actionKey='conubia-accounts/actions/verify/'+await digest(verification);assert.equal(JSON.parse(records.get(actionKey).value).usedAt,undefined,'GET must not consume verification link');
 assert.equal((await api('/verify',{token:'bad'})).status,400);
 const simultaneous=await Promise.all([api('/verify',{token:verification}),api('/verify',{token:verification})]);assert.deepEqual(simultaneous.map(x=>x.status).sort(),[200,400]);
 assert.equal((await api('/project',null,{cookie:signup.cookie})).status,200);
 assert.equal((await api('/verify',{token:verification})).status,400);
 const login=await api('/login',input);assert.equal(login.status,200);assert.equal(login.body.emailVerified,true);
 const draft={format:'conubia-studio-v2',state:{blocks:[{id:'one',type:'text',title:'Brouillon de recette'}]}};
 const saved=await api('/project',{version:null,project:draft},{method:'PUT',cookie:login.cookie});assert.equal(saved.status,200);
 assert.deepEqual((await api('/project',null,{cookie:login.cookie})).body.project,draft);
 assert.equal((await api('/project',{version:null,project:draft},{method:'PUT',cookie:login.cookie})).status,409);
 assert.equal((await api('/project',{version:saved.body.version,project:draft},{method:'PUT',cookie:login.cookie})).status,200);
 assert.equal((await api('/login',{...input,password:'incorrect-password'})).status,401);
 const unknown=await api('/forgot',{email:'unknown@example.invalid'});const known=await api('/forgot',{email:input.email});assert.deepEqual(unknown.body,known.body);assert.equal(sent.length,2);
 const reset=tokenFromMail(sent[1]);assert.equal((await api('/verify',{token:reset})).status,400,'reset cannot be used as a verification token');
 const changed=await api('/reset',{token:reset,password:'new-test-password-long'});assert.equal(changed.status,200);assert.equal((await api('',null,{cookie:login.cookie})).status,401);assert.equal((await api('',null,{cookie:signup.cookie})).status,401);assert.equal((await api('',null,{cookie:changed.cookie})).status,200);
 assert.equal((await api('/reset',{token:reset,password:'another-test-password-long'})).status,400);
 assert.equal((await api('/login',input)).status,401);assert.equal((await api('/login',{...input,password:'new-test-password-long'})).status,200);
 await api('/forgot',{email:input.email});const expired=tokenFromMail(sent.at(-1)),expiredKey='conubia-accounts/actions/reset/'+await digest(expired),row=JSON.parse(records.get(expiredKey).value);await bucket.put(expiredKey,JSON.stringify({...row,expiresAt:1}));assert.equal((await api('/reset',{token:expired,password:'yet-another-long-password'})).status,400);
 const revocation=await api('/sessions/revoke',{}, {cookie:changed.cookie});assert.equal(revocation.status,200);assert.equal((await api('',null,{cookie:changed.cookie})).status,401);
 assert.equal((await api('/options')).body.googleReady,false);assert.equal((await api('/google/start',{})).status,503);
 assert.equal((await api('/register',input,{origin:'https://other.invalid'})).status,403);
 const parallel=await Promise.all(Array.from({length:12},()=>rateLimit(env,'parallel','test',8,60000)));assert.equal(parallel.filter(Boolean).length,8,'parallel CAS counter cannot exceed limit');
 // Google verification uses jose against a synthetic issuer fixture, never a real Google account.
 const {SignJWT,generateKeyPair,exportJWK}=await import('jose');const pair=await generateKeyPair('RS256'),jwk=await exportJWK(pair.publicKey);jwk.kid='fixture';jwk.alg='RS256';
 env.CONUBIA_GOOGLE_CLIENT_ID='fixture-google-client';env.CONUBIA_GOOGLE_CLIENT_SECRET='fixture-google-secret';
 const googleStart=await api('/google/start',{termsAccepted:true,legalVersion:input.legalVersion});assert.equal(googleStart.status,200);const authorization=new URL(googleStart.body.url);assert.equal(authorization.origin,'https://accounts.google.com');assert.equal(authorization.searchParams.get('code_challenge_method'),'S256');
 const state=authorization.searchParams.get('state'),nonce=authorization.searchParams.get('nonce');
 const signed=await new SignJWT({sub:'fixture-google-sub',email:'google@example.invalid',email_verified:true,nonce}).setProtectedHeader({alg:'RS256',kid:'fixture'}).setIssuedAt().setExpirationTime('5m').setIssuer('https://accounts.google.com').setAudience(env.CONUBIA_GOOGLE_CLIENT_ID).sign(pair.privateKey);
 const realFetch=globalThis.fetch;try{globalThis.fetch=async target=>{const url=String(target);if(url==='https://oauth2.googleapis.com/token')return Response.json({id_token:signed});if(url==='https://www.googleapis.com/oauth2/v3/certs')return Response.json({keys:[jwk]});throw Error('Unexpected external request in test')};
  const callback=await api('/google/callback?state='+state+'&code=fixture-code',null,{cookie:googleStart.cookie});assert.equal(callback.status,303);assert.ok(callback.headers.get('location').endsWith('google=success'));
  const account=JSON.parse(records.get('conubia-accounts/users/'+await digest('google@example.invalid')).value);assert.equal(account.googleSubject,'fixture-google-sub');assert.ok(account.emailVerifiedAt);
  const repeat=await api('/google/callback?state='+state+'&code=fixture-code',null,{cookie:googleStart.cookie});assert.ok(repeat.headers.get('location').endsWith('google=failed'));
 }finally{globalThis.fetch=realFetch}
 console.log('PASS signup pending; provider unavailable; private-access verification; one-use/expiry/purpose; cross-browser confirmation; reset/revocation; parallel rate limit; Google signed fixture/state/PKCE and replay refusal.');
}finally{await rm(temp,{recursive:true,force:true})}
