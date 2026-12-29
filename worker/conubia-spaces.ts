import {initialPlaylist,prepareSong,preparePlaylist,checkSongAnswer,readyForGame,spotifyPlaylistURL} from '../shared/conubia-answers';
import {accountSession,digest,randomKey,rateLimit} from './conubia-session';
import {mailReady,sendConubiaMail} from './conubia-mail';
const json=(v:any,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
const txt=(v:any,n=160)=>typeof v==='string'?v.trim().slice(0,n):'';
const email=(v:any)=>typeof v==='string'&&/^[^\s@\r\n]+@[^\s@\r\n]+\.[^\s@\r\n]+$/.test(v);
async function body(r:Request){const value=await r.text();if(value.length>150000)throw Error('Demande trop volumineuse.');return JSON.parse(value)}
const base=(id:string)=>'conubia-rsvp-v1/'+id+'/';
const index=(accountId:string,eventId:string)=>'conubia-accounts/memberships/'+accountId+'/'+eventId+'.json';
async function read(bucket:any,key:string){const o=await bucket.get(key);return o?{object:o,data:await o.json()}:null}
export async function spaceAccess(request:Request,env:any,eventId:string){const session=await accountSession(request,env);if(!session)return null;const item=await read(env.WEDDING_BUCKET,base(eventId)+'event.json');if(!item)return null;
 if(item.data.ownerAccountId===session.accountId)return {session,event:item.data,role:'owner'};
 const membership=await read(env.WEDDING_BUCKET,base(eventId)+'members/'+session.accountId+'.json');if(membership?.data.status==='active')return {session,event:item.data,role:membership.data.role};
 return null;
}
export async function handleSpaces(request:Request,env:any,url:URL){
 if(request.method!=='GET'&&request.headers.get('origin')!==url.origin)return json({error:'Origine refusée.'},403);
 const session=await accountSession(request,env);if(!session)return json({error:'Connectez-vous avec une adresse e-mail confirmée.',verificationRequired:true},401);
 const bucket=env.WEDDING_BUCKET;
 try{
 if(url.pathname==='/api/conubia/spaces'){
  if(request.method==='GET'){let cursor,objects:any[]=[];do{const page:any=await bucket.list({prefix:'conubia-accounts/memberships/'+session.accountId+'/',cursor});objects.push(...page.objects);cursor=page.truncated?page.cursor:undefined}while(cursor);const rows=await Promise.all(objects.map(async (x:any)=>{const row=await read(bucket,x.key);if(!row)return null;const access=await spaceAccess(request,env,row.data.eventId);if(!access)return null;return {id:row.data.eventId,role:access.role,names:access.event.names,date:access.event.date,place:access.event.place}}));const invitationsPage=await bucket.list({prefix:'conubia-accounts/guest-invitations/'+session.accountId+'/'});const invitations=await Promise.all(invitationsPage.objects.map(async (x:any)=>{const entry=await read(bucket,x.key);if(!entry)return null;const event=await read(bucket,base(entry.data.eventId)+'event.json'),house=await read(bucket,base(entry.data.eventId)+'households/'+entry.data.householdId+'.json');return event&&house&&house.data.email===session.email&&house.data.status!=='revoked'?{eventId:entry.data.eventId,names:event.data.names,date:event.data.date,family:house.data.family}:null}));return json({spaces:rows.filter(Boolean),invitations:invitations.filter(Boolean),emailReady:mailReady(env)})}
  if(request.method==='POST'){
   if(!await rateLimit(env,'create-space',session.accountId,5,3600000))return json({error:'Limite de création atteinte. Réessayez plus tard.'},429);
   const b=await body(request),names=txt(b.names),date=txt(b.date,10);if(!names||!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date+'T12:00:00Z')))return json({error:'Prénoms et date valides requis.'},400);
   const id=crypto.randomUUID(),admin=randomKey(),guest=randomKey(),event={names,date,place:txt(b.place),message:txt(b.message,1500),bg:'#faf8f1',text:'#233e35',accent:'#233e35',theme:'editorial',ownerAccountId:session.accountId,adminHash:await digest(admin),guestHash:await digest(guest),createdAt:Date.now()};
   await bucket.put(base(id)+'event.json',JSON.stringify(event),{onlyIf:{etagDoesNotMatch:'*'}});await bucket.put(index(session.accountId,id),JSON.stringify({eventId:id,role:'owner'}));await bucket.put(base(id)+'playlist.json',JSON.stringify({songs:initialPlaylist(),updatedAt:Date.now()}));return json({id,admin,guest},201);
  }
  return json({error:'Méthode refusée.'},405);
 }
 const match=url.pathname.match(/^\/api\/conubia\/spaces\/([a-f0-9-]{36})(?:\/(members|accept|playlist|playlist-check))?(?:\/([a-f0-9]{64}))?$/);if(!match)return json({error:'Adresse inconnue.'},404);const id=match[1];
 if(match[2]==='accept'&&request.method==='POST'){
  const b=await body(request),item=await read(bucket,base(id)+'members/'+session.accountId+'.json');if(!item||item.data.email!==session.email||item.data.status!=='pending'||item.data.expiresAt<=Date.now()||await digest(txt(b.token,64))!==item.data.inviteHash)return json({error:'Invitation invalide, expirée ou adressée à un autre compte.'},403);
  const next={...item.data,status:'active',acceptedAt:Date.now()};delete next.inviteHash;const saved=await bucket.put(base(id)+'members/'+session.accountId+'.json',JSON.stringify(next),{onlyIf:{etagMatches:item.object.etag}});if(!saved)return json({error:'Cette invitation a déjà été utilisée ou modifiée.'},409);
  await bucket.put(index(session.accountId,id),JSON.stringify({eventId:id,role:next.role}));return json({accepted:true,eventId:id,role:next.role});
 }
 const access=await spaceAccess(request,env,id);if(!access)return json({error:'Vous n’avez pas accès à cet espace.'},403);
 if(!match[2]&&request.method==='GET')return json({id,role:access.role,names:access.event.names,date:access.event.date,place:access.event.place});
 if(match[2]==='members'){
  if(access.role!=='owner')return json({error:'Seuls les mariés gèrent les accès.'},403);
  if(request.method==='GET'){const page:any=await bucket.list({prefix:base(id)+'members/'});const rows=await Promise.all(page.objects.map(async (x:any)=>{const r=await read(bucket,x.key);return r?{accountId:r.data.accountId,email:r.data.email,role:r.data.role,status:r.data.status}:null}));return json({members:rows.filter(Boolean)})}
  if(request.method==='DELETE'&&match[3]){const key=base(id)+'members/'+match[3]+'.json',row=await read(bucket,key);if(!row)return json({error:'Accès introuvable.'},404);const saved=await bucket.put(key,JSON.stringify({...row.data,status:'revoked',revokedAt:Date.now()}),{onlyIf:{etagMatches:row.object.etag}});if(!saved)return json({error:'Cet accès vient de changer. Actualisez.'},409);await bucket.delete(index(match[3],id));return json({revoked:true})}
  if(request.method==='POST'){
   const b=await body(request),to=txt(b.email,254).toLowerCase();if(!email(to)||!['dj','coorganizer'].includes(b.role))return json({error:'Adresse et rôle valides requis.'},400);
   if(b.sendEmail===true&&!mailReady(env))return json({error:'L’envoi automatique n’est pas encore configuré. Vous pouvez préparer un lien privé.'},503);
   if(!await rateLimit(env,'invite-member',session.accountId,15,3600000))return json({error:'Limite d’invitations atteinte.'},429);
   const accountId=await digest(to);if(accountId===session.accountId)return json({error:'Vous êtes déjà propriétaire de cet espace.'},400);
   const token=randomKey(),record={accountId,email:to,role:b.role,status:'pending',inviteHash:await digest(token),createdAt:Date.now(),expiresAt:Date.now()+7*86400000};await bucket.put(base(id)+'members/'+accountId+'.json',JSON.stringify(record));
   const link=url.origin+'/conubia/espace/?event='+id+'#invite='+token;let delivery='not-sent';
   if(b.sendEmail===true){try{await sendConubiaMail(env,to,'Conubia — votre accès '+(b.role==='dj'?'DJ':'coorganisateur'),'Vous êtes invité à rejoindre l’espace de '+access.event.names+'.\n\n'+link+'\n\nCréez ou connectez votre compte avec cette adresse et confirmez votre e-mail. Ce lien privé est valable 7 jours.');delivery='accepted-by-provider'}catch{return json({created:true,link,accountId,delivery:'failed',error:'L’accès est préparé, mais le prestataire n’a pas confirmé le message.'},502)}}
   return json({created:true,link,accountId,delivery},201);
  }
 }
 if(match[2]==='playlist'||match[2]==='playlist-check'){
  if(!['owner','coorganizer','dj'].includes(access.role))return json({error:'Accès playlist refusé.'},403);
  const key=base(id)+'playlist.json',row=await read(bucket,key);
  const previous=preparePlaylist(row?.data.songs||[]);
  if(match[2]==='playlist-check'){
   if(request.method!=='POST')return json({error:'Méthode refusée.'},405);
   const input=await body(request),song=previous.find(s=>s.id===String(input.songId));if(!song)return json({error:'Morceau introuvable.'},404);
   return json({results:checkSongAnswer(song,{title:input.title,artist:input.artist,year:input.year}),ready:readyForGame(song),previewOnly:true});
  }
  if(request.method==='GET')return json({songs:previous,playlistURL:row?.data.playlistURL||'',pendingReview:previous.filter(s=>!readyForGame(s)).length,version:row?.object.etag||null,canEdit:access.role!=='dj'});
  if(request.method==='PUT'){
   if(access.role==='dj')return json({error:'Les mariés gardent la gestion des titres et réponses.'},403);
   const b=await body(request);if(!Array.isArray(b.songs)||b.songs.length>300)return json({error:'Liste limitée à 300 titres.'},400);
   const oldSongs=new Map(previous.map(s=>[String(s.id),s]));
   const songs=b.songs.map((s:any,i:number)=>prepareSong(s,i,oldSongs.get(String(s.id||'legacy-'+(i+1)))));
   if(new Set(songs.map((s:any)=>s.id)).size!==songs.length)return json({error:'Deux morceaux utilisent le même identifiant. Rechargez la sélection.'},400);
   if(songs.some((s:any)=>!s.title))return json({error:'Chaque titre doit être nommé.'},400);
   if(songs.some((s:any)=>s.years.some((year:string)=>!/^\d{4}$/.test(year))))return json({error:'Chaque année doit contenir quatre chiffres, par exemple 1983.'},400);
   let playlistURL;try{playlistURL=spotifyPlaylistURL(b.playlistURL===undefined?row?.data.playlistURL:b.playlistURL)}catch(error){return json({error:(error as Error).message},400)}
   const saved=await bucket.put(key,JSON.stringify({songs,playlistURL,updatedAt:Date.now()}),{onlyIf:b.version?{etagMatches:b.version}:{etagDoesNotMatch:'*'}});if(!saved)return json({error:'La playlist a changé ailleurs. Rechargez-la avant de sauvegarder.'},409);return json({saved:true,songs,playlistURL,pendingReview:songs.filter((s:any)=>!readyForGame(s)).length,version:saved.etag});
  }
 }
 return json({error:'Action non disponible.'},405);
 }catch{return json({error:'Impossible de traiter cette demande. Vérifiez les champs ou réessayez.'},400)}
}
