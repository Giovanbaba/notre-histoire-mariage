import {createRemoteJWKSet,jwtVerify} from 'jose';
import {consumeAction,digest,issueSession,randomKey,rateLimit} from './conubia-session';
import {LEGAL_VERSION} from './conubia-legal';
const keys=createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const cookie=(state='')=>'conubia_oauth='+state+'; Path=/api/conubia/account/; HttpOnly; Secure; SameSite=Lax; Max-Age='+(state?'600':'0');
export const googleReady=(env:any)=>Boolean(env.CONUBIA_GOOGLE_CLIENT_ID&&env.CONUBIA_GOOGLE_CLIENT_SECRET);
export function validateGoogleClaims(payload:any,nonce:string){if(payload.nonce!==nonce||payload.email_verified!==true||typeof payload.sub!=='string'||!payload.sub||typeof payload.email!=='string'||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email))throw Error('Identité Google non confirmée.');return {subject:payload.sub,email:payload.email.trim().toLowerCase()}}
export async function startGoogle(request:Request,env:any,url:URL,body:any){if(!googleReady(env))return Response.json({error:'La connexion Google est en préparation.'},{status:503});if(!await rateLimit(env,'google-start',request.headers.get('cf-connecting-ip')||'local'))return Response.json({error:'Réessayez dans une minute.'},{status:429});
 const state=randomKey(),nonce=randomKey(),verifier=randomKey(),now=Date.now();
 await env.WEDDING_BUCKET.put('conubia-accounts/actions/google/'+await digest(state),JSON.stringify({nonce,verifier,createdAt:now,expiresAt:now+600000,termsAccepted:body.termsAccepted===true&&body.legalVersion===LEGAL_VERSION}));
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));const challenge=btoa(String.fromCharCode(...bytes)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
 const params=new URLSearchParams({client_id:env.CONUBIA_GOOGLE_CLIENT_ID,redirect_uri:url.origin+'/api/conubia/account/google/callback',response_type:'code',scope:'openid email profile',state,nonce,code_challenge:challenge,code_challenge_method:'S256',prompt:'select_account'});
 return Response.json({url:'https://accounts.google.com/o/oauth2/v2/auth?'+params},{headers:{'Set-Cookie':cookie(state),'Cache-Control':'no-store'}});
}
export async function finishGoogle(request:Request,env:any,url:URL){const fail=()=>new Response(null,{status:303,headers:{Location:url.origin+'/conubia/compte/?google=failed','Set-Cookie':cookie(),'Cache-Control':'no-store'}});try{
 if(!googleReady(env)||url.searchParams.has('error'))return fail();
 const state=url.searchParams.get('state')||'',browser=request.headers.get('cookie')?.match(/(?:^|; )conubia_oauth=([a-f0-9]{64})/)?.[1];if(!browser||browser!==state)return fail();
 const action=await consumeAction(env,'google',state);if(!action)return fail();
 const tokenResponse=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:env.CONUBIA_GOOGLE_CLIENT_ID,client_secret:env.CONUBIA_GOOGLE_CLIENT_SECRET,grant_type:'authorization_code',code:url.searchParams.get('code')||'',redirect_uri:url.origin+'/api/conubia/account/google/callback',code_verifier:action.verifier})});
 const token:any=await tokenResponse.json();if(!tokenResponse.ok||typeof token.id_token!=='string')return fail();
 const verified=await jwtVerify(token.id_token,keys,{issuer:['https://accounts.google.com','accounts.google.com'],audience:env.CONUBIA_GOOGLE_CLIENT_ID,algorithms:['RS256'],maxTokenAge:'10 minutes'});
 const user=validateGoogleClaims(verified.payload,action.nonce),accountId=await digest(user.email),key='conubia-accounts/users/'+accountId;
 const old=await env.WEDDING_BUCKET.get(key);let account=old?await old.json():null;
 if(!account){if(!action.termsAccepted)return fail();account={email:user.email,googleSubject:user.subject,emailVerifiedAt:Date.now(),createdAt:Date.now(),legal:{termsVersion:LEGAL_VERSION,termsAcceptedAt:new Date().toISOString(),privacyNoticeVersion:LEGAL_VERSION}};const written=await env.WEDDING_BUCKET.put(key,JSON.stringify(account),{onlyIf:{etagDoesNotMatch:'*'}});if(!written)return fail()}
 else {if(account.googleSubject&&account.googleSubject!==user.subject)return fail();if(!account.emailVerifiedAt){delete account.hash;delete account.salt;delete account.recoveryHash;account.changedAt=Date.now();account.sessionVersion=(account.sessionVersion||0)+1}account.emailVerifiedAt=account.emailVerifiedAt||Date.now();account.googleSubject=user.subject;const written=await env.WEDDING_BUCKET.put(key,JSON.stringify(account),{onlyIf:{etagMatches:old.etag}});if(!written)return fail()}
 const headers=new Headers({Location:url.origin+'/conubia/compte/?google=success','Cache-Control':'no-store'});headers.append('Set-Cookie',cookie());headers.append('Set-Cookie',await issueSession(env,accountId,user.email));return new Response(null,{status:303,headers});
 }catch{return fail()}}
