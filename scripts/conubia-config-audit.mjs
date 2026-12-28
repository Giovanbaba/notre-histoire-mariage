// Read-only deployment diagnostic. Never log tokens, binding values or account IDs.
const token=process.env.CLOUDFLARE_API_TOKEN;
if(!token)throw Error('Deployment credential unavailable');
async function get(path){const r=await fetch('https://api.cloudflare.com/client/v4'+path,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(20000)});const body=await r.json();return {ok:r.ok&&body.success!==false,status:r.status,result:body.result};}
const accounts=await get('/accounts?per_page=50');
if(!accounts.ok){console.log(JSON.stringify({accountsReadable:false,status:accounts.status}));process.exit(0);}
let found=false;
for(const account of accounts.result||[]){
 const settings=await get('/accounts/'+encodeURIComponent(account.id)+'/workers/scripts/notre-histoire-mariage/settings');
 if(!settings.ok)continue;
 found=true;const bindings=settings.result?.bindings||[],names=new Set(bindings.map(b=>b.name));
 const report={workerFound:true,mailBinding:names.has('CONUBIA_EMAIL'),mailAPIKey:names.has('CONUBIA_RESEND_API_KEY')||names.has('RESEND_API_KEY'),mailFrom:names.has('CONUBIA_EMAIL_FROM')||names.has('EMAIL_FROM'),googleClient:names.has('CONUBIA_GOOGLE_CLIENT_ID'),googleSecret:names.has('CONUBIA_GOOGLE_CLIENT_SECRET'),spotifyClient:names.has('CONUBIA_SPOTIFY_CLIENT_ID'),storage:names.has('WEDDING_BUCKET')};
 const addresses=await get('/accounts/'+encodeURIComponent(account.id)+'/email/routing/addresses?per_page=50');
 report.emailRoutingReadable=addresses.ok;
 if(addresses.ok)report.testDestinations=['giovanni.fragapane@gmail.com','conubia.belgium@gmail.com'].map(email=>({recipient:email.startsWith('giovanni.')?'owner':'conubia',verified:(addresses.result||[]).some(a=>a.email?.toLowerCase()===email&&!!a.verified)}));
 console.log(JSON.stringify(report));
}
if(!found)console.log(JSON.stringify({workerFound:false}));
