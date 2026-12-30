import assert from 'node:assert/strict';
import {classifyBuildLines,diagnoseLaunch} from '../scripts/conubia-launch-diagnostic.mjs';
const secret='PRIVATE-DIAGNOSTIC-FIXTURE',account='private-account',buildId='20c6ace4-9f61-4e58-a79f-d08a05fe1b51',commit='d08487ffedba81cbda6ebe71a260d347f371d8cf';
let checks=0;function eq(a,b){assert.deepEqual(a,b);checks++;}
eq(await diagnoseLaunch({}),{credentialAvailable:false});
await assert.rejects(()=>diagnoseLaunch({token:secret,buildId:'../wrong'}));checks++;
const calls=[];
function fixture({denyLogs=false,repeat=false,failNetwork=false}={}){return async(url,options)=>{
 calls.push({url,options});eq(options.method,'GET');eq(options.redirect,'error');eq(options.headers.Authorization,'Bearer '+secret);
 if(failNetwork)throw Error('private failure '+secret);
 if(url.endsWith('/accounts?per_page=50'))return Response.json({success:true,result:[{id:account}]});
 if(url.endsWith('/settings'))return Response.json({success:true,result:{bindings:[{name:'WEDDING_BUCKET'},{name:'CONUBIA_GAME',class_name:'ConubiaGameRoom'},{name:'CONUBIA_EMAIL_FROM',text:'private@example.invalid'},{name:'RESEND_API_KEY',text:secret}]}});
 if(url.endsWith('/'+buildId))return Response.json({success:true,result:{status:'stopped',build_outcome:'fail',build_trigger_metadata:{commit_hash:commit,environment_variables:{SECRET:secret},author:'private@example.invalid'}}});
 if(denyLogs)return Response.json({success:false,errors:[{message:secret}]},{status:403});
 if(url.includes('cursor='))return Response.json({success:true,result:{lines:[[123,'deploy failed '+secret]],cursor:repeat?'next':undefined,truncated:repeat}});
 return Response.json({success:true,result:{lines:[[122,'normal private@example.invalid '+secret],[123,'\u001b[31merror TS2322: private source '+secret]],cursor:'next',truncated:true}});
};}
const report=await diagnoseLaunch({token:secret,buildId,expectedCommit:commit,fetcher:fixture()});
eq(report.workerFound,true);eq(report.production.gameBinding,true);eq(report.production.emailBinding,false);eq(report.build.expectedCommit,true);eq(report.build.logs.complete,true);eq(report.build.logs.firstRecognized,{category:'typescript',line:2});eq(report.build.logs.categories,['typescript','deploy-command']);
const serialized=JSON.stringify(report);for(const data of [secret,account,'private@example.invalid','private source']){eq(serialized.includes(data),false);}
const denied=await diagnoseLaunch({token:secret,buildId,fetcher:fixture({denyLogs:true})});eq(denied.build.logs.readable,false);eq(denied.build.logs.httpStatus,403);eq(denied.build.logs.complete,false);eq(denied.build.logs.firstRecognized,null);
const repeated=await diagnoseLaunch({token:secret,buildId,fetcher:fixture({repeat:true})});eq(repeated.build.logs.complete,false);eq(repeated.build.logs.scannedLines,3);
const network=await diagnoseLaunch({token:secret,fetcher:fixture({failNetwork:true})});eq(network.accountsReadable,false);eq(JSON.stringify(network).includes(secret),false);
eq(classifyBuildLines([[1,'Durable Object class requires a migration'],[2,'invalid API token']]).categories,['durable-object-migration','cloudflare-authentication']);
eq(classifyBuildLines([[1,'unrecognized private failure '+secret]]).firstRecognized,null);
eq(calls.every(c=>c.url.startsWith('https://api.cloudflare.com/client/v4/')),true);
console.log('PASS '+checks+' read-only diagnostic checks: GET-only requests, pagination, missing permissions, network failure, first recognized category and private log suppression.');
