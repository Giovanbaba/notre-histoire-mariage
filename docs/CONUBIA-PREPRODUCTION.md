# Conubia — recette hébergée

État du 30 décembre 2026. Les ventes restent fermées.

## Cause du refus de publication

Le journal Cloudflare du build `20c6ace4-9f61-4e58-a79f-d08a05fe1b51`, commit `d08487ff`, montre une compilation réussie puis le refus de `wrangler versions upload` : cette commande ne peut pas appliquer une migration Durable Object en attente. La nouvelle classe `ConubiaGameRoom` est précisément une telle migration.

Il ne faut pas déployer cette branche sur les routes de production pour contourner ce refus. La recette passe par Worker Previews, avec son propre stockage. La date de compatibilité de production et l'historique des migrations existantes restent conservés.

## Configuration préparée

- Wrangler minimum `4.177.0`, qui fournit `wrangler preview`.
- Bloc `previews` dans `wrangler.jsonc`, trois classes Durable Object dans des espaces propres à l'aperçu.
- Compartiment `conubia-recette`, créé dans la juridiction UE le 30 décembre, vide au contrôle initial et accès public désactivé. Il est distinct du compartiment du mariage initial.
- Binding e-mail natif `CONUBIA_EMAIL` et expéditeur `bonjour@conubia.laura-giova.be` présents dans l'aperçu déployé.
- `CONUBIA_EMAIL_TEST_ONLY=true` : seuls les deux destinataires de test approuvés sont admis. La liste privée `CONUBIA_EMAIL_TEST_RECIPIENTS` a été configurée comme secret de cet aperçu, jamais dans le dépôt. Sans cette liste, le code refuse l'envoi.
- Les clés et secrets de production ne sont pas copiés dans la configuration d'aperçu. Aucun secret Google ou Stripe réel n'est ajouté par cette préparation.

Le modèle de builds hors production a été mis à jour vers Worker Previews et la commande `npx wrangler preview --ignore-base-config`, après enregistrement de cette configuration dans la branche candidate. La branche de production reste `main` avec `npx wrangler deploy`. Cloudflare indique que ce changement de modèle d'aperçus ne peut pas revenir à l'ancien modèle partageant les paramètres de production.

Le build d'aperçu `ea3c2339-b790-40ce-aedc-1914824c018b` a réussi sur le commit `e993e0a7` : version `9657243d`, puis version `694504c3` après ajout de la liste de test privée. Cloudflare affiche « Prêt ». Les trois namespaces Durable Object portent le nom de l'aperçu et sont distincts de ceux de production ; le binding R2 pointe bien vers `conubia-recette` en UE.

Après confirmation explicite du fondateur le 30 décembre, les URL publiques d'aperçu ont été activées. Adresse de recette : https://conubia-launch-readiness-notre-histoire-mariage.giovanni-fragapane.workers.dev/conubia/ . Le commutateur de l'URL Worker de production reste désactivé ; les domaines et routes du site principal n'ont pas changé. La page d'accueil, les onze modèles, les trois formats avec achats fermés et le formulaire de compte ont été ouverts dans le navigateur sur cette adresse. La confirmation e-mail, les invitations et la partie DJ en conditions réelles restent à vérifier après création du compte de recette ; Google est affiché indisponible.

## E-mails : limite réelle constatée

Le tableau de bord du compte Cloudflare affiche un forfait autorisant uniquement les destinataires vérifiés. Après confirmation explicite du fondateur, le domaine `conubia.laura-giova.be` a été activé : le tableau de bord confirme l'envoi activé et les DNS configurés. Les envois aux adresses vérifiées sont indiqués gratuits dans le tableau de bord. Aucun changement de forfait n'est autorisé par cette recette.

Les deux destinataires de test autorisés ont été ajoutés dans le service : le destinataire personnel est indiqué vérifié ; celui de Conubia reste en attente du lien de vérification envoyé par Cloudflare. Les adresses ne sont pas publiées dans ce document. Il ne s'agit pas encore d'un e-mail envoyé par l'application Conubia, ni d'une preuve de réception de ses invitations.

Cela permet de tester les deux boîtes autorisées après vérification, mais ne permet pas de lancer l'inscription de clients et invités arbitraires. Choisir ensuite un transport adapté et vérifier ses coûts avant toute ouverture commerciale.

La prise en charge par le prestataire n'est pas une preuve de réception. Le code exige désormais un identifiant de message natif ; une réponse vide ne produit plus de faux succès et le lien de confirmation correspondant est annulé. La vérification finale requiert l'e-mail effectivement reçu, son lien, l'adresse confirmée et l'accès au mariage.

## Diagnostic sans divulgation

`scripts/conubia-launch-diagnostic.mjs` utilise uniquement des GET avec le jeton de déploiement déjà présent dans GitHub. Il ne modifie ni DNS, ni forfait, ni secrets, ni déploiement. Il publie la présence des bindings et des catégories d'erreurs reconnues ; il n'imprime jamais les lignes brutes, adresses, valeurs de variables ou jetons. Un refus de lecture est déclaré comme tel et ne déclenche aucune demande d'élargissement de permission.

L'exécution GitHub Actions `52751963026` a réussi et confirme la cause du refus de publication : migration Durable Object, première erreur reconnue ligne 66. Les bindings jeu/e-mail et identifiants Google restent absents de la production. L'exécution complète `52751963000` a également réussi : dix suites serveur, dont 31 contrôles du transport e-mail, 69 contrôles du diagnostic et 244 contrôles du jeu, douze parcours navigateur, compilation, contrôle TypeScript strict, préparation Wrangler et alarmes réelles de trois minutes.

## Critères de fin

1. Aperçu effectivement créé ; contrôler la version, les trois espaces Durable Object isolés et le compartiment UE lié.
2. Aucun accès aux données du mariage initial depuis cet aperçu ; liens de production inchangés.
3. E-mail activé dans le périmètre approuvé, destinataires vérifiés et liste de test privée configurée.
4. Réception réelle dans les boîtes autorisées, confirmation puis invitation de l'autre compte, refus d'un destinataire extérieur.
5. Partie préparée par les mariés, accès DJ, invités séparés, fenêtres de trois minutes et fin différée sur l'aperçu.
6. Contrôles sur téléphones physiques, puis autres points du registre de lancement. Aucun feu vert commercial sur la seule réussite de cette recette.

Références officielles consultées le 30 décembre 2026 :

- https://developers.cloudflare.com/workers/previews/get-started/
- https://developers.cloudflare.com/workers/previews/configuration/
- https://developers.cloudflare.com/workers/previews/resources/
- https://developers.cloudflare.com/email-service/get-started/send-emails/
- https://developers.cloudflare.com/email-service/api/send-emails/workers-api/
- https://developers.cloudflare.com/api/builds/methods/logs/
