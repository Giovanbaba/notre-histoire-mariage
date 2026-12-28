import identity from '../public/conubia/legal/identite.json';
export const LEGAL_VERSION = identity.version;
export function legalIdentityReady(value: any = identity) {
 const s = value.seller;
 return value.status === 'validated' && Boolean(s?.name && s?.legalForm && s?.address && s?.enterpriseNumber && s?.vatStatus && s?.phone && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s?.email || ''));
}
export function legalCommerceReady(env: any) {
 return env.CONUBIA_LEGAL_READY === 'true' && legalIdentityReady() && identity.transactionalEmailReady === true && identity.retentionAutomationReady === true;
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: {'Content-Type':'application/json','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'} });
const kinds = new Set(['access','correction','erasure','objection','report','complaint','withdrawal']);
const enabled = () => legalIdentityReady() && identity.contactEnabled === true;
const clean = (s: unknown, max: number) => typeof s === 'string' ? s.trim().slice(0,max) : '';
export async function handleLegalRequest(request: Request, env: any, url: URL) {
 if (request.method === 'GET' && url.pathname === '/api/conubia/legal/status') return json({version:LEGAL_VERSION,enabled:enabled(),emailReady:identity.transactionalEmailReady===true,contactEmail:legalIdentityReady()?identity.seller.email:null});
 if (url.pathname !== '/api/conubia/legal/requests') return json({error:'Adresse inconnue.'},404);
 if (request.method !== 'POST') return json({error:'Méthode refusée.'},405);
 if (request.headers.get('origin') !== url.origin) return json({error:'Origine refusée.'},403);
 if (!enabled()) return json({error:'Le formulaire est en préparation. Aucun envoi n’a été enregistré. Consultez les coordonnées publiées aux mentions légales ou contactez les organisateurs pour les données de leur mariage.'},503);
 if (!request.headers.get('content-type')?.includes('application/json')) return json({error:'Format de demande invalide.'},415);
 if (Number(request.headers.get('content-length'))>8192) return json({error:'Demande trop volumineuse.'},413);
 try {
  const raw=await request.text(); if(new TextEncoder().encode(raw).length>8192)return json({error:'Demande trop volumineuse.'},413);
  const b=JSON.parse(raw),kind=clean(b.kind,30),email=clean(b.email,254),name=clean(b.name,120),reference=clean(b.reference,180),message=clean(b.message,3000);
  if(!kinds.has(kind)||!email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!message||b.version!==LEGAL_VERSION||kind==='withdrawal'&&!name)return json({error:'Vérifiez votre e-mail, la demande et, pour une rétractation, votre nom. La référence du contrat peut être recherchée à partir des informations fournies.'},400);
  const ip=request.headers.get('cf-connecting-ip')||'unknown';
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip+':'+Math.floor(Date.now()/86400000)))),x=>x.toString(16).padStart(2,'0')).join('');
  const key='conubia-legal/limits/'+hash+'.json',old=await env.WEDDING_BUCKET.get(key),limit=old?await old.json():{count:0};
  if(limit.count>=8)return json({error:'Trop de demandes depuis cette connexion aujourd’hui. Vous pouvez aussi utiliser les coordonnées de l’exploitant.'},429);
  const createdAt=new Date().toISOString(),id=crypto.randomUUID();
  const record={id,kind,email,name,reference,message,createdAt,version:LEGAL_VERSION,status:'received',delivery:'download-only'};
  await env.WEDDING_BUCKET.put('conubia-legal/requests/'+id+'.json',JSON.stringify(record));
  await env.WEDDING_BUCKET.put(key,JSON.stringify({count:limit.count+1,expiresAt:Date.now()+172800000}));
  return json({received:true,receipt:record,notice:'Demande reçue et horodatée. Téléchargez votre accusé. Aucun e-mail automatique n’est envoyé par cette version ; le traitement reste manuel.'},201);
 }catch{return json({error:'Demande non enregistrée. Réessayez ou utilisez les coordonnées de l’exploitant.'},400)}
}
export async function listLegalRequests(env:any,account:any,url:URL){
 if(!env.CONUBIA_LEGAL_ADMIN_ACCOUNT_ID||env.CONUBIA_LEGAL_ADMIN_ACCOUNT_ID!==account.accountId)return json({error:'Accès réservé à l’exploitant habilité.'},403);
 const cursor=url.searchParams.get('cursor')||undefined;
 const list=await env.WEDDING_BUCKET.list({prefix:'conubia-legal/requests/',limit:100,cursor});
 const rows=await Promise.all(list.objects.map(async(item:any)=>{const object=await env.WEDDING_BUCKET.get(item.key);return object?await object.json():null}));
 return json({rows:rows.filter(Boolean),cursor:list.truncated?list.cursor:null});
}
