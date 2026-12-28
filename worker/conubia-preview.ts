export async function serveConubiaPreview(request: Request, env: any, url: URL) {
  const match = url.pathname.match(/^\/api\/conubia\/(public|published)\/([a-f0-9]{64})$/);
  if (!match || request.method !== 'GET') return new Response('Introuvable', { status: 404 });
  const object = await env.WEDDING_BUCKET.get('conubia-accounts/' + (match[1] === 'published' ? 'published/' : 'previews/') + match[2] + '.json');
  if (!object) return new Response('Ce lien de démonstration n’est plus disponible.', { status: 404 });
  const snapshot: any = await object.json();
  if (match[1] === 'published' && (!Number.isFinite(snapshot.startsAt) || snapshot.startsAt > Date.now())) return new Response('Le service payant ne commence pas avant la date convenue. La démonstration de préparation reste distincte.', {status:425,headers:{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'}});
  if (match[1] === 'published' && snapshot.expiresAt <= Date.now()) return new Response('La durée de publication est terminée.', {status:410});
  return new Response(snapshot.html, { headers: {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'X-Robots-Tag': 'noindex, nofollow',
    'Content-Security-Policy': "sandbox; default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; form-action 'none'; base-uri 'none'; frame-ancestors 'none'",
  }});
}
