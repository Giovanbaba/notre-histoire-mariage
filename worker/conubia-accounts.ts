import { LEGAL_VERSION, listLegalRequests } from './conubia-legal';
import { handleCommerce } from './conubia-commerce';
const encoder = new TextEncoder();
const randomKey = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('');
async function digest(value: string) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value))), byte => byte.toString(16).padStart(2, '0')).join('');
}
async function passwordHash(password: string, salt: string) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: encoder.encode(salt), iterations: 100000, hash: 'SHA-256' }, key, 256);
  return Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, '0')).join('');
}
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
    const sessionToken = request.headers.get('cookie')?.match(/(?:^|; )conubia_session=([a-f0-9]{64})/)?.[1];
    const sessionObject = sessionToken ? await bucket.get('conubia-accounts/sessions/' + await digest(sessionToken)) : null;
    const session: any = sessionObject ? await sessionObject.json() : null;
    const active = session && session.expires > Date.now();
    if (path === '/logout' && request.method === 'POST') {
      if (sessionToken) await bucket.delete('conubia-accounts/sessions/' + await digest(sessionToken));
      return reply({ ok: true }, 200, { 'Set-Cookie': 'conubia_session=; Path=/api/conubia/; HttpOnly; Secure; SameSite=Strict; Max-Age=0' });
    }
    if (['/register', '/login', '/recover'].includes(path) && request.method === 'POST') {
      const body = await readBody(request, 3000);
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 12 || password.length > 200) return reply({ error: 'Adresse e-mail et mot de passe de 12 caractères minimum requis.' }, 400);
      const ip = request.headers.get('cf-connecting-ip') || 'local';
      const minute = Math.floor(Date.now() / 60000);
      const limiterKey = 'conubia-accounts/limits/' + await digest(ip + ':' + minute);
      const limiterObject = await bucket.get(limiterKey);
      const limiter: any = limiterObject ? await limiterObject.json() : { attempts: 0 };
      if (limiter.attempts >= 8) return reply({ error: 'Trop de tentatives. Réessayez dans une minute.' }, 429);
      await bucket.put(limiterKey, JSON.stringify({ attempts: limiter.attempts + 1 }), { customMetadata: { expiresAt: String((minute + 2) * 60000) } });
      const accountId = await digest(email);
      const accountKey = 'conubia-accounts/users/' + accountId;
      const old = await bucket.get(accountKey);
      let account: any = old ? await old.json() : null;
      let recoveryCode: string | undefined;
      if (path === '/register') {
        if(body.termsAccepted!==true||body.legalVersion!==LEGAL_VERSION)return reply({error:'Acceptez les conditions d’utilisation en vigueur après les avoir consultées.'},400);
        if (account) return reply({ error: 'Création impossible. Essayez la connexion ou la récupération.' }, 409);
        recoveryCode = randomKey();
        const salt = randomKey();
        account = { email, legal: {termsVersion:LEGAL_VERSION,termsAcceptedAt:new Date().toISOString(),privacyNoticeVersion:LEGAL_VERSION}, salt, hash: await passwordHash(password, salt), recoveryHash: await digest(recoveryCode), createdAt: Date.now() };
        const created = await bucket.put(accountKey, JSON.stringify(account), { onlyIf: { etagDoesNotMatch: '*' } });
        if (!created) return reply({ error: 'Ce compte existe déjà.' }, 409);
      } else if (path === '/recover') {
        if (!account || await digest(String(body.recoveryCode || '')) !== account.recoveryHash) return reply({ error: 'Récupération refusée. Vérifiez votre adresse et votre code.' }, 401);
        recoveryCode = randomKey();
        account.salt = randomKey();
        account.hash = await passwordHash(password, account.salt);
        account.recoveryHash = await digest(recoveryCode);
        account.changedAt = Date.now();
        await bucket.put(accountKey, JSON.stringify(account));
      } else if (!account || await passwordHash(password, account.salt) !== account.hash) return reply({ error: 'Identifiants incorrects.' }, 401);
      const token = randomKey();
      await bucket.put('conubia-accounts/sessions/' + await digest(token), JSON.stringify({ accountId, email, issuedAt: Date.now(), expires: Date.now() + 604800000 }));
      return reply({ ok: true, email, recoveryCode }, 200, { 'Set-Cookie': 'conubia_session=' + token + '; Path=/api/conubia/; HttpOnly; Secure; SameSite=Strict; Max-Age=604800' });
    }
    if (!active) return reply({ error: 'Connectez-vous pour accéder à votre projet.' }, 401);
    const accountObject = await bucket.get('conubia-accounts/users/' + session.accountId);
    const account: any = accountObject ? await accountObject.json() : null;
    if (!account || account.changedAt && session.issuedAt < account.changedAt) return reply({ error: 'Reconnectez-vous.' }, 401);
    if (path === '/legal-requests' && request.method === 'GET') return await listLegalRequests(env,session,url);
    if (path === '' && request.method === 'GET') return reply({ email: session.email });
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
