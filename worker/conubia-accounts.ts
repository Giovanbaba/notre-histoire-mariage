import { LEGAL_VERSION, listLegalRequests } from './conubia-legal';
import { handleCommerce } from './conubia-commerce';
import { accountSession,consumeAction,digest,issueSession,passwordHash,randomKey,rateLimit } from './conubia-session';
import {mailReady,sendAccountAction} from './conubia-mail';
import {finishGoogle,googleReady,startGoogle} from './conubia-google';
function reply(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers } });
}
async function readBody(request: Request, limit = 12000000) {
  if (Number(request.headers.get('content-length')) > limit) throw Error('size');
  const text = await request.text();
  if (text.length > limit) throw Error('size');
  return JSON.parse(text);
}
export async function handleAccounts(request: Request, env: any, url: URL) {
  const bucket = env.WEDDING_BUCKET;
  if (request.method !== 'GET' && request.headers.get('origin') !== url.origin) return reply({ error: 'Origine refusée' }, 403);
  try {
    const path = url.pathname.replace('/api/conubia/account', '');
    if(path==='/options'&&request.method==='GET')return reply({emailReady:mailReady(env),googleReady:googleReady(env),legalVersion:LEGAL_VERSION});
    if(path==='/google/callback'&&request.method==='GET')return await finishGoogle(request,env,url);
    if(path==='/google/start'&&request.method==='POST')return await startGoogle(request,env,url,await readBody(request,2000));
    const auth=await accountSession(request,env,false),session=auth,active=!!auth;
    const sessionToken=request.headers.get('cookie')?.match(/(?:^|; )conubia_session=([a-f0-9]{64})/)?.[1];
    if (path === '/logout' && request.method === 'POST') {
      if (sessionToken) await bucket.delete('conubia-accounts/sessions/' + await digest(sessionToken));
      return reply({ ok: true }, 200, { 'Set-Cookie': 'conubia_session=; Path=/api/conubia/; HttpOnly; Secure; SameSite=Strict; Max-Age=0' });
    }
    if(path==='/verify'&&request.method==='POST'){
      const body=await readBody(request,2000);
      if(!await rateLimit(env,'verify',request.headers.get('cf-connecting-ip')||'local',12))return reply({error:'Réessayez dans une minute.'},429);
      const action=await consumeAction(env,'verify',body.token);if(!action)return reply({error:'Lien invalide, expiré ou déjà utilisé. Demandez un nouveau message.'},400);
      const key='conubia-accounts/users/'+action.accountId,object=await bucket.get(key);if(!object)return reply({error:'Compte introuvable.'},400);
      const account=await object.json();if(account.email!==action.email)return reply({error:'Lien invalide.'},400);
      const saved=await bucket.put(key,JSON.stringify({...account,emailVerifiedAt:account.emailVerifiedAt||Date.now()}),{onlyIf:{etagMatches:object.etag}});
      if(!saved)return reply({error:'Le compte vient de changer. Demandez un nouveau message.'},409);
      return reply({verified:true,email:account.email});
    }
    if(path==='/forgot'&&request.method==='POST'){
      const body=await readBody(request,2000),email=String(body.email||'').trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return reply({error:'Adresse e-mail invalide.'},400);
      if(!mailReady(env))return reply({error:'Le service e-mail est en préparation. Aucun message n’a été envoyé.'},503);
      if(!await rateLimit(env,'forgot-ip',request.headers.get('cf-connecting-ip')||'local',5,3600000)||!await rateLimit(env,'forgot-address',email,3,3600000))return reply({error:'Réessayez plus tard.'},429);
      const id=await digest(email),object=await bucket.get('conubia-accounts/users/'+id);
      if(object)await sendAccountAction(env,url.origin,id,email,'reset');
      return reply({accepted:true,message:'Si un compte correspond à cette adresse, un message de récupération a été demandé.'});
    }
    if(path==='/reset'&&request.method==='POST'){
      const body=await readBody(request,2500),password=String(body.password||'');if(password.length<12||password.length>200)return reply({error:'Mot de passe de 12 caractères minimum requis.'},400);
      if(!await rateLimit(env,'reset',request.headers.get('cf-connecting-ip')||'local',10))return reply({error:'Réessayez dans une minute.'},429);
      const action=await consumeAction(env,'reset',body.token);if(!action)return reply({error:'Lien invalide, expiré ou déjà utilisé.'},400);
      const key='conubia-accounts/users/'+action.accountId,object=await bucket.get(key);if(!object)return reply({error:'Compte introuvable.'},400);
      const account=await object.json();if(account.email!==action.email)return reply({error:'Lien invalide.'},400);
      const recoveryCode=randomKey(),salt=randomKey();
      const changed={...account,salt,hash:await passwordHash(password,salt),recoveryHash:await digest(recoveryCode),changedAt:Date.now(),sessionVersion:(account.sessionVersion||0)+1,emailVerifiedAt:account.emailVerifiedAt||Date.now()};
      const saved=await bucket.put(key,JSON.stringify(changed),{onlyIf:{etagMatches:object.etag}});if(!saved)return reply({error:'Le compte a changé ; demandez un nouveau lien.'},409);
      return reply({ok:true,email:account.email,emailVerified:true,recoveryCode},200,{'Set-Cookie':await issueSession(env,action.accountId,account.email)});
    }
    if (['/register', '/login', '/recover'].includes(path) && request.method === 'POST') {
      const body = await readBody(request, 3000);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12 || password.length > 200) return reply({ error: 'Adresse e-mail et mot de passe de 12 caractères minimum requis.' }, 400);
      if(!await rateLimit(env,'credentials',request.headers.get('cf-connecting-ip')||'local'))return reply({error:'Trop de tentatives. Réessayez dans une minute.'},429);
      const accountId = await digest(email);
      const accountKey = 'conubia-accounts/users/' + accountId;
      const old = await bucket.get(accountKey);
      let account: any = old ? await old.json() : null;
      let recoveryCode: string | undefined;
      if (path === '/register') {
        if(body.termsAccepted!==true||body.legalVersion!==LEGAL_VERSION)return reply({error:'Acceptez les conditions d’utilisation en vigueur après les avoir consultées.'},400);
        if(!mailReady(env))return reply({error:'La confirmation d’adresse e-mail est en préparation. Aucun compte n’a été créé ; conservez votre brouillon local.'},503);
        if (account) return reply({ error: 'Création impossible. Essayez la connexion ou la récupération.' }, 409);
        recoveryCode = randomKey();
        const salt = randomKey();
        account = { email, legal: {termsVersion:LEGAL_VERSION,termsAcceptedAt:new Date().toISOString(),privacyNoticeVersion:LEGAL_VERSION}, salt, hash: await passwordHash(password, salt), recoveryHash: await digest(recoveryCode), createdAt: Date.now() };
        const created = await bucket.put(accountKey, JSON.stringify(account), { onlyIf: { etagDoesNotMatch: '*' } });
        if (!created) return reply({ error: 'Ce compte existe déjà.' }, 409);
        try{await sendAccountAction(env,url.origin,accountId,email,'verify')}catch{return reply({verificationRequired:true,error:'Compte en attente : l’envoi n’a pas abouti. Connectez-vous pour demander un nouveau message.'},502,{'Set-Cookie':await issueSession(env,accountId,email)})}
      } else if (path === '/recover') {
        if (!account || await digest(String(body.recoveryCode || '')) !== account.recoveryHash) return reply({ error: 'Récupération refusée. Vérifiez votre adresse et votre code.' }, 401);
        recoveryCode = randomKey();
        account.salt = randomKey();
        account.hash = await passwordHash(password, account.salt);
        account.recoveryHash = await digest(recoveryCode);
        account.changedAt = Date.now();
        account.sessionVersion=(account.sessionVersion||0)+1;
        await bucket.put(accountKey, JSON.stringify(account));
      } else if (!account?.hash || !account.salt || await passwordHash(password, account.salt) !== account.hash) return reply({ error: 'Identifiants incorrects.' }, 401);
      return reply({ok:true,email,recoveryCode,emailVerified:!!account.emailVerifiedAt,verificationRequired:!account.emailVerifiedAt},path==='/register'?202:200,{'Set-Cookie':await issueSession(env,accountId,email)});
    }
    if (!active) return reply({ error: 'Connectez-vous pour accéder à votre projet.' }, 401);
    const account=auth.account;
    if(path===''&&request.method==='GET')return reply({email:session.email,emailVerified:!!account.emailVerifiedAt,googleLinked:!!account.googleSubject});
    if(path==='/verification/resend'&&request.method==='POST'){
      if(account.emailVerifiedAt)return reply({verified:true});
      if(!mailReady(env))return reply({error:'Le service e-mail est en préparation. Aucun message n’a été envoyé.'},503);
      if(!await rateLimit(env,'resend',session.accountId,3,3600000))return reply({error:'Attendez avant de redemander un message.'},429);
      await sendAccountAction(env,url.origin,session.accountId,account.email,'verify');return reply({accepted:true,message:'Un nouveau message de confirmation a été demandé.'});
    }
    if(!account.emailVerifiedAt)return reply({error:'Confirmez votre adresse e-mail avant d’accéder à votre espace.',verificationRequired:true},403);
    if(path==='/sessions/revoke'&&request.method==='POST'){
      await bucket.put('conubia-accounts/users/'+session.accountId,JSON.stringify({...account,sessionVersion:(account.sessionVersion||0)+1,changedAt:Date.now()}));
      return reply({ok:true},200,{'Set-Cookie':'conubia_session=; Path=/api/conubia/; HttpOnly; Secure; SameSite=Strict; Max-Age=0'});
    }
    if(path==='/legal-requests'&&request.method==='GET')return await listLegalRequests(env,session,url);
    if (path === '/checkout' || path === '/checkout/confirm') return await handleCommerce(request, env, url, session);
    if (path === '/preview') {
      const pointerKey = 'conubia-accounts/preview-links/' + session.accountId + '.json';
      const pointerObject = await bucket.get(pointerKey);
      const pointer: any = pointerObject ? await pointerObject.json() : null;
      if (request.method === 'GET') return reply({ url: pointer ? url.origin + '/api/conubia/public/' + pointer.id : null });
      if (request.method === 'POST') {
        const body = await readBody(request);
        if (typeof body.html !== 'string' || body.html.length > 11000000 || !body.html.startsWith('<!doctype html>')) return reply({ error: 'Aperçu invalide ou trop volumineux.' }, 400);
        const id = pointer?.id || randomKey();
        await bucket.put('conubia-accounts/previews/' + id + '.json', JSON.stringify({ html: body.html, updatedAt: Date.now() }));
        await bucket.put(pointerKey, JSON.stringify({ id }));
        return reply({ url: url.origin + '/api/conubia/public/' + id });
      }
      if (request.method === 'DELETE') {
        if (pointer) await bucket.delete('conubia-accounts/previews/' + pointer.id + '.json');
        await bucket.delete(pointerKey);
        return reply({ ok: true });
      }
    }
    if (path === '/project') {
      const key = 'conubia-accounts/projects/' + session.accountId + '.json';
      if (request.method === 'GET') {
        const object = await bucket.get(key);
        return object ? reply({ project: await object.json(), version: object.etag }) : reply({ project: null, version: null });
      }
      if (request.method === 'PUT') {
        const body = await readBody(request);
        if (body.project?.format !== 'conubia-studio-v2' || !Array.isArray(body.project?.state?.blocks)) return reply({ error: 'Projet invalide.' }, 400);
        const saved = await bucket.put(key, JSON.stringify(body.project), { onlyIf: body.version ? { etagMatches: body.version } : { etagDoesNotMatch: '*' } });
        if (!saved) return reply({ error: 'Le projet a changé sur un autre appareil. Rechargez sa version en ligne avant de sauvegarder.' }, 409);
        return reply({ ok: true, version: saved.etag });
      }
    }
    return reply({ error: 'Action inconnue.' }, 404);
  } catch { return reply({ error: 'Demande impossible. Vérifiez les champs ou la taille du projet.' }, 400); }
}
