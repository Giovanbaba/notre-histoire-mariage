'use strict';
(()=>{
 const form=document.getElementById('legalRequest');if(!form)return;
 const $=id=>document.getElementById(id);let policyVersion,ready=false,reviewed,receiptURL;
 const messages={access:'Je souhaite obtenir une copie des données personnelles me concernant.',correction:'Je souhaite faire rectifier les données suivantes :',erasure:'Je souhaite faire effacer les données suivantes ou retirer le consentement indiqué :',objection:'Je souhaite exercer mon droit d’opposition ou de limitation pour le traitement suivant :',report:'Je souhaite signaler le contenu suivant et voici les raisons de mon signalement :',complaint:'Je souhaite déposer la réclamation suivante :',withdrawal:'Je vous notifie ma décision de me rétracter de ma commande Conubia. Si sa référence n’est pas renseignée, merci de la retrouver avec mes coordonnées.'};
 $('requestMessage').value=messages[form.dataset.kind]||'';
 $('requestKind').addEventListener('change',()=>{$('requestMessage').value=messages[$('requestKind').value];$('confirmRequest').textContent=$('requestKind').value==='withdrawal'?'Confirmer la rétractation':'Confirmer l’envoi de ma demande';invalidate()});
 function invalidate(){reviewed=undefined;$('confirmRequest').hidden=true;$('requestReview').hidden=true}
 form.addEventListener('input',invalidate);
 fetch('/api/conubia/legal/status',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{ready=data.enabled===true;policyVersion=data.version;$('prepareRequest').disabled=!ready;$('requestStatus').textContent=ready?'Vous pourrez vérifier la demande avant de confirmer son envoi.':'Formulaire en préparation : aucun envoi n’est ouvert. Les ventes sont fermées. Consultez les mentions légales ; pour les données d’un mariage, contactez ses organisateurs.'}).catch(()=>{$('requestStatus').textContent='Disponibilité du formulaire non vérifiée. Aucun envoi n’est effectué. Consultez les coordonnées des mentions légales.'});
 form.addEventListener('submit',ev=>{ev.preventDefault();if(!ready||!form.reportValidity())return;
  const kind=$('requestKind').value,name=$('requestName').value.trim(),reference=$('requestReference').value.trim();
  if(kind==='withdrawal'&&!name){$('requestStatus').textContent='Pour une rétractation, indiquez votre nom. La référence peut être ajoutée si vous la connaissez.';return}
  reviewed={kind,name,email:$('requestEmail').value.trim(),reference,message:$('requestMessage').value.trim(),version:policyVersion};
  $('requestReview').textContent='Vérifiez avant envoi :\nNom : '+name+'\nE-mail : '+reviewed.email+'\nRéférence : '+reference+'\n\n'+reviewed.message;
  $('requestReview').hidden=false;$('confirmRequest').hidden=false;$('requestStatus').textContent='La demande n’est pas encore envoyée.';
 });
 $('confirmRequest').addEventListener('click',async()=>{if(!reviewed||!ready)return;const button=$('confirmRequest');button.disabled=true;
  try{const response=await fetch('/api/conubia/legal/requests',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(reviewed)});const result=await response.json();if(!response.ok)throw Error(result.error||'Demande non enregistrée.');
   const r=result.receipt,text='CONUBIA — ACCUSÉ DE RÉCEPTION\nRéférence : '+r.id+'\nReçu le : '+r.createdAt+'\nType : '+r.kind+'\nNom : '+r.name+'\nE-mail : '+r.email+'\nContrat / événement : '+r.reference+'\nVersion de l’information : '+r.version+'\n\n'+r.message+'\n\nDemande reçue, traitement manuel. Cet accusé ne constitue pas une décision sur son fond. Aucun e-mail automatique n’a été envoyé.';
   if(receiptURL)URL.revokeObjectURL(receiptURL);receiptURL=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));
   const link=$('receiptDownload');link.href=receiptURL;link.download='Conubia-accuse-'+r.id+'.txt';link.hidden=false;link.textContent='Télécharger mon accusé de réception';
   $('requestStatus').textContent=result.notice+'\nRéférence : '+r.id+' — '+r.createdAt;reviewed=undefined;button.hidden=true;
  }catch(error){$('requestStatus').textContent=error.message}finally{button.disabled=false}
 });
 window.addEventListener('beforeunload',()=>{if(receiptURL)URL.revokeObjectURL(receiptURL)});
})();
