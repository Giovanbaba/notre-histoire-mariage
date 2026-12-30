import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const temp=await mkdtemp(join(tmpdir(),'conubia-mail-'));const originalFetch=globalThis.fetch;let checks=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++},reject=async fn=>{await assert.rejects(fn);checks++};
try{
 const output=join(temp,'mail.mjs');await build({entryPoints:[new URL('../worker/conubia-mail.ts',import.meta.url).pathname],outfile:output,bundle:true,platform:'node',format:'esm'});
 const {mailReady,sendConubiaMail,sendAccountAction}=await import(pathToFileURL(output));const sent=[];
 const env={CONUBIA_EMAIL_FROM:'sender@example.invalid',CONUBIA_EMAIL:{send:async m=>{sent.push(m);return {messageId:'native-fixture'}}}};
 eq(mailReady(env),true);eq(mailReady({}),false);eq(mailReady({...env,CONUBIA_EMAIL:{send:true}}),false);
 eq(mailReady({...env,CONUBIA_EMAIL_TEST_ONLY:'true'}),false);
 const testEnv={...env,CONUBIA_EMAIL_TEST_ONLY:'true',CONUBIA_EMAIL_TEST_RECIPIENTS:' one@example.invalid, TWO@example.invalid '};
 eq(mailReady(testEnv),true);
 eq((await sendConubiaMail(testEnv,'two@example.invalid','Subject','<script>private</script>')).provider,'cloudflare');
 eq(sent[0].to,'two@example.invalid');eq(sent[0].html.includes('<script>'),false);eq(sent[0].html.includes('&lt;script&gt;'),true);
 for(const to of ['other@example.invalid','one@example.invalid.evil','bad\n@example.invalid'])await reject(()=>sendConubiaMail(testEnv,to,'Test','Text'));
 eq(sent.length,1);
 await reject(()=>sendConubiaMail(env,'one@example.invalid','Test\r\nBcc: other@example.invalid','Text'));
 await reject(()=>sendConubiaMail({...env,CONUBIA_EMAIL_REPLY_TO:'bad\n@example.invalid'},'one@example.invalid','Test','Text'));
 for(const response of [undefined,{}, {id:'legacy-id'}, {messageId:''}])await reject(()=>sendConubiaMail({...env,CONUBIA_EMAIL:{send:async()=>response}},'one@example.invalid','Test','Text'));
 await reject(()=>sendConubiaMail({...env,CONUBIA_EMAIL:{send:async()=>{throw Error('Provider failed')}}},'one@example.invalid','Test','Text'));
 const resend={CONUBIA_EMAIL_FROM:'sender@example.invalid',CONUBIA_RESEND_API_KEY:'synthetic-fixture-key'};
 const calls=[];globalThis.fetch=async(url,o)=>{calls.push({url,o});return Response.json({id:'resend-fixture'})};
 eq((await sendConubiaMail(resend,'one@example.invalid','Test','Text')).messageId,'resend-fixture');eq(calls[0].url,'https://api.resend.com/emails');eq(JSON.parse(calls[0].o.body).to,['one@example.invalid']);
 globalThis.fetch=async()=>Response.json({error:'provider fixture'},{status:429});await reject(()=>sendConubiaMail(resend,'one@example.invalid','Test','Text'));
 globalThis.fetch=async()=>Response.json({});await reject(()=>sendConubiaMail(resend,'one@example.invalid','Test','Text'));
 // Failed sends must invalidate action links, even when the transport resolves
 // without the mandatory native acknowledgement. No real network is used.
 const rows=new Map(),storage={get:async k=>rows.has(k)?{etag:'one',json:async()=>JSON.parse(rows.get(k))}:null,put:async(k,v)=>{rows.set(k,v);return {etag:'one'}}};
 await reject(()=>sendAccountAction({...env,WEDDING_BUCKET:storage,CONUBIA_EMAIL:{send:async()=>({})}},'https://fixture.invalid','fixture-account','one@example.invalid','verify'));
 eq(rows.size,1);eq(JSON.parse([...rows.values()][0]).cancelled,true);
 const before=sent.length;await reject(()=>sendAccountAction({...testEnv,WEDDING_BUCKET:storage},'https://fixture.invalid','fixture-account','other@example.invalid','verify'));eq(sent.length,before);eq([...rows.values()].map(JSON.parse).every(x=>x.cancelled),true);
 console.log('PASS '+checks+' mail checks: approved test recipients only, native acknowledgement required, provider failures, escaped content, header validation and failed action links cancelled. No real mail sent.');
}finally{globalThis.fetch=originalFetch;await rm(temp,{recursive:true,force:true})}
