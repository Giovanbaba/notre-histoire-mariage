import {digest,randomKey} from './conubia-session';
const email=(value:any)=>typeof value==='string'&&/^[^\s@\r\n]+@[^\s@\r\n]+\.[^\s@\r\n]+$/.test(value);
const esc=(x:string)=>x.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
function testRecipients(env:any){return typeof env.CONUBIA_EMAIL_TEST_RECIPIENTS==='string'?env.CONUBIA_EMAIL_TEST_RECIPIENTS.split(',').map((x:string)=>x.trim().toLowerCase()).filter(email):[]}
export function mailReady(env:any){return email(env.CONUBIA_EMAIL_FROM||env.EMAIL_FROM)&&Boolean(typeof env.CONUBIA_EMAIL?.send==='function'||env.CONUBIA_RESEND_API_KEY||env.RESEND_API_KEY)&&(env.CONUBIA_EMAIL_TEST_ONLY!=='true'||testRecipients(env).length>0)}
export async function sendConubiaMail(env:any,to:string,subject:string,text:string,html?:string){if(!mailReady(env)||!email(to)||/[\r\n]/.test(subject)||env.CONUBIA_EMAIL_REPLY_TO&&!email(env.CONUBIA_EMAIL_REPLY_TO))throw Error('Envoi e-mail non configuré.');
 if(env.CONUBIA_EMAIL_TEST_ONLY==='true'&&!testRecipients(env).includes(to.trim().toLowerCase()))throw Error('La recette e-mail est limitée aux destinataires de test autorisés.');
 const from=env.CONUBIA_EMAIL_FROM||env.EMAIL_FROM,replyTo=env.CONUBIA_EMAIL_REPLY_TO;
 if(typeof env.CONUBIA_EMAIL?.send==='function'){const sent=await env.CONUBIA_EMAIL.send({from:{email:from,name:'Conubia'},to,subject,text,html:html||'<div style="font:16px/1.7 system-ui;max-width:620px;margin:auto"><h1>conubia.</h1><p>'+esc(text).replace(/\n/g,'<br>')+'</p></div>',...(replyTo?{replyTo}: {})});if(typeof sent?.messageId!=='string'||!sent.messageId.trim())throw Error('Le prestataire e-mail n’a pas confirmé l’envoi. Réessayez plus tard.');return {provider:'cloudflare',messageId:sent.messageId}}
 const response=await fetch('https://api.resend.com/emails',{method:'POST',signal:AbortSignal.timeout(15000),headers:{Authorization:'Bearer '+(env.CONUBIA_RESEND_API_KEY||env.RESEND_API_KEY),'Content-Type':'application/json'},body:JSON.stringify({from:'Conubia <'+from+'>',to:[to],subject,text,...(html?{html}:{}),...(replyTo?{reply_to:replyTo}:{})})});
 const result:any=await response.json();if(!response.ok||!result.id)throw Error('Le prestataire e-mail n’a pas confirmé l’envoi. Réessayez plus tard.');return {provider:'resend',messageId:result.id};
}
export async function sendAccountAction(env:any,origin:string,accountId:string,to:string,purpose:'verify'|'reset'){
 const token=randomKey(),key='conubia-accounts/actions/'+purpose+'/'+await digest(token),createdAt=Date.now();
 await env.WEDDING_BUCKET.put(key,JSON.stringify({accountId,email:to,createdAt,expiresAt:createdAt+(purpose==='verify'?3600000:1800000)}),{onlyIf:{etagDoesNotMatch:'*'}});
 const url=origin+'/conubia/compte/?action='+purpose+'#token='+token;
 const title=purpose==='verify'?'Conubia — confirmez votre adresse e-mail':'Conubia — choisissez un nouveau mot de passe';
 const text=(purpose==='verify'?'Confirmez votre adresse e-mail pour ouvrir votre espace Conubia.':'Vous avez demandé à modifier votre mot de passe Conubia.')+'\n\n'+url+'\n\nCe lien est personnel et valable '+(purpose==='verify'?'1 heure':'30 minutes')+'. Il n’est utilisé qu’après votre confirmation dans la page. Si vous n’êtes pas à l’origine de cette demande, ignorez ce message. Ne partagez jamais ce lien.';
 try{const sent=await sendConubiaMail(env,to,title,text);return {accepted:true,...sent}}catch(error){const obj=await env.WEDDING_BUCKET.get(key);if(obj){const row=await obj.json();await env.WEDDING_BUCKET.put(key,JSON.stringify({...row,cancelled:true}),{onlyIf:{etagMatches:obj.etag}})}throw error}
}
