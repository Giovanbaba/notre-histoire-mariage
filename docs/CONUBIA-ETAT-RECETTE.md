# Conubia — état réel de la recette

## Conclusion

Les ventes restent fermées. Cette version candidate prépare l’identification vérifiée des utilisateurs, les accès privés des mariages, les invitations par adresse et une playlist partagée avec accès DJ. Un aperçu public isolé est maintenant déployé ; le compte confirmé, un mariage fictif, la sauvegarde de sa playlist et les commandes d’animation ont été vérifiés en ligne. Les essais entre comptes réels distincts et les autres critères de lancement restent ouverts.

Le plan exhaustif et les critères de fin sont dans [CONUBIA-PLAN-LANCEMENT.md](CONUBIA-PLAN-LANCEMENT.md). Le registre [CONUBIA-RECETTE.json](CONUBIA-RECETTE.json) distingue technique, parcours et conditions réelles. Un échec ou une absence de configuration ne devient jamais une réussite par répétition du test.

La mise à jour du 29 décembre ajoute le moteur commun de réponses, la gestion des changements d’artiste/titre et le lien Spotify partagé. Le détail et les limites sont dans [CONUBIA-HIT-KISS-REPONSES.md](CONUBIA-HIT-KISS-REPONSES.md). La version reste en préparation.

La partie partagée applique maintenant les règles confirmées du fondateur, avec identification prénom/nom et modes individuel/table. Le jeu est accessible sur l’aperçu de recette ; il n’est pas encore validé pour une ouverture commerciale.

## Résultats obtenus

| Contrôle | Résultat et limite |
|---|---|
| Comptes e-mail | Création en attente, confirmation explicite, lien expiré/modifié/réutilisé refusé, récupération et révocation testées côté serveur et dans le navigateur. Transport simulé pour les tests automatisés ; véritable confirmation e-mail reçue et adresse confirmée dans l’aperçu le 30 décembre. |
| Google | Flux OAuth avec vérification par bibliothèque, état/nonce/PKCE et jeton signé de test. Aucune connexion Google réelle validée. |
| Mariés / invité / DJ | Comptes séparés, refus de l’adresse incorrecte, accès playlist seul pour le DJ, révocation effective ; tests serveur et navigateurs. |
| Invitations et présences | Création depuis l’atelier, envoi au transport simulé, connexion de l’invité sur interface mobile, réponse adulte/enfant, rechargement et bilan 2/1/1/0 vérifiés. |
| Export CSV et limites | Accents/guillemets, protection des cellules interprétables comme formules et refus des réponses de plus de 30 personnes testés. |
| Doublons | Une même adresse normalisée ne peut pas écraser l’invitation d’un foyer existant ; deux créations simultanées sont départagées côté serveur. |
| Playlist | 34 métadonnées fournies dans le projet, variantes conservées, modification par les mariés, conflit de sauvegarde refusé et consultation DJ testée. Le lien Spotify peut maintenant être sauvegardé avec la sélection et ouvert par le DJ. La création dans Spotify reste manuelle. |
| Menu et gazette | Modification, aperçu, accents et conservation locale après rechargement testés. Impression finale et transfert entre appareils non validés. |
| Audio | Capture synthétique, arrêt et lecture locale dans Chromium. Le fichier reste local : le livre d’or partagé n’est pas validé. |
| Vintage | Caméra synthétique, prise de vue, confirmation, compteur 1/24 et arrêt de la caméra testés. Les photos de la démo restent dans l’onglet. |
| Accueil mobile | Affichage à 390 px, offres visibles et absence de débordement horizontal dans le parcours testé. Ce n’est pas une validation physique iPhone/Android. |
| Catalogue / paiement / légal | Parité des offres, refus du montant falsifié, droits de test, maintien des verrous de vente, versions de textes et consentement alimentaire distinct testés. Pas d’achat réel effectué. |

Le build complet, le Worker, les suites serveur et les neuf parcours du navigateur ont également passé sur GitHub Actions : exécution 52370577424, commit f153f091e182620f5fd7b529e14a541774b2e9e5. Les corrections suivantes du CSV et de la limite familiale disposent de tests ciblés, puis sont reprises par le même workflow.

Les tests du jeu partagé passent localement : 244 contrôles avec 150 participants, douze parcours navigateur au total, et un test natif Workers/SQLite attendant réellement les 180 secondes. Les huit suites serveur restent vertes. La compilation complète, le contrôle TypeScript strict du jeu et la vérification Wrangler sans déploiement passent aussi. Ces preuves ne constituent pas une validation du déploiement Cloudflare public.

## Essais hébergés du 30 décembre

Voir [CONUBIA-PREPRODUCTION.md](CONUBIA-PREPRODUCTION.md) pour les ressources et limites exactes. Sur l’aperçu, une modification de variante musicale a été sauvegardée puis retrouvée après rechargement. Une partie à deux morceaux a été préparée : première manche lancée, pause du DJ conservée après rechargement, manche en attente de son premier envoi. Aucun invité réel n’a répondu ; ce contrôle ne valide donc pas encore les délais et scores entre comptes en ligne.

La correction `c47bda88` est déployée dans l’aperçu (build `ca17c715-15b9-492a-9ad3-29573bd75ead`, version `4a2ffe48`). Le résultat du test musical est invalidé dès modification, constaté dans l’interface hébergée. Un échec d’envoi DJ conserve maintenant le lien privé et recharge les accès en attente, sans renvoi automatique ; ce dernier cas passe dans le parcours navigateur isolé. Au total, dix suites serveur et treize parcours navigateur passent sur cette correction. Les exécutions GitHub Actions `52855279047` et `52855286172` ont également réussi, avec compilation complète, contrôle TypeScript strict, préparation Wrangler et alarmes natives de trois minutes réelles.

Le contrôle historique `navigation-cloudflare` cible l’ancienne URL Worker de production désactivée : ses erreurs HTTP 404 ne constituent pas une recette de l’aperçu Conubia. Elles restent un contrôle distinct à réconcilier avant fusion ; aucun résultat global « tout vert » n’est revendiqué.

## Configuration constatée en production

Le diagnostic en lecture seule de GitHub Actions, exécution 52368264731, confirme la présence du stockage WEDDING_BUCKET. Il ne trouve ni transport e-mail Conubia/Resend, ni adresse expéditrice, ni identifiants Google, ni Client ID Spotify côté Worker. La lecture des destinataires Email Routing n’est pas autorisée par le jeton de déploiement actuel ; aucune permission n’a été élargie.

Le Client ID Spotify peut aussi être saisi dans l’atelier actuel ; cette possibilité ne prouve pas qu’une application Spotify autorisée est configurée. Ce diagnostic concernait la production. Dans l’aperçu isolé, le transport natif et la liste privée sont désormais configurés : un vrai message de confirmation Conubia a été reçu dans la boîte personnelle et le compte confirmé. Au contrôle du 1er janvier 2027, la destination Conubia est également vérifiée. Une nouvelle invitation DJ a été acceptée par le prestataire depuis l’aperçu et le fondateur confirme sa réception ; le compte DJ distinct et l’acceptation de l’accès restent à tester. L’acceptation par un faux transport d’essai ne démontre pas la livraison dans une boîte réelle.

## Réception DJ du 1er janvier 2027

Les deux destinations de test sont indiquées vérifiées dans Cloudflare. L’invitation DJ préparée depuis l’interface de l’aperçu a obtenu une prise en charge par le prestataire ; le fondateur a ensuite confirmé sa réception dans la boîte Conubia. Il ne s’agit pas encore d’une acceptation de l’accès DJ ni d’une validation de session DJ ou invitée distincte.

## Ordre de réalisation restant

1. Terminer la création et la confirmation du compte DJ distinct, son acceptation de l’accès et les parcours invités. L’expéditeur gratuit, les DNS, le secret de liste privée et l’aperçu isolé sont configurés ; un véritable parcours de confirmation e-mail a réussi, puis l’invitation DJ vers la seconde boîte a été reçue selon confirmation du fondateur. Le forfait actuel limite l’envoi aux destinataires vérifiés : un transport adapté aux futurs clients reste nécessaire avant ouverture.
2. Configurer Google pour les URL exactes et tester les comptes autorisés. Pour Spotify, le lancement retient une playlist manuelle dédiée et son lien partagé : aucune API Spotify requise. Vérifier l’accès du DJ à la vraie playlist et la concordance avec les réponses du jeu.
3. Raccorder album, vidéos, livre d’or écrit/audio, vintage et défis à un stockage isolé par mariage ; imposer les quotas côté serveur avec réservations concurrentes, reprise des gros fichiers, modération et lecture depuis un deuxième compte.
4. Rendre la publication interactive sans exposer l’atelier ou les données privées. La partie Hit & Kiss partagée est implémentée dans la version candidate ; valider son déploiement, son accès invité et l’animation DJ sur de vrais appareils. Voir CONUBIA-HIT-KISS-PARTIE.md.
5. Terminer l’export groupé, la sauvegarde/restauration, les rappels et la suppression effective à échéance. Contrôler les documents, tous les thèmes et l’impression finale de la gazette fournie.
6. Relier la commande et les droits au mariage précis, pas seulement au compte qui peut organiser plusieurs événements. Terminer Stripe en mode test : paiement/refus/abandon, webhooks répétés, montée de capacité à la différence, confirmation durable, facture et remboursement. Aucune activation des paiements réels avant la recette complète.
7. Compléter l’identité professionnelle et les informations légales réelles, les fournisseurs, les durées, le support et le suivi des demandes. Le droit de rétractation ne peut pas être supprimé par une simple phrase ou un thème personnalisé.
8. Rejouer deux mariages complets, sur appareils et comptes distincts, avec réseau interrompu, permissions refusées et quotas atteints. Ouvrir seulement quand chaque point critique du registre possède ses trois preuves.

## Commandes de vérification

`npm run test:conubia` exécute les suites serveur et cohérence. `npm run test:conubia:browser` démarre un serveur local avec stockage et transport simulés, puis manipule les vraies interfaces avec Chromium. Le workflow `Conubia isolated launch checks` compile également le projet complet. Il ne remplace pas les essais en production.

La version candidate ne doit pas être fusionnée automatiquement si l’e-mail n’est pas configuré : les comptes existants non confirmés devront valider leur adresse avant d’accéder aux fonctions privées. Prévoir l’accompagnement et un retour arrière du code, sans effacer leurs projets.
