import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdtemp,rm,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);
let esbuild;try{esbuild=require('esbuild')}catch{esbuild=require('../tools/node_modules/esbuild')}
const temp=await mkdtemp(join(tmpdir(),'conubia-commerce-'));
try{
 const identity=JSON.parse(await readFile(new URL('../public/conubia/legal/identite.json',import.meta.url),'utf8'));
 const fixture={...identity,status:'validated',transactionalEmailReady:true,retentionAutomationReady:true,seller:{name:'Fixture only',legalForm:'Test',address:'Adresse fictive',enterpriseNumber:'TEST',vatStatus:'Test',email:'fixture@example.invalid',phone:'Test'}};
 await esbuild.build({plugins:[{name:'legal-test-fixture',setup(build){build.onLoad({filter:/\/legal\/identite\.json$/},()=>({contents:JSON.stringify(fixture),loader:'json'}))}}],entryPoints:[new URL('../worker/conubia-commerce.ts',import.meta.url).pathname],outfile:join(temp,'commerce.mjs'),bundle:true,platform:'node',format:'esm'});
 const {commerceReady,handleCommerce,activateOrder}=await import(pathToFileURL(join(temp,'commerce.mjs')));
 const catalog=JSON.parse(await readFile(new URL('../public/conubia/offres.json',import.meta.url),'utf8'));
 const items=new Map(),id='a'.repeat(64),account={accountId:id,email:'fixture@example.com'};
 const env={CONUBIA_SALES_ENABLED:'true',CONUBIA_LEGAL_READY:'true',CONUBIA_STRIPE_SECRET:'test_fixture',CONUBIA_STRIPE_WEBHOOK_SECRET:'fixture',CONUBIA_TERMS_URL:'https://example.com/terms',WEDDING_BUCKET:{get:async k=>items.has(k)?{json:async()=>JSON.parse(items.get(k))}:null,put:async(k,v)=>items.set(k,v)}};
 const url=new URL('https://example.com/api/conubia/account/checkout');
 assert.equal(commerceReady(env),false,'legacy sales flag must not open the incomplete product');
 assert.equal((await handleCommerce(new Request(url,{method:'POST',body:'{}'}),env,url,account)).status,503);
 env.CONUBIA_PRODUCT_READY='true';
 assert.equal((await handleCommerce(new Request(url,{method:'POST',body:JSON.stringify({planId:'fake'})}),env,url,account)).status,400);
 const realFetch=globalThis.fetch;
 try{
 for(const plan of catalog.plans){
  items.clear();
  items.set('conubia-accounts/preview-links/'+id+'.json',JSON.stringify({id}));
  items.set('conubia-accounts/previews/'+id+'.json',JSON.stringify({html:'<!doctype html><html>Fixture</html>'}));
  let checkoutParams;
  globalThis.fetch=async(_,options)=>{checkoutParams=options.body;return Response.json({id:'cs_test_'+plan.id,url:'https://checkout.stripe.com/test',status:'open'})};
  const response=await handleCommerce(new Request(url,{method:'POST',body:JSON.stringify({planId:plan.id,amount:1,photos:999999,termsAccepted:true,legalVersion:identity.version,serviceStart:'after-withdrawal-window'})}),env,url,account);
  assert.equal(response.status,200);
  assert.equal(checkoutParams.get('line_items[0][price_data][unit_amount]'),String(plan.amount));
  assert.equal(checkoutParams.get('metadata[planId]'),plan.id);
  const session={id:'cs_test_'+plan.id,client_reference_id:id,payment_status:'paid',currency:'eur',amount_total:plan.amount,created:Math.floor(Date.now()/1000),metadata:{product:catalog.version,planId:plan.id,legalVersion:identity.version}};
  assert.equal(await activateOrder({...session,amount_total:1},env),false);
  assert.equal(await activateOrder({...session,payment_status:'unpaid'},env),false);
  assert.equal(await activateOrder({...session,metadata:{...session.metadata,planId:'fake'}},env),false);
  assert.equal(await activateOrder(session,env),true);
  const entitlementKey='conubia-accounts/entitlements/'+id+'.json';
  const first=items.get(entitlementKey),entitlement=JSON.parse(first);
  assert.equal(entitlement.planId,plan.id);
  assert.equal(entitlement.legalVersion,identity.version);
  assert.ok(entitlement.serviceStartsAt>=entitlement.paidAt+14*86400000);
  assert.equal(entitlement.capacity.photos,plan.photos);
  assert.equal(entitlement.capacity.videoBytes,plan.videoGB*1e9);
  assert.equal(entitlement.capacity.audioBytes,plan.audioGB*1e9);
  assert.equal(await activateOrder(session,env),true);
  assert.equal(items.get(entitlementKey),first,'retry must not extend or change the entitlement');
 }
 }finally{globalThis.fetch=realFetch}
 console.log('PASS three server-priced plans; unknown plan; client price tampering; unpaid refusal; entitlements; retry; independent readiness gate.');
}finally{await rm(temp,{recursive:true,force:true})}
