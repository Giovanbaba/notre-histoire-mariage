import { legalCommerceReady, LEGAL_VERSION } from './conubia-legal';
import catalogue from '../public/conubia/offres.json';
const plans = catalogue.plans;
const product = catalogue.version;
const basePrice = plans[0].amount;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
async function readObject(bucket: any, key: string) {
  const object = await bucket.get(key);
  return object ? await object.json() : null;
}
async function stripeRequest(env: any, path: string, method = 'GET', body?: URLSearchParams, idempotency?: string) {
  const response = await fetch('https://api.stripe.com/v1' + path, { method, headers: { Authorization: 'Bearer ' + env.CONUBIA_STRIPE_SECRET, ...(body ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}), ...(idempotency ? { 'Idempotency-Key': idempotency } : {}) }, body });
  const result: any = await response.json();
  if (!response.ok) throw Error('Le service de paiement est momentanément indisponible.');
  return result;
}
export function commerceReady(env: any) {
  return legalCommerceReady(env) && env.CONUBIA_PRODUCT_READY === 'true' && env.CONUBIA_SALES_ENABLED === 'true' && Boolean(env.CONUBIA_STRIPE_SECRET && env.CONUBIA_STRIPE_WEBHOOK_SECRET && env.CONUBIA_TERMS_URL);
}
export async function activateOrder(session: any, env: any) {
  const accountId = session.client_reference_id;
  const plan = plans.find(plan=>plan.id===session.metadata?.planId);
  if (!plan || !/^[a-f0-9]{64}$/.test(accountId || '') || session.payment_status !== 'paid' || session.currency !== 'eur' || session.amount_total !== plan.amount || session.metadata?.product !== product) return false;
  const bucket = env.WEDDING_BUCKET;
  const order = await readObject(bucket, 'conubia-accounts/checkout/' + accountId + '.json');
  if (!order || !/^[a-f0-9]{64}$/.test(order.publicationId || '') || order.sessionId !== session.id || order.planId !== plan.id) return false;
  const entitlementKey = 'conubia-accounts/entitlements/' + accountId + '.json';
  const entitlement = await readObject(bucket, entitlementKey);
  const paidAt = entitlement?.paidAt || Date.now();
  const expiresAt = entitlement?.expiresAt || paidAt + 365 * 86400000;
  const publicationId = entitlement?.publicationId || order.publicationId;
  const pendingLegal = await readObject(bucket, 'conubia-accounts/pending-publication/' + accountId + '.json');
  if(pendingLegal?.legal?.version!==LEGAL_VERSION||!pendingLegal?.legal?.termsAcceptedAt||pendingLegal?.legal?.serviceStart!=='after-withdrawal-window'||session.metadata?.legalVersion!==LEGAL_VERSION)return false;
  const serviceStartsAt = paidAt + 14 * 86400000;
  await bucket.put(entitlementKey, JSON.stringify({ sessionId: session.id, publicationId, expiresAt, paidAt, planId: plan.id, amount: plan.amount, serviceStartsAt, legalVersion: pendingLegal?.legal?.version || null, capacity: { photos: plan.photos, videoBytes: plan.videoGB * 1000000000, audioBytes: plan.audioGB * 1000000000 } }));
  // The pending snapshot was captured before Checkout. Webhook retries reproduce the same publication.
  const pending = await readObject(bucket, 'conubia-accounts/pending-publication/' + accountId + '.json');
  const existing = await readObject(bucket, 'conubia-accounts/published/' + publicationId + '.json');
  if (pending && !existing) await bucket.put('conubia-accounts/published/' + publicationId + '.json', JSON.stringify({ html: pending.html, expiresAt, startsAt:serviceStartsAt }));
  return true;
}
export async function handleCommerce(request: Request, env: any, url: URL, account: any) {
  const bucket = env.WEDDING_BUCKET;
  const entitlement = await readObject(bucket, 'conubia-accounts/entitlements/' + account.accountId + '.json');
  const publicationUrl = entitlement ? url.origin + '/api/conubia/published/' + entitlement.publicationId : null;
  if (request.method === 'GET') return json({ ready: commerceReady(env), amount: basePrice, currency: 'eur', plans, productVersion: product, paid: Boolean(entitlement && entitlement.expiresAt > Date.now()), expiresAt: entitlement?.expiresAt, serviceStartsAt: entitlement?.serviceStartsAt, legalVersion:LEGAL_VERSION, publicationUrl });
  if (request.method === 'POST' && url.pathname.endsWith('/confirm')) {
    if (!env.CONUBIA_STRIPE_SECRET) return json({ error: 'Paiement non configuré.' }, 503);
    const order = await readObject(bucket, 'conubia-accounts/checkout/' + account.accountId + '.json');
    if (!order) return json({ error: 'Aucun paiement en cours.' }, 404);
    const session = await stripeRequest(env, '/checkout/sessions/' + encodeURIComponent(order.sessionId));
    return json({ paid: await activateOrder(session, env) });
  }
  if (!commerceReady(env)) return json({ error: 'Les ventes ne sont pas encore ouvertes. Votre démonstration reste disponible.' }, 503);
  if (request.method === 'POST') {
    let input: any;
    try { input = await request.json(); } catch { return json({ error: 'Choisissez un format valide.' }, 400); }
    if(input?.termsAccepted!==true||input?.legalVersion!==LEGAL_VERSION)return json({error:'Consultez et acceptez la version en vigueur des conditions de vente.'},400);
    // Early-service consent must remain separate from CGV acceptance.
    if(input?.serviceStart!=='after-withdrawal-window')return json({error:'Le démarrage anticipé nécessite encore la confirmation contractuelle sur support durable. Il n’est pas ouvert.'},400);
    const plan = plans.find(plan=>plan.id===input?.planId);
    if (!plan) return json({ error: 'Format inconnu.' }, 400);
    if (entitlement && entitlement.expiresAt > Date.now()) return json({ error: 'Votre site est déjà activé.' }, 409);
    const pointer = await readObject(bucket, 'conubia-accounts/preview-links/' + account.accountId + '.json');
    const snapshot = pointer ? await readObject(bucket, 'conubia-accounts/previews/' + pointer.id + '.json') : null;
    if (!snapshot) return json({ error: 'Créez et vérifiez une démonstration avant le paiement.' }, 400);
    const previous = await readObject(bucket, 'conubia-accounts/checkout/' + account.accountId + '.json');
    if (previous) {
      const existing = await stripeRequest(env, '/checkout/sessions/' + encodeURIComponent(previous.sessionId));
      if (existing.status === 'open' && existing.url) {
        if (previous.planId !== plan.id) return json({ error: 'Un paiement pour un autre format est déjà ouvert. Terminez-le ou attendez son expiration avant de changer de format.' }, 409);
        return json({ url: existing.url });
      }
      if (await activateOrder(existing, env)) return json({ error: 'Votre paiement est déjà confirmé. Actualisez le statut.' }, 409);
    }
    await bucket.put('conubia-accounts/pending-publication/' + account.accountId + '.json', JSON.stringify({ html: snapshot.html, legal: {version:LEGAL_VERSION,termsAcceptedAt:new Date().toISOString(),serviceStart:input.serviceStart} }));
    const params = new URLSearchParams({ mode: 'payment', client_reference_id: account.accountId, customer_email: account.email, 'metadata[product]': product, 'metadata[planId]': plan.id, 'metadata[legalVersion]': LEGAL_VERSION, 'line_items[0][price_data][currency]': 'eur', 'line_items[0][price_data][unit_amount]': String(plan.amount), 'line_items[0][price_data][product_data][name]': 'Conubia '+plan.name+' — mariage complet, format '+plan.format, 'line_items[0][quantity]': '1', 'consent_collection[terms_of_service]': 'required', success_url: url.origin + '/conubia/?payment=success#studio', cancel_url: url.origin + '/conubia/?payment=cancel#studio' });
    const checkout = await stripeRequest(env, '/checkout/sessions', 'POST', params, 'conubia-' + account.accountId + '-' + product + '-' + plan.id + '-' + (previous?.sessionId || 'first'));
    await bucket.put('conubia-accounts/checkout/' + account.accountId + '.json', JSON.stringify({ sessionId: checkout.id, planId: plan.id, publicationId: Array.from(crypto.getRandomValues(new Uint8Array(32)), byte=>byte.toString(16).padStart(2,'0')).join('') }));
    return json({ url: checkout.url });
  }
  return json({ error: 'Méthode refusée.' }, 405);
}
export async function handleStripeWebhook(request: Request, env: any) {
  if (request.method !== 'POST' || !env.CONUBIA_STRIPE_WEBHOOK_SECRET) return json({ error: 'Indisponible' }, 503);
  const body = await request.text();
  if (body.length > 1000000) return json({ error: 'Trop volumineux' }, 413);
  const signature = request.headers.get('stripe-signature') || '';
  const timestamp = signature.match(/(?:^|,)t=(\d+)/)?.[1];
  const signatures = [...signature.matchAll(/(?:^|,)v1=([a-f0-9]{64})/g)].map(match=>match[1]);
  if (!timestamp || Math.abs(Date.now()/1000 - Number(timestamp)) > 300) return json({ error: 'Signature invalide' }, 400);
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(env.CONUBIA_STRIPE_WEBHOOK_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  let valid = false;
  for (const candidate of signatures) {
    const bytes = Uint8Array.from(candidate.match(/../g)!, pair=>parseInt(pair,16));
    if (await crypto.subtle.verify('HMAC', key, bytes, encoder.encode(timestamp + '.' + body))) valid = true;
  }
  if (!valid) return json({ error: 'Signature invalide' }, 400);
  try {
    const event = JSON.parse(body);
    if (['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(event.type)) await activateOrder(event.data.object, env);
    return json({ received: true });
  } catch { return json({ error: 'Échec du traitement, réessayez.' }, 500); }
}
