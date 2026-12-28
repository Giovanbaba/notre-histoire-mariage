# Activation du paiement Conubia

Le code prépare Checkout pour les formats à 99 / 129 / 159 EUR TTC, paiement unique, avec un instantané publié pendant 365 jours. Les ventes sont désactivées par défaut. Le catalogue est dans public/conubia/offres.json. Un contrôle serveur lie le montant, le format et la commande ; les capacités sont enregistrées dans le droit après confirmation. Cela ne constitue pas encore un contrôle des quotas sur les médias. Le site publié utilise la même vue statique protégée que la démonstration. La connexion des formulaires et des jeux à cette publication reste une étape préalable à la vente de l'offre complète.

## Configuration dans le Worker Cloudflare existant

- Secret `CONUBIA_STRIPE_SECRET` : clé API Stripe du compte marchand. Commencer en mode test.
- Secret `CONUBIA_STRIPE_WEBHOOK_SECRET` : secret de signature du point de terminaison Stripe.
- Variable `CONUBIA_TERMS_URL` : URL HTTPS des conditions effectivement validées et publiées.
- Variable `CONUBIA_PRODUCT_READY` : conserver `false` jusqu’à validation de toutes les fonctions vendues, des quotas, de la rétention après mariage et du traitement des remboursements.
- Variable `CONUBIA_SALES_ENABLED` : conserver `false` pendant la préparation. La valeur `true` ouvre Checkout.

Ne jamais enregistrer les secrets dans Git ou les transmettre dans une conversation.

## Stripe

Déclarer `https://laura-giova.be/api/conubia/stripe-webhook` pour les événements `checkout.session.completed` et `checkout.session.async_payment_succeeded`. Le même mode Stripe doit être utilisé pour la clé API et le webhook.

Configurer les conditions de vente dans les informations publiques Stripe avant les tests Checkout. Activer les reçus de paiement dans Stripe si souhaité. Les versements, la TVA, les informations du vendeur et les éventuels frais ne sont pas configurés par le code.

## Vérification avant ouverture

Avec un compte fictif, préparer une démonstration, lancer Checkout test, payer avec une carte de test officielle Stripe et vérifier la publication depuis un autre navigateur. Réessayer la notification webhook et vérifier que la date d'expiration ne change pas. Vérifier également l'abandon du paiement et le retour différé dans le compte.

Le calcul du prix est effectué sur le serveur. Le retour navigateur ne suffit pas à confirmer un paiement. Un webhook signé peut activer la publication même si l'acheteur ferme la page. Les remboursements et litiges doivent encore être reliés à la gestion des droits avant une exploitation commerciale complète.

## Catalogue et ouverture

Voir docs/CONUBIA-LANCEMENT.md pour les textes, formats, limites et prérequis. Le calcul historique d’expiration à 365 jours du paiement ne correspond pas à la durée après mariage annoncée dans l’offre prévue : il doit être remplacé avant toute vente. Les montées de format, le contrôle effectif des quotas, la collecte multimédia partagée et la publication interactive ne sont pas réalisés par ce changement. Les deux variables d’ouverture doivent rester false. Les anciennes commandes de préparation à 29 EUR ne sont pas acceptées par le nouveau produit versionné ; aucune migration de paiements réels n’est prévue puisque les ventes étaient fermées.

## Vérifications du changement commercial

`node tests/conubia-marketing.test.mjs` vérifie le catalogue client/serveur, les seuils du conseil de format et la sélection. `node tests/conubia-commerce.test.mjs` compile le module avec esbuild et vérifie les trois prix imposés par le serveur, les droits et le verrou d’ouverture. Le second test requiert esbuild (fourni par la chaîne Vite). Ces tests ne remplacent pas la recette visuelle ni la recette de vente complète.

## Cadre juridique (2026-12-28.1, projet)

Centre légal : /conubia/legal/. Voir docs/CONUBIA-CONFORMITE.md. Le serveur requiert en plus une identité validée, des processus de confirmation durable et de conservation déclarés prêts, puis CONUBIA_LEGAL_READY=true. Tous restent fermés par défaut. L’acceptation des CGV ne vaut pas demande de démarrage anticipé ni renonciation globale. Le seul début proposé par le code actuel attend 14 jours ; la publication préparée n’est accessible qu’à partir de sa date startsAt. Le processus d’annulation/remboursement et la confirmation durable doivent encore être terminés.

Vérifier avec node tests/conubia-legal.test.mjs et node tests/conubia-commerce.test.mjs. L’identité validée utilisée dans ces tests est un objet fictif chargé uniquement dans le bundle de test, jamais dans le catalogue public.
