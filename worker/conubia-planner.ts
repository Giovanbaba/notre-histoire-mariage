import playlistBase from '../public/conubia/playlist-base.json';
import {accountSession,rateLimit} from './conubia-session';
import {mailReady,sendConubiaMail} from './conubia-mail';
import { LEGAL_VERSION } from './conubia-legal';
// Isolated Conubia RSVP records. Never reads or modifies the existing wedding data.
const reply=(v:unknown,status=200)=>new Response(JSON.stringify(v),{status,headers:{'content-type':'application/json','cache-control':'no-store','referrer-policy':'no-referrer'}});
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
const hash=async(s:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),b=>b.toString(16).padStart(2,'0')).join('');
const txt=(v:unknown,n=150)=>String(v||'').trim().slice(0,n);
async function input(r:Request){const t=await r.text();if(t.length>30000)throw Error('Formulaire trop volumineux');return JSON.parse(t)}
function eventData(b:any){return {names:txt(b.names),date:txt(b.date,20),place:txt(b.place),message:txt(b.message,1500),bg:/^#[0-9a-f]{6}$/i.test(b.bg)?b.bg:'#faf8f1',text:/^#[0-9a-f]{6}$/i.test(b.text)?b.text:'#233e35',accent:/^#[0-9a-f]{6}$/i.test(b.accent)?b.accent:'#233e35',theme:txt(b.theme,30)}}
export async function handlePlanner(r:Request,env:any,url:URL){
 const prefix='conubia-rsvp-v1/';const bucket=env.WEDDING_BUCKET;
 if(r.method!=='GET'&&r.headers.get('origin')!==url.origin)return reply({error:'Origine refusée.'},403);
 try{
 if(url.pathname==='/api/conubia/events'&&r.method==='POST'){
  const creator=await accountSession(r,env);if(!creator)return reply({error:'Connectez-vous avec une adresse e-mail confirmée pour créer un mariage.',verificationRequired:true},401);
  const b=eventData(await input(r));if(!b.names||!b.date)return reply({error:'Prénoms et date requis.'},400);
  const id=crypto.randomUUID(),admin=token(),guest=token();await bucket.put(prefix+id+'/event.json',JSON.stringify({...b,ownerAccountId:creator.accountId,adminHash:await hash(admin),guestHash:await hash(guest),createdAt:Date.now()}));await bucket.put('conubia-accounts/memberships/'+creator.accountId+'/'+id+'.json',JSON.stringify({eventId:id,role:'owner'}));await bucket.put(prefix+id+'/playlist.json',JSON.stringify({songs:playlistBase,updatedAt:Date.now()}));return reply({id,admin,guest});
 }
 const m=url.pathname.match(/^\/api\/conubia\/events\/([a-f0-9-]{36})(?:\/(responses|households))?(?:\/([a-f0-9-]{36})\/(send|rotate|revoke))?$/);if(!m)return reply({error:'Adresse inconnue'},404);
 const base=prefix+m[1]+'/',o=await bucket.get(base+'event.json');if(!o)return reply({error:'Invitation introuvable'},404);const e:any=await o.json();const auth=r.headers.get('authorization')?.replace(/^Bearer /,'')||'';const digest=await hash(auth);let member:any=null;const viewer=await accountSession(r,env);if(e.ownerAccountId&&viewer){const v=await bucket.get(base+'members/'+viewer.accountId+'.json');if(v){const row=await v.json();if(row.status==='active')member=row}}
 const admin=e.ownerAccountId?!!viewer&&(viewer.accountId===e.ownerAccountId||member?.role==='coorganizer'):digest===e.adminHash,guest=digest===e.guestHash&&(!e.ownerAccountId||!!viewer);
 if(e.ownerAccountId&&!viewer)return reply({error:'Connectez-vous avec une adresse e-mail confirmée pour ouvrir cette invitation.',verificationRequired:true},401);
 let household:any=null;
 const householdId=r.headers.get('x-conubia-household')||'';
 if(/^[a-f0-9-]{36}$/.test(householdId)){
  const record=await bucket.get(base+'households/'+householdId+'.json');
  if(record){const candidate:any=await record.json();if(candidate.status!=='revoked'&&candidate.tokenHash===digest&&(!e.ownerAccountId||candidate.email===viewer?.email))household=candidate}
 }
 if(!household&&e.ownerAccountId&&viewer){const pointer=await bucket.get('conubia-accounts/guest-invitations/'+viewer.accountId+'/'+m[1]+'.json');if(pointer){const value=await pointer.json(),record=await bucket.get(base+'households/'+value.householdId+'.json');if(record){const candidate=await record.json();if(candidate.email===viewer.email&&candidate.status!=='revoked'&&(!householdId||householdId===candidate.id))household=candidate}}}
 if(!admin&&!guest&&!household)return reply({error:e.ownerAccountId&&viewer?'Cette invitation n’est pas accessible à ce compte. Utilisez l’adresse destinataire.':'Accès refusé'},e.ownerAccountId&&viewer?403:401);
 if(m[2]==='households'&&m[3]&&admin&&r.method==='POST'){
  const key=base+'households/'+m[3]+'.json',object=await bucket.get(key);if(!object)return reply({error:'Foyer introuvable.'},404);const row=await object.json();
  if(m[4]==='revoke'){const saved=await bucket.put(key,JSON.stringify({...row,status:'revoked',revokedAt:Date.now()}),{onlyIf:{etagMatches:object.etag}});if(!saved)return reply({error:'Cette invitation vient de changer.'},409);if(row.email)await bucket.delete('conubia-accounts/guest-invitations/'+await hash(row.email)+'/'+m[1]+'.json');return reply({revoked:true})}
  if(m[4]==='rotate'){const access=token(),saved=await bucket.put(key,JSON.stringify({...row,tokenHash:await hash(access),rotatedAt:Date.now()}),{onlyIf:{etagMatches:object.etag}});if(!saved)return reply({error:'Ce lien vient de changer.'},409);return reply({id:row.id,family:row.family,email:row.email,token:access})}
  if(!mailReady(env))return reply({error:'L’envoi automatique n’est pas encore configuré. Aucun message n’a été envoyé.'},503);
  if(!row.email)return reply({error:'Ajoutez une adresse destinataire avant l’envoi.'},400);
  const b=await input(r);if(await hash(txt(b.token,64))!==row.tokenHash)return reply({error:'Le lien a changé. Renouvelez-le avant de l’envoyer.'},409);
  if(!await rateLimit(env,'household-email',e.ownerAccountId||base,15,3600000)||!await rateLimit(env,'household-email-recipient',base+row.id,3,3600000))return reply({error:'Attendez avant de renvoyer cette invitation.'},429);
  const link=url.origin+'/conubia/invitation/?event='+m[1]+'&household='+row.id+'#k='+b.token;
  try{const sent=await sendConubiaMail(env,row.email,'Conubia — votre invitation au mariage','Bonjour '+row.family+',\n\n'+e.names+' vous invitent à préparer leur grand jour.\n\n'+link+'\n\nCréez ou connectez votre compte avec cette adresse et confirmez votre e-mail. Votre lien privé permet de répondre pour votre foyer.');await bucket.put(key,JSON.stringify({...row,lastSentAt:Date.now(),lastProviderId:sent.messageId}),{onlyIf:{etagMatches:object.etag}});return reply({accepted:true,delivery:'accepted-by-provider'})}catch{return reply({error:'Le prestataire n’a pas confirmé le message. Aucun succès de réception n’est annoncé.'},502)}
 }
 if(m[2]==='households'&&admin){
  if(r.method==='POST'){
   const body=await input(r),name=txt(body.family,100),email=txt(body.email,254).toLowerCase();
   if(e.ownerAccountId&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return reply({error:'Adresse e-mail du foyer requise pour un accès identifié.'},400);
   if(!name)return reply({error:'Nom du foyer requis'},400);
   const id=crypto.randomUUID(),access=token();
   const invitationIndex=email?'conubia-accounts/guest-invitations/'+await hash(email)+'/'+m[1]+'.json':null;
   if(invitationIndex&&await bucket.get(invitationIndex))return reply({error:'Cette adresse possède déjà une invitation pour ce mariage. Renvoyez ou renouvelez son lien existant.'},409);
   await bucket.put(base+'households/'+id+'.json',JSON.stringify({id,family:name,email:email||null,status:'active',tokenHash:await hash(access),createdAt:Date.now()}));
   if(invitationIndex){const indexed=await bucket.put(invitationIndex,JSON.stringify({eventId:m[1],householdId:id}),{onlyIf:{etagDoesNotMatch:'*'}});if(!indexed){await bucket.delete(base+'households/'+id+'.json');return reply({error:'Cette adresse vient de recevoir une invitation. Actualisez la liste.'},409)}}
   return reply({id,family:name,email:email||null,token:access});
  }
  if(r.method==='GET'){
   let cursor:string|undefined,items:any[]=[];
   do{const page=await bucket.list({prefix:base+'households/',cursor});items.push(...page.objects);cursor=page.truncated?page.cursor:undefined}while(cursor);
   const households=await Promise.all(items.map(async item=>{const object=await bucket.get(item.key);const row:any=await object.json();return {id:row.id,family:row.family,email:row.email||null,status:row.status||'active'}}));
   return reply({households});
  }
 }
 if(m[2]==='responses'&&household&&r.method==='GET'){
  const object=await bucket.get(base+'responses/'+household.id+'.json');
  if(!object)return reply({response:null,household:{id:household.id,family:household.family}});
  const row:any=await object.json();delete row.editHash;
  return reply({response:row,household:{id:household.id,family:household.family}});
 }
 if(!m[2]&&r.method==='GET')return reply({...eventData(e),...(household?{household:{id:household.id,family:household.family}}:{})});
 if(!m[2]&&r.method==='PUT'&&admin){await bucket.put(base+'event.json',JSON.stringify({...e,...eventData(await input(r))}));return reply({ok:true})}
 if(m[2]&&r.method==='GET'&&admin){let cursor:string|undefined,objects:any[]=[];do{const p=await bucket.list({prefix:base+'responses/',cursor});objects.push(...p.objects);cursor=p.truncated?p.cursor:undefined}while(cursor);const rows=await Promise.all(objects.map(async o=>{const v=await bucket.get(o.key);return v?await v.json():null}));return reply({rows:rows.filter(Boolean)})}
 if(m[2]&&r.method==='POST'){
  const b=await input(r);if(household){b.id=household.id;b.family=household.family;b.editToken=e.ownerAccountId&&viewer?await hash('conubia-response:'+viewer.accountId+':'+household.id):auth}if(!/^[a-f0-9-]{36}$/.test(b.id||''))return reply({error:'Identifiant de réponse manquant'},400);
  const edit=txt(b.editToken,100);if(!/^[a-f0-9]{64}$/.test(edit))return reply({error:'Clé de réponse manquante'},400);
  const key=base+'responses/'+b.id+'.json',old=await bucket.get(key),eh=await hash(edit);if(old){const prev:any=await old.json();if((prev.editHash!==eh||e.ownerAccountId&&prev.accountId&&prev.accountId!==viewer?.accountId)&&!admin)return reply({error:'Cette réponse ne vous appartient pas'},403)}
  if(!['yes','no'].includes(b.attending))return reply({error:'Choisissez votre présence'},400);
  if(b.attending==='yes'&&(!Array.isArray(b.people)||b.people.length>30))return reply({error:'Une réponse peut contenir de 1 à 30 personnes. Contactez les mariés pour une famille plus nombreuse.'},400);
  if(b.attending==='yes'&&Array.isArray(b.people)&&b.people.slice(0,30).some((p:any)=>txt(p.allergies,300)&&(!(p.healthConsent===true)||!['self','legal-representative','authorized-adult'].includes(p.healthConsentRole)||p.kind==='child'&&p.healthConsentRole!=='legal-representative'||b.privacyVersion!==LEGAL_VERSION)))return reply({error:'Pour chaque besoin de repas renseigné, l’accord explicite et la qualité du déclarant sont requis. Vous pouvez laisser le champ vide.'},400);
  const people=b.attending==='yes'&&Array.isArray(b.people)?b.people.slice(0,30).map((p:any)=>({name:txt(p.name,80),kind:p.kind==='child'?'child':'adult',allergies:txt(p.allergies,300),healthConsent:!!txt(p.allergies,300)&&p.healthConsent===true,healthConsentRole:txt(p.allergies,300)?p.healthConsentRole:null,healthConsentAt:txt(p.allergies,300)?new Date().toISOString():null,healthNoticeVersion:txt(p.allergies,300)?LEGAL_VERSION:null})):[];
  if(!txt(b.family)||b.attending==='yes'&&(!people.length||people.some((p:any)=>!p.name)))return reply({error:'Complétez le nom de famille et chaque invité'},400);
  if(b.consent!==true)return reply({error:'Votre accord pour transmettre ces informations est requis'},400);
  const data={id:b.id,accountId:viewer?.accountId||null,family:txt(b.family,100),attending:b.attending,people,note:txt(b.note,500),updatedAt:Date.now(),noticeVersion:LEGAL_VERSION,responseAcknowledgedAt:new Date().toISOString(),editHash:eh};await bucket.put(key,JSON.stringify(data));return reply({ok:true});
 }
 return reply({error:'Action non disponible'},405);
 }catch{return reply({error:'Impossible de traiter cette demande. Vérifiez les champs et réessayez.'},400)}
}

