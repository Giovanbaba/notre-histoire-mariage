export async function serveConubiaPreview(request: Request, env: any, url: URL) {
  const match = url.pathname.match(/^\/api\/conubia\/public\/([a-f0-9]{64})$/);
  if (!match || request.method !== 'GET') return new Response('Introuvable', { status: 404 });
  const object = await env.WEDDING_BUCKET.get('conubia-accounts/previews/' + match[1] + '.json');
  if (!object) return new Response('Ce lien de démonstration n’est plus disponible.', { status: 404 });
  const snapshot: any = await object.json();
  return new Response(snapshot.html, { headers: {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'X-Robots-Tag': 'noindex, nofollow',
    'Content-Security-Policy': "sandbox; default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; form-action 'none'; base-uri 'none'; frame-ancestors 'none'",
  }});
}
