import {pathToFileURL} from 'node:url';

// Only fixed categories are published. Raw build lines can contain credentials,
// personal addresses, environment variables or untrusted instructions.
export function classifyBuildLines(lines){
 const rules=[
  ['typescript',/\berror TS\d+\b/],
  ['dependency-install',/npm (?:ERR!|error) (?:code |E)|ERR_PNPM_|YN\d{4}:.*(?:failed|error)/i],
  ['durable-object-migration',/(?:durable object|sqlite|migration).*(?:cannot|not allowed|not found|not supported|must |requires?|failed|error)|(?:cannot|must |requires?).*(?:migration|durable object)/i],
  ['cloudflare-authentication',/authentication error|invalid api token|permission denied|not authorized|unauthorized|\[code: (?:10000|10001|9109)\]/i],
  ['missing-binding',/(?:binding|namespace).*(?:not found|does not exist|not configured|missing|invalid)/i],
  ['upload-version',/(?:versions upload|preview).*(?:failed|error|not supported|cannot)/i],
  ['build-command',/failed.*(?:build command|build process)|(?:build command|build process).*failed/i],
  ['deploy-command',/failed.*deploy|deploy.*failed/i]
 ];
 const matches=[];
 for(const [index,row] of lines.entries()){
  const text=(Array.isArray(row)?row.filter(x=>typeof x==='string').join(' '):typeof row==='string'?row:'').replace(/\x1b\[[0-9;]*m/g,'');
  for(const [category,pattern] of rules)if(pattern.test(text)){matches.push({category,line:index+1});break;}
 }
 return {firstRecognized:matches[0]||null,categories:[...new Set(matches.map(x=>x.category))],scannedLines:lines.length};
}

export async function diagnoseLaunch({token,buildId,expectedCommit,fetcher=fetch}){
 if(!token)return {credentialAvailable:false};
 if(buildId&&!/^[a-f0-9-]{36}$/.test(buildId))throw Error('Invalid build UUID');
 if(expectedCommit&&!/^[a-f0-9]{40}$/.test(expectedCommit))throw Error('Invalid expected commit');
 async function get(path){
  try{
   const response=await fetcher('https://api.cloudflare.com/client/v4'+path,{method:'GET',headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(15000),redirect:'error'});
   const body=await response.json();
   return {ok:response.ok&&body.success!==false,status:response.status,result:body.result};
  }catch{return {ok:false,status:0};}
 }
 const report={credentialAvailable:true,readOnly:true},accounts=await get('/accounts?per_page=50');
 report.accountsReadable=accounts.ok;
 if(!accounts.ok){report.accountsStatus=accounts.status;return report;}
 const rows=Array.isArray(accounts.result)?accounts.result:[];
 // One known project, bounded account scan. Never enumerate or output users/data.
 for(const account of rows.slice(0,50)){
  if(typeof account.id!=='string')continue;
  const base='/accounts/'+encodeURIComponent(account.id),settings=await get(base+'/workers/scripts/notre-histoire-mariage/settings');
  if(!settings.ok)continue;
  report.workerFound=true;
  const bindings=Array.isArray(settings.result?.bindings)?settings.result.bindings:[],byName=new Map(bindings.map(b=>[b.name,b]));
  const from=byName.get('CONUBIA_EMAIL_FROM')||byName.get('EMAIL_FROM');
  report.production={storage:byName.has('WEDDING_BUCKET'),gameBinding:byName.get('CONUBIA_GAME')?.class_name==='ConubiaGameRoom',emailBinding:byName.has('CONUBIA_EMAIL'),emailAPIKey:byName.has('CONUBIA_RESEND_API_KEY')||byName.has('RESEND_API_KEY'),emailFrom:!!from,googleClient:byName.has('CONUBIA_GOOGLE_CLIENT_ID'),googleSecret:byName.has('CONUBIA_GOOGLE_CLIENT_SECRET')};
  if(buildId){
   const buildPath=base+'/builds/builds/'+buildId,build=await get(buildPath);
   report.build={readable:build.ok,httpStatus:build.status};
   if(build.ok){
    report.build.status=['queued','initializing','running','stopped'].includes(build.result?.status)?build.result.status:'unknown';
    report.build.outcome=['success','fail','skipped','cancelled','terminated'].includes(build.result?.build_outcome)?build.result.build_outcome:'unknown';
    if(expectedCommit)report.build.expectedCommit=build.result?.build_trigger_metadata?.commit_hash===expectedCommit;
   }
   let cursor,all=[],last,complete=false;const seen=new Set();
   for(let page=0;page<10;page++){
    last=await get(buildPath+'/logs'+(cursor?'?cursor='+encodeURIComponent(cursor):''));
    if(!last.ok)break;
    if(!Array.isArray(last.result?.lines))break;
    all.push(...last.result.lines);
    if(last.result.truncated===false){complete=true;break;}
    const next=last.result.cursor;
    if(typeof next!=='string'||!next||seen.has(next))break;
    seen.add(next);cursor=next;
   }
   report.build.logs={readable:!!last?.ok,httpStatus:last?.status||0,complete,...classifyBuildLines(all)};
  }
  return report;
 }
 report.workerFound=false;return report;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const report=await diagnoseLaunch({token:process.env.CLOUDFLARE_API_TOKEN,buildId:process.env.CONUBIA_DIAGNOSTIC_BUILD_ID,expectedCommit:process.env.CONUBIA_DIAGNOSTIC_COMMIT});
 console.log(JSON.stringify(report,null,2));
 if(!report.workerFound||report.build&&!report.build.logs.complete)process.exitCode=2;
}
