import {accountSession,rateLimit} from './conubia-session';
import {spaceAccess} from './conubia-spaces';
import {preparePlaylist} from '../shared/conubia-answers';
const json=(body:any,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
export async function handleGame(request:Request,env:any,url:URL){
 if(request.method!=='GET'&&request.headers.get('origin')!==url.origin)return json({error:'Origine refusée.'},403);
 const match=url.pathname.match(/^\/api\/conubia\/games\/([a-f0-9-]{36})(?:\/(setup|join|next|pause|resume|finish|answer))?$/);if(!match)return json({error:'Adresse inconnue.'},404);
 const session=await accountSession(request,env);if(!session)return json({error:'Connectez-vous avec une adresse e-mail confirmée pour rejoindre le jeu.',verificationRequired:true},401);
 const eventId=match[1],bucket=env.WEDDING_BUCKET,access=await spaceAccess(request,env,eventId);let role=access?.role;
 if(!role){const pointer=await bucket.get('conubia-accounts/guest-invitations/'+session.accountId+'/'+eventId+'.json');if(pointer){const value=await pointer.json(),record=await bucket.get('conubia-rsvp-v1/'+eventId+'/households/'+value.householdId+'.json');if(record){const house=await record.json();if(house.email===session.email&&house.status!=='revoked')role='guest'}}}
 if(!role)return json({error:'Ce mariage n’est pas accessible à votre compte.'},403);
 if(!env.CONUBIA_GAME)return json({error:'Le jeu partagé est en préparation. Aucun score n’est annoncé comme enregistré.'},503);
 try{
  const action=match[2]||'state';if(action==='state'?request.method!=='GET':request.method!=='POST')return json({error:'Méthode refusée.'},405);
  let data:any={participantId:url.searchParams.get('participant')||''};
  if(action!=='state'){const text=await request.text();if(text.length>20000)return json({error:'Demande trop volumineuse.'},413);data=JSON.parse(text)}
  if(action==='join'&&!await rateLimit(env,'game-join',session.accountId+':'+eventId,30,3600000))return json({error:'Trop de tentatives. Demandez de l’aide au DJ.'},429);
  if(action==='setup'){
   if(!['owner','coorganizer'].includes(role))return json({error:'Les mariés choisissent le mode de jeu.'},403);
   const object=await bucket.get('conubia-rsvp-v1/'+eventId+'/playlist.json'),playlist=object?await object.json():null;
   const songs=preparePlaylist(playlist?.songs||[]),selected=Array.isArray(data.songIds)?data.songIds.map(String):[];
   if(new Set(selected).size!==selected.length||selected.some((id:string)=>!songs.some(s=>s.id===id)))return json({error:'Sélection de morceaux invalide.'},400);
   data={mode:data.mode,tables:data.tables,songs:selected.map((id:string)=>songs.find(s=>s.id===id))};
  }
  // The caller cannot supply a role, account, clock, correct answer or score to the room.
  const room=env.CONUBIA_GAME.getByName('conubia-v1:'+eventId),response=await room.fetch(new Request('https://conubia-game.internal/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({actor:{accountId:session.accountId,role},action,data})}));
  const result=await response.json();
  if(response.ok&&result.configurable&&['owner','coorganizer'].includes(role)){const o=await bucket.get('conubia-rsvp-v1/'+eventId+'/playlist.json'),playlist=o?await o.json():null;result.availableSongs=preparePlaylist(playlist?.songs||[]);result.playlistURL=playlist?.playlistURL||''}
  return json(result,response.status);
 }catch{return json({error:'Impossible de joindre le jeu. Votre réponse n’est pas annoncée comme sauvegardée.'},503)}
}
