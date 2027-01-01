import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);let esbuild;try{esbuild=require('esbuild')}catch{esbuild=require('../tools/node_modules/esbuild')}
const root=new URL('../',import.meta.url),temp=await mkdtemp(join(tmpdir(),'conubia-legal-'));
const original=JSON.parse(await readFile(new URL('public/conubia/legal/identite.json',root),'utf8'));
const fixture={...original,status:'validated',contactEnabled:true,transactionalEmailReady:true,retentionAutomationReady:true,seller:{name:'Fixture',legalForm:'Test',address:'Adresse de test',enterpriseNumber:'TEST',vatStatus:'Test',email:'fixture@example.invalid',phone:'Test'}};
const records=new Map();let sequence=0;
const sent=[];const env={CONUBIA_EMAIL_FROM:'fixture@example.invalid',CONUBIA_EMAIL:{send:async m=>{sent.push(m);return {messageId:'fixture'}}},WEDDING_BUCKET:{get:async k=>records.has(k)?{json:async()=>JSON.parse(records.get(k).value),etag:records.get(k).etag}:null,put:async(k,v,o={})=>{const old=records.get(k);if(o.onlyIf?.etagDoesNotMatch==='*'&&old)return null;if(o.onlyIf?.etagMatches&&old?.etag!==o.onlyIf.etagMatches)return null;const item={value:v,etag:String(++sequence)};records.set(k,item);return item},delete:async k=>records.delete(k),list:async({prefix})=>({objects:[...records.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false})}};
async function build(name,fixtureIdentity=false){const output=join(temp,name+(fixtureIdentity?'-fixture':'')+'.mjs');await esbuild.build({entryPoints:[new URL('worker/'+name+'.ts',root).pathname],outfile:output,bundle:true,platform:'node',format:'esm',plugins:fixtureIdentity?[{name:'verified-test-identity',setup(b){b.onLoad({filter:/\/legal\/identite\.json$/},()=>({contents:JSON.stringify(fixture),loader:'json'}))}}]:[]});return import(pathToFileURL(output))}
async function request(handler,path,{method='GET',body,cookie='',origin='https://test.invalid',ip='fixture',headers={}}={}){const url=new URL('https://test.invalid'+path),r=await handler(new Request(url,{method,headers:{Origin:origin,Cookie:cookie,'cf-connecting-ip':ip,'Content-Type':'application/json',...headers},body:body===undefined?undefined:JSON.stringify(body)}),env,url);return {status:r.status,body:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]}}
try{
 const real=await build('conubia-legal');
 assert.equal(real.legalIdentityReady(),false);assert.equal(real.legalIdentityReady(fixture),true);
 assert.equal(real.legalCommerceReady({CONUBIA_LEGAL_READY:'true'}),false,'draft identity must block sales even if an env flag is true');
 const status=await request(real.handleLegalRequest,'/api/conubia/legal/status');assert.equal(status.body.enabled,false);
 const emptyBefore=records.size;
 assert.equal((await request(real.handleLegalRequest,'/api/conubia/legal/requests',{method:'POST',body:{email:'fixture@example.invalid'}})).status,503);
 assert.equal(records.size,emptyBefore,'closed contact form must not retain submitted personal data');
 const legal=await build('conubia-legal',true);
 assert.equal(legal.legalCommerceReady({CONUBIA_LEGAL_READY:'true'}),true);
 assert.equal((await request(legal.handleLegalRequest,'/api/conubia/legal/requests',{method:'POST',origin:'https://other.invalid',body:{}})).status,403);
 assert.equal((await request(legal.handleLegalRequest,'/api/conubia/legal/requests',{method:'POST',body:{kind:'withdrawal',email:'fixture@example.invalid',message:'Décision',version:original.version}})).status,400);
 const accepted=await request(legal.handleLegalRequest,'/api/conubia/legal/requests',{method:'POST',body:{kind:'withdrawal',name:'Test',email:'fixture@example.invalid',reference:'ORDER-TEST',message:'Je me rétracte.',version:original.version}});
 assert.equal((await request(legal.handleLegalRequest,'/api/conubia/legal/requests',{method:'POST',body:{kind:'withdrawal',name:'Test',email:'fixture@example.invalid',reference:'',message:'Je souhaite me rétracter ; recherchez le contrat avec mes coordonnées.',version:original.version}})).status,201,'an unknown order reference must not obstruct withdrawal');
 assert.equal(accepted.status,201);assert.equal(accepted.body.receipt.message,'Je me rétracte.');assert.equal(accepted.body.receipt.delivery,'download-only');assert.ok(accepted.body.receipt.createdAt);
 assert.equal((await request(legal.handleLegalRequest,'/api/conubia/legal/requests')).status,405,'requests cannot be listed publicly');
 assert.equal((await legal.listLegalRequests(env,{accountId:'ordinary-client'},new URL('https://test.invalid/'))).status,403);
 env.CONUBIA_LEGAL_ADMIN_ACCOUNT_ID='verified-operator';
 assert.equal((await legal.listLegalRequests(env,{accountId:'ordinary-client'},new URL('https://test.invalid/'))).status,403);
 assert.equal((await legal.listLegalRequests(env,{accountId:'verified-operator'},new URL('https://test.invalid/'))).status,200);
 const accounts=await build('conubia-accounts');
 const register='/api/conubia/account/register',input={email:'account@example.invalid',password:'fixture-password-12'};
 assert.equal((await request(accounts.handleAccounts,register,{method:'POST',body:input})).status,400);
 assert.equal((await request(accounts.handleAccounts,register,{method:'POST',body:{...input,termsAccepted:true,legalVersion:'old'}})).status,400);
 const registered=await request(accounts.handleAccounts,register,{method:'POST',body:{...input,termsAccepted:true,legalVersion:original.version}});assert.equal(registered.status,202);
 const verification=new URL(sent.at(-1).text.match(/https:\/\/test\.invalid\/conubia\/compte\/[^\s]+/)[0]).hash.slice(7);
 assert.equal((await request(accounts.handleAccounts,'/api/conubia/account/verify',{method:'POST',body:{token:verification}})).status,200);
 const userRecord=[...records.entries()].find(([k])=>k.startsWith('conubia-accounts/users/'));
 assert.equal(JSON.parse(userRecord[1].value).legal.termsVersion,original.version);
 assert.ok(JSON.parse(userRecord[1].value).legal.termsAcceptedAt);
 const planner=await build('conubia-planner');
 const event=await request(planner.handlePlanner,'/api/conubia/events',{method:'POST',cookie:registered.cookie,body:{names:'Test & Demo',date:'2027-06-19'}});assert.equal(event.status,200);
 const responsePath='/api/conubia/events/'+event.body.id+'/responses';
 const response={id:crypto.randomUUID(),editToken:'a'.repeat(64),family:'Test',attending:'yes',people:[{name:'Personne test',kind:'adult',allergies:'arachides'}],consent:true,privacyVersion:original.version};
 const headers={Authorization:'Bearer '+event.body.guest,Cookie:registered.cookie};
 assert.equal((await request(planner.handlePlanner,responsePath,{method:'POST',headers,body:response})).status,400,'global response acknowledgement cannot authorize health data');
 response.people[0].healthConsent=true;response.people[0].healthConsentRole='self';
 assert.equal((await request(planner.handlePlanner,responsePath,{method:'POST',headers,body:response})).status,200);
 const saved=JSON.parse(records.get('conubia-rsvp-v1/'+event.body.id+'/responses/'+response.id+'.json').value);
 assert.equal(saved.people[0].healthNoticeVersion,original.version);assert.ok(saved.people[0].healthConsentAt);
 response.people[0].allergies='';response.people[0].healthConsent=false;
 assert.equal((await request(planner.handlePlanner,responsePath,{method:'POST',headers,body:response})).status,200,'presence is allowed without optional health information');
 // The legal hub must be reachable without authentication and consistently versioned.
 for(const slug of ['', 'mentions/','cgv/','cgu/','confidentialite/','cookies/','retractation/','droits/','sous-traitance/']){
  const html=await readFile(new URL('public/conubia/legal/'+slug+'index.html',root),'utf8');
  assert.ok(html.includes('lang="fr"'));assert.ok(html.includes(original.version));assert.ok(html.includes('Version de préparation'));
 }
 const main=await readFile(new URL('public/conubia/index.html',root),'utf8');assert.ok(main.includes('id="accountTerms"'));assert.ok(main.includes('id="checkoutTerms"'));assert.ok(main.includes('/conubia/legal/retractation/'));
 const invitation=await readFile(new URL('public/conubia/invitation/index.html',root),'utf8');
 assert.ok(invitation.includes("people:draft.people.map(p=>({...p,allergies:''"),'health notes are excluded from local draft persistence');
 console.log('PASS legal pages/version; incomplete identity sales gate; closed contact no collection; request receipt; private operator access; versioned account acceptance; separate health agreement and optional response.');
}finally{await rm(temp,{recursive:true,force:true})}
