import {createRequire} from 'node:module';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url);let esbuild;try{esbuild=require('esbuild')}catch{esbuild=require('../../tools/node_modules/esbuild')}
const root=new URL('../../',import.meta.url);
export async function createFixture(){
 const temp=await mkdtemp(join(tmpdir(),'conubia-fixture-')),records=new Map(),sent=[];let seq=0,ip=0;
 const bucket={get:async key=>{const row=records.get(key);return row?{etag:row.etag,json:async()=>JSON.parse(row.value)}:null},put:async(key,value,o={})=>{const old=records.get(key);if(o.onlyIf?.etagDoesNotMatch==='*'&&old||o.onlyIf?.etagMatches&&old?.etag!==o.onlyIf.etagMatches)return null;const item={value,etag:String(++seq)};records.set(key,item);return item},delete:async key=>records.delete(key),list:async({prefix})=>({objects:[...records.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false})};
 const env={WEDDING_BUCKET:bucket,CONUBIA_EMAIL_FROM:'fixture@example.invalid',CONUBIA_EMAIL:{send:async message=>{sent.push(message);return {messageId:'fixture-'+sent.length}}}};
 const modules={};
 for(const name of ['accounts','planner','spaces','legal']){const out=join(temp,name+'.mjs');await esbuild.build({entryPoints:[new URL('worker/conubia-'+name+'.ts',root).pathname],outfile:out,bundle:true,platform:'node',format:'esm'});modules[name]=await import(pathToFileURL(out))}
 async function route(request){const url=new URL(request.url);if(url.pathname.startsWith('/api/conubia/account'))return modules.accounts.handleAccounts(request,env,url);if(url.pathname.startsWith('/api/conubia/events'))return modules.planner.handlePlanner(request,env,url);if(url.pathname.startsWith('/api/conubia/spaces'))return modules.spaces.handleSpaces(request,env,url);if(url.pathname.startsWith('/api/conubia/legal'))return modules.legal.handleLegalRequest(request,env,url);return Response.json({error:'Not found'},{status:404})}
 async function api(path,{method='GET',body,cookie='',headers={},origin='https://fixture.invalid'}={}){const url=new URL(path,origin),r=await route(new Request(url,{method,headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json','cf-connecting-ip':'fixture-'+(++ip),...headers},body:body===undefined?undefined:JSON.stringify(body)}));return {status:r.status,body:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0],headers:r.headers}}
 async function user(email){const password='Fixture-password-2026';const signup=await api('/api/conubia/account/register',{method:'POST',body:{email,password,termsAccepted:true,legalVersion:'2026-12-28.1'}});if(signup.status!==202)throw Error('Fixture signup failed: '+JSON.stringify(signup));const token=new URL(sent.at(-1).text.match(/https:\/\/fixture\.invalid\/conubia\/compte\/[^\s]+/)[0]).hash.slice(7);const verified=await api('/api/conubia/account/verify',{method:'POST',body:{token}});if(verified.status!==200)throw Error('Fixture verification failed');return {cookie:signup.cookie,email,password}}
 return {env,records,sent,route,api,user,close:()=>rm(temp,{recursive:true,force:true})};
}
