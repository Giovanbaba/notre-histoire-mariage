# Conubia — recette hébergée

État du 30 décembre 2026. Les ventes restent fermées.

## Cause du refus de publication

Le journal Cloudflare du build `20c6ace4-9f61-4e58-a79f-d08a05fe1b51`, commit `d08487ff`, montre une compilation réussie puis le refus de `wrangler versions upload` : cette commande ne peut pas appliquer une migration Durable Object en attente. La nouvelle classe `ConubiaGameRoom` est précisément une telle migration.

Il ne faut pas déployer cette branche sur les routes de production pour contourner ce refus. La recette passe par Worker Previews, avec son propre stockage. La date de compatibilité de production et l'historique des migrations existantes restent conservés.

## Configuration préparée

- Wrangler minimum `4.177.0`, qui fournit `wrangler preview`.
- Bloc `previews` dans `wrangler.jsonc`, trois classes Durable Object dans des espaces propres à l'aperçu.
- Compartiment `conubia-recette`, créé dans la juridiction UE le 30 décembre, vide au contrôle initial et accès public désactivé. Il est distinct du compartiment du mariage initial.
- Binding e-mail natif `CONUBIA_EMAIL` et expéditeur proposé `bonjour@conubia.laura-giova.be`.
- `CONUBIA_EMAIL_TEST_ONLY=true` : aucun envoi tant que la liste privée `CONUBIA_EMAIL_TEST_RECIPIENTS` n'est pas renseignée ; aucun destinataire extérieur à cette liste n'est admis. Cette liste se configure comme secret d'aperçu, jamais dans le dépôt.
- Les clés et secrets de production ne sont pas copiés dans la configuration d'aperçu. Aucun secret Google ou Stripe réel n'est ajouté par cette préparation.

L'activation de l'aperçu dans Cloudflare nécessite la mise à jour du modèle de builds hors production vers `npx wrangler preview --ignore-base-config`. Cloudflare indique que ce changement ne peut pas revenir à l'ancien modèle d'aperçus partageant les paramètres de production. Vérifier la configuration versionnée avant de confirmer l'activation.

## E-mails : limite réelle constatée

Le tableau de bord du compte Cloudflare affiche un forfait autorisant uniquement les destinataires vérifiés et aucun domaine d'envoi activé. La configuration DNS du sous-domaine d'envoi a été préparée ; sa validation reste distincte. Les envois aux adresses vérifiées sont indiqués gratuits dans le tableau de bord. Aucun changement de forfait n'est autorisé par cette recette.

Cela permet de tester les deux boîtes autorisées après vérification, mais ne permet pas de lancer l'inscription de clients et invités arbitraires. Choisir ensuite un transport adapté et vérifier ses coûts avant toute ouverture commerciale.

La prise en charge par le prestataire n'est pas une preuve de réception. Le code exige désormais un identifiant de message natif ; une réponse vide ne produit plus de faux succès et le lien de confirmation correspondant est annulé. La vérification finale requiert l'e-mail effectivement reçu, son lien, l'adresse confirmée et l'accès au mariage.

## Diagnostic sans divulgation

`scripts/conubia-launch-diagnostic.mjs` utilise uniquement des GET avec le jeton de déploiement déjà présent dans GitHub. Il ne modifie ni DNS, ni forfait, ni secrets, ni déploiement. Il publie la présence des bindings et des catégories d'erreurs reconnues ; il n'imprime jamais les lignes brutes, adresses, valeurs de variables ou jetons. Un refus de lecture est déclaré comme tel et ne déclenche aucune demande d'élargissement de permission.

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
