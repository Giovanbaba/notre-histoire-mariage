# Conubia — plan de réalisation et recette jusqu’à l’ouverture des ventes

Date de départ : 28 décembre 2026. Référence auditée : 7395fd3c88c5c76d0db5bd4cf0c2def95fa86409.

## Objectif et règle de clôture

Pouvoir vendre une formule réellement utilisable de bout en bout, sans présenter une démonstration comme un service partagé. Toutes les fonctions sont incluses dans S/M/L ; les capacités varient selon le catalogue actuel. Aucun paiement réel ni abonnement supplémentaire n’est autorisé pour les essais.

Chaque point comporte trois contrôles distincts :
- **A — technique** : règles serveur, tests automatisés, données persistées, erreurs et isolation entre mariages.
- **B — parcours** : manipulation dans une interface, compréhension des messages, ordinateur et affichage mobile, clavier et retours d’erreur.
- **C — réel** : second compte/appareil ou navigateur neuf, vrais e-mails pour les destinataires autorisés, récupération après rechargement, fournisseurs externes et conditions de production.

Trois exécutions du même test ne remplacent pas ces trois niveaux. Un point n’est clôturé que si ses résultats et limites sont consignés. Statuts : À FAIRE / EN COURS / VALIDÉ A / VALIDÉ A+B / VALIDÉ A+B+C / BLOQUÉ / NON APPLICABLE MOTIVÉ. Aucune case verte par simple présence de code.

Les destinataires de test identifiés sont les adresses personnelles et Conubia explicitement demandées par le fondateur. Leurs liens privés et les jetons de vérification ne doivent pas apparaître dans ce document public ou dans Git. Les envois manuels Gmail doivent être distingués des messages réellement émis par l’application.

## 0. État de départ et environnement sûr

0.1 Inventorier routes, applications réellement déployées, fonctions du studio, démonstrations et fonctions héritées du mariage Laura/Giovanni.
0.2 Définir la version candidate et enregistrer le commit initial. Préserver les données du mariage existant et utiliser un événement clairement nommé TEST CONUBIA.
0.3 Réconcilier la documentation ancienne Éclat avec Conubia : des documents de préparation ne prouvent pas qu’un composant est déployé. Marquer les anciennes offres comme obsolètes et conserver le catalogue Conubia comme référence commerciale.
0.4 Créer jeux de données fictifs, comptes mariés A et B, invité A, invité B, DJ autorisé et DJ non autorisé.
0.5 Définir nettoyage des essais sans supprimer de vraies réponses ou contributions. Sauvegarder avant migration.
0.6 Vérifier retour arrière de code, compatibilité des données et configuration de préproduction avant les changements d’authentification.

Sortie : liste exacte des services et des blocages ; données d’essai séparées.

## 1. Comptes, confirmation e-mail et récupération

1.1 Créer un compte par e-mail/mot de passe ; accepter les CGU séparément, ne pas inscrire à une publicité.
1.2 Envoyer une confirmation à l’adresse saisie, avec lien unique et limité dans le temps. Ne pas ouvrir les données privées avant vérification.
1.3 Renvoyer une confirmation avec limites anti-abus et un message neutre qui ne révèle pas inutilement l’existence d’un compte.
1.4 Vérifier lien correct, expiré, modifié, consommé une seconde fois, ouvert simultanément et dans un autre navigateur ; aucun secret dans les journaux.
1.5 Se connecter, se déconnecter, expirer une session et révoquer toutes les sessions après récupération ou changement de secret.
1.6 Mot de passe oublié : demande, e-mail, jeton court à usage unique, confirmation, ancien accès invalidé et absence d’énumération.
1.7 Connexion Google via le flux officiel : état, nonce, PKCE, signature et destinataire des jetons vérifiés par une bibliothèque reconnue. Ne jamais accepter un simple e-mail fourni par le navigateur comme preuve.
1.8 Gérer doublons entre Google et mot de passe ; une adresse non vérifiée créée par quelqu’un d’autre ne doit pas conserver un accès lorsqu’un vrai propriétaire arrive.
1.9 Tester toute autre adresse e-mail par le flux mot de passe/confirmation ; ne pas présenter « Google uniquement » comme une inscription universelle.
1.10 Prévoir email invalide, panne de fournisseur, message non reçu, spam, rebond, délai et renvoi ; distinguer accepté par le prestataire et reçu en boîte.
1.11 Contrôler domaine expéditeur, SPF, DKIM, DMARC, adresse de réponse, quotas et coûts. Pas d’activation d’offre payante sans accord.

Sortie : deux comptes de test vérifiés par réception réelle ; preuve des cas négatifs ; récupération et révocation validées. Configuration OAuth/expéditeur requise avant validation C.

## 2. Espaces et rôles

2.1 Compte mariés propriétaire ; invitation d’un coorganisateur ; accès supprimable.
2.2 Espace invité identifié selon le choix du fondateur, avec connexion ou création depuis le lien d’invitation ; conserver le contexte du mariage après confirmation d’e-mail.
2.3 Espace DJ distinct : création/connexion du compte, e-mail vérifié, invitation par les mariés, acceptation et accès au seul mariage attribué.
2.4 Protéger les API autant que l’interface. Aucun rôle propriétaire, DJ ou invité ne doit être auto-attribuable via un champ client.
2.5 Mariage A : aucun accès aux fichiers, réponses, notes santé, commandes et jeux de B. Invité A : aucun accès à la réponse privée d’un autre foyer.
2.6 DJ : playlist/animation autorisées ; aucun accès aux allergies, données de facturation, secrets des mariés ou administration générale.
2.7 Révoquer un accès, une invitation et un QR/lien compromis ; confirmer l’effet après une session déjà ouverte.
2.8 Suppression de compte, transfert de responsabilité éventuel et destinataire de demandes RGPD documentés.

Sortie : matrice des permissions exécutée avec comptes distincts et essais de refus.

## 3. Studio, 10 thèmes et création libre

3.1 Tester chaque thème avec les mêmes contenus longs/courts, images portrait/paysage, noms avec accents et dates différentes.
3.2 Valider les 10 directions visuelles distinctes, polices utilisables/licenciées et absence d’identité graphique uniforme déguisée.
3.3 Mode libre : couleurs, polices, tailles, fonds et mises en page réellement disponibles ; ne pas promettre toutes les fonctions de Canva.
3.4 Ajouter, masquer, réordonner, dupliquer et supprimer des sections ; annuler/rétablir et recharger.
3.5 Sauvegarde locale puis compte ; conflit de versions entre deux appareils, export/import, corruption ou quota navigateur.
3.6 Confirmer le passage aperçu → publication sans remplacer les données d’un autre couple.
3.7 Mobile, tablette et ordinateur ; zoom, clavier, focus, contrastes et lisibilité.
3.8 Liens de programme, lieux, informations pratiques, contact, FAQ, hôtel/transport si activés ; pas de données fictives publiées involontairement.

Sortie : 11 créations de recette, résultats par thème et sauvegardes récupérées.

## 4. Invitations, QR et réponses

4.1 Créer le mariage de test et des invitations nominatives par foyer, associées à des e-mails lorsque nécessaire.
4.2 Générer QR et lien ; vérifier la destination, le contraste, le téléchargement et la stabilité du code après édition du site.
4.3 Envoi depuis l’application, envoi à la boîte personnelle du fondateur et à la boîte Conubia ; enregistrer statut fournisseur, réception et ouverture.
4.4 Tester invité connecté et nouvel invité : inscription, confirmation e-mail, retour à la bonne invitation.
4.5 Réponse présent/absent ; adultes/enfants ; zéro enfant ; famille nombreuse ; champs manquants ; nom long ; accents.
4.6 Besoins alimentaires facultatifs ; accord explicite distinct, représentation d’un mineur, retrait/modification et aucune note médicale dans l’objet d’un e-mail.
4.7 Modifier une réponse depuis un autre navigateur ; refuser les doublons et les modifications par un autre foyer.
4.8 Tableau des mariés : totals exacts, familles sans réponse/absentes, nombre de personnes et non simple nombre de formulaires ; répercussions des modifications.
4.9 Export CSV : accents, séparateurs, cellules interprétables comme formules et périmètre d’accès. Réserver les informations santé aux personnes autorisées.
4.10 Dates limites, rappels consentis/service, renvoi sans création de doublon, révocation, lien expiré et absence d’accès global après transfert d’un lien personnel.

Sortie : invitations reçues, réponses croisées et totaux/export concordants sur un second appareil.

## 5. Photos, vidéos, appareil vintage et défis

5.1 Relier le vrai stockage partagé au bon mariage ; aucun « succès » pour un fichier seulement gardé dans l’onglet.
5.2 Photos JPEG/PNG/WebP et comportement explicite HEIC/iPhone ; rotation, miniature, original et métadonnées de localisation.
5.3 Vidéos MP4/MOV/WebM : compatibilité documentée, taille, durée, reprise après coupure et lecture sur les appareils annoncés.
5.4 Types réels, noms de fichier, contenu actif, fichiers tronqués, taille annoncée trompeuse et sécurité des téléchargements contrôlés.
5.5 Appareil vintage : permission caméra accordée/refusée, capture, confirmation/reprise, compteur de poses, bascule caméra si proposée, arrêt de caméra en quittant l’écran.
5.6 Enregistrer la capture dans le vrai album, recharger et vérifier sur un second compte ; aucune perte après fermeture de page.
5.7 Défis : création par les mariés, publication, attribution, photo liée, points et classement ; pas de score librement envoyé par le client.
5.8 Masquer/retirer, modérer, signaler, restaurer si prévu et exporter ; pas d’accès d’un autre mariage.
5.9 Échec d’envoi, doublon réseau, fermeture, faible réseau, quota pendant deux envois simultanés et nettoyage des réservations échouées.
5.10 Le QR d’une galerie ne doit pas devenir un accès administrateur.

Sortie : captures et vidéos conservées/retrouvées ailleurs, compteurs exacts et refus croisés.

## 6. Livre d’or écrit et audio

6.1 Écrire, envoyer, afficher, modérer et retirer un message ; caractères spéciaux, contenu très long et injection HTML affichés sans exécution.
6.2 Autoriser/refuser le microphone ; enregistrer, arrêter, réécouter, recommencer et envoyer.
6.3 Limiter durée/taille, nettoyer les flux après fermeture, prendre en compte codecs réellement supportés par iPhone/Android.
6.4 Enregistrer à distance, confirmer la réception et retrouver/lire le message dans un autre compte/appareil après rechargement.
6.5 Compter le quota audio distinct ; gérer fin de quota, doublons et fichier invalide.
6.6 Suppression et export d’un message, signalement, visibilité choisie par les mariés et droits des invités.

Sortie : texte et audio réels persistés ; tests automatisés avec fichiers synthétiques distincts d’un test physique de microphone.

## 7. Playlist, Spotify, Hit & Kiss et DJ

7.1 Charger la liste de titres existante fournie dans le projet ; ne pas inventer une autre playlist présentée comme celle du mariage initial.
7.2 Ajouter, retirer, trier et sauvegarder les métadonnées ; aucune génération ni récupération de morceaux protégés pour l’essai.
7.3 Lancement : playlist dédiée par mariage créée et modifiée dans Spotify. Enregistrer son lien dans Conubia et vérifier son accès depuis le compte du DJ. La création automatique par API est reportée et ne bloque plus ce parcours manuel.
7.4 Vérifier concordance des morceaux, versions et ordre avec les réponses du jeu ; le lien seul ne synchronise pas les deux listes. Appliquer le moteur commun, les variantes connues, la tolérance contrôlée et la réinitialisation des règles après changement d’artiste/titre. Voir CONUBIA-HIT-KISS-REPONSES.md.
7.5 Droits et abonnements du service tiers clairement distincts de Conubia ; ne pas contourner les règles de lecture/SDK.
7.6 DJ invité et vérifié : entrer dans son espace depuis un navigateur neuf, voir uniquement les mariages assignés et lancer l’animation.
7.7 Jeu multi-appareils : rejoindre avec prénom/nom, choisir le mode individuel/table, lancer les morceaux et ouvrir des fenêtres simultanées de 180 secondes après leur premier envoi. La pause n’arrête pas les fenêtres ; la fin du jeu attend les délais actifs. Règles détaillées confirmées : CONUBIA-HIT-KISS-PARTIE.md.
7.8 Réponses acceptées et variantes de noms/artistes : casse, accents, espaces, fautes autorisées et aliases définis par les mariés ; pas de correction incontrôlée produisant de faux points.
7.9 Reconnexion pendant une manche, deux DJs, action non autorisée, modification de score et suppression de l’accès.

Sortie : playlist présente chez le fournisseur, DJ autonome et manche complète à plusieurs comptes. Pour le parcours manuel, aucun OAuth Spotify n’est requis ; l’accès réel à la playlist et sa concordance restent à tester.

## 8. Menus, invitations imprimées et gazette

8.1 Modifier textes et images ; formats, thème, typographies, accents et débordements.
8.2 Gazette fournie : pages conservées, zones adaptables, images, mots croisés et export/import ; aucun contenu personnel de la démonstration oublié.
8.3 Impression A4/A5 selon le support annoncé, marges, sauts de page, recto-verso si proposé et PDF lisible.
8.4 Sauvegarder en ligne ou expliquer la sauvegarde locale ; retrouver le document et récupérer après import.
8.5 QR imprimé scannable sur fichier final, pas seulement sur une capture du studio.

Sortie : documents finaux ouverts et contrôlés, impression ou simulation PDF, scans réels à confirmer.

## 9. Capacités, prix et paiement

9.1 Une seule référence S 99 € / M 129 € / L 159 €, mêmes fonctions ; limites photos/vidéos/audio cohérentes entre page, serveur et facture.
9.2 Quotas imposés côté serveur avec réservations/validation atomiques ; compter le fichier seulement après validation et libérer l’espace après suppression effective.
9.3 Alertes 80/95/100 %, erreurs compréhensibles et absence de suppression ou débit automatique au plafond.
9.4 Associer chaque commande, capacité, publication et date de fin au mariage payé, et non uniquement à l’adresse du compte : un compte peut préparer plusieurs mariages ou être DJ ailleurs. Vérifier qu’un achat pour A ne donne aucun droit payant sur B. Achat Stripe uniquement en mode test : paiement accepté/refusé/abandonné, retour tardif, authentification bancaire, webhook répété, montant/currency falsifiés et doublon.
9.5 Montées S→M, M→L, S→L au prix de la différence ; pas de deuxième plein tarif ni remise à zéro de durée ; concurrence avec un envoi actif.
9.6 Confirmation de contrat sur support durable, taxes/régime réels, facture et demande de rétractation ; remboursement et litige répercutés dans les droits.
9.7 Date du mariage et fin de conservation exactes dans la commande ; ne pas conserver le calcul hérité d’un an à partir du paiement.
9.8 Démarrage anticipé conforme aux accords requis ; ne pas présenter une personnalisation comme une renonciation générale.

Sortie : achats et remboursements de test, droits cohérents et coûts estimés avec usage moyen/fort. Aucune carte réelle débitée.

## 10. Données, sécurité et exploitation

10.1 Finaliser identité professionnelle et textes ; distinguer information de confidentialité, acceptation CGV et consentements facultatifs.
10.2 Limiter le DJ et les intervenants repas ; contrôler les exports et clés d’administration.
10.3 Registre, fournisseurs, contrats, transferts et durée par catégorie vérifiés ; pas de promesse européenne ou de purge non prouvée.
10.4 Demandes RGPD, signalement, rétractation et assistance : envoi, accusé durable, suivi, réponse et preuve de traitement.
10.5 Exports complets et restauration d’une vraie sauvegarde de test ; objectif de reprise documenté et vérifié.
10.6 Rappels avant expiration, prolongation explicite, suppression après export/période annoncée, traitement des copies et test sans détruire un mariage réel.
10.7 Logs sans secrets/contributions sensibles, suivi des incidents, alertes et contrôle des accès opérateur.
10.8 Anti-abus, limites de tentatives/envoi et de stockage, prévention des dépenses inattendues et maintien des plafonds fournisseurs.
10.9 Page d’erreur, support, navigateurs supportés, accessibilité et procédure d’incident réelle.

Sortie : restauration et suppression d’essai prouvées, boîte de support surveillée, documents cohérents avec les fonctions.

## 11. Comparaison avec le marché et absence d’oubli

Points à couvrir ou décision documentée : QR/lien, accès invités, invitation/RSVP, repas, contacts pratiques, album privé, livre d’or écrit/audio, vidéo, capture vintage, défis, slideshow/écran de salle, export des originaux, modération, photographe/coorganisateur, playlist/demandes de chansons, information de conservation et rappels.

Le plan de table, la recherche de place, les cadeaux/cagnotte, les demandes musicales, le diaporama et le multilingue ne sont pas déclarés inclus uniquement parce qu’un concurrent les propose. Statuer pour chacun : nécessaire au lancement, ajout ultérieur clairement annoncé ou hors offre. Ne pas ajouter de paiement tiers/cagnotte ni de promesse commerciale sans implémentation et vérification adaptées.

Les pratiques concurrentes servent à vérifier la couverture, pas à prouver nos taux de conversion. Au 28/12/2026, Wedibox et GUESTPIX mettent en avant QR/lien et absence de compte invité ; la demande du fondateur exige des espaces identifiés : mesurer les étapes et éviter une inscription répétée à chaque fonction.

Sources :
https://www.wedibox.com/help/how-qr-code-photo-sharing-works
https://www.wedibox.com/help/plans-compared
https://guestpix.com/weddings/

## 12. Recette finale et ouverture

12.1 Exécuter un mariage complet de test : création → vérification e-mail → thème → publication test → invitations → réponses → DJ → contributions → export → support/remboursement → fin de service.
12.2 Rejouer avec un second mariage et des comptes différents pour contrôler la séparation.
12.3 Tester réseau coupé, permission refusée, session expirée, fournisseur indisponible et quota atteint.
12.4 Vérifier toutes les pages marketing contre la liste des fonctions effectivement validées ; retirer toute promesse non prête.
12.5 Aucun défaut bloquant ouvert, aucune ligne critique avec A/B/C manquant ou « non testé » ; sauvegarde restaurée ; procédure de retour arrière prête.
12.6 Activer le paiement réel seulement avec identité, processus, configuration fournisseur et autorisations nécessaires. Le fondateur n’autorise pas de dépense réelle pour les essais.
12.7 Ouvrir à un petit groupe pilote informé, surveiller erreurs/envois/coûts, puis élargir selon résultats. Une ouverture pilote n’autorise pas à facturer des fonctions essentielles non fournies.

## Blocages connus au départ

- Confirmation d’e-mail et connexion Google non implémentées dans les comptes Conubia existants.
- Aucun transport e-mail Conubia configuré dans Wrangler ; d’anciens documents citent Resend, sans preuve de clé active sur le Worker.
- Pas d’espace DJ Conubia isolé et attribué à un compte vérifié.
- Médias/livre d’or : plusieurs aperçus locaux, pas de collecte partagée Conubia complète prouvée.
- Publication héritée statique, interactions désactivées ; ne suffit pas au produit vendu.
- Quotas et montées de format : catalogue présent, contrôles et parcours complets encore à réaliser.
- Identité juridique en création, fournisseur de paiement test, confirmations durables et purges non finalisés.
- Anciennes suites navigation du mariage et Éclat distinctes : elles ne valent pas une recette Conubia complète.

## Suivi des preuves

Mettre à jour `docs/CONUBIA-RECETTE.json` après chaque lot. Pour chaque anomalie : reproduction, impact, correction, test de non-régression et statut. Les références privées d’invitation/e-mail restent dans le compte ou les preuves privées, jamais dans le dépôt public.
