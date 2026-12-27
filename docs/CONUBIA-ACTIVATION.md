# Activation du paiement Conubia

Le code prépare Checkout à 29 EUR, paiement unique, avec un instantané publié pendant 365 jours. Les ventes sont désactivées par défaut. Le site publié utilise la même vue statique protégée que la démonstration. La connexion des formulaires et des jeux à cette publication reste une étape préalable à la vente de l'offre complète.

## Configuration dans le Worker Cloudflare existant

- Secret `CONUBIA_STRIPE_SECRET` : clé API Stripe du compte marchand. Commencer en mode test.
- Secret `CONUBIA_STRIPE_WEBHOOK_SECRET` : secret de signature du point de terminaison Stripe.
- Variable `CONUBIA_TERMS_URL` : URL HTTPS des conditions effectivement validées et publiées.
- Variable `CONUBIA_SALES_ENABLED` : conserver `false` pendant la préparation. La valeur `true` ouvre Checkout.

Ne jamais enregistrer les secrets dans Git ou les transmettre dans une conversation.

## Stripe

Déclarer `https://laura-giova.be/api/conubia/stripe-webhook` pour les événements `checkout.session.completed` et `checkout.session.async_payment_succeeded`. Le même mode Stripe doit être utilisé pour la clé API et le webhook.

Configurer les conditions de vente dans les informations publiques Stripe avant les tests Checkout. Activer les reçus de paiement dans Stripe si souhaité. Les versements, la TVA, les informations du vendeur et les éventuels frais ne sont pas configurés par le code.

## Vérification avant ouverture

Avec un compte fictif, préparer une démonstration, lancer Checkout test, payer avec une carte de test officielle Stripe et vérifier la publication depuis un autre navigateur. Réessayer la notification webhook et vérifier que la date d'expiration ne change pas. Vérifier également l'abandon du paiement et le retour différé dans le compte.

Le calcul du prix est effectué sur le serveur. Le retour navigateur ne suffit pas à confirmer un paiement. Un webhook signé peut activer la publication même si l'acheteur ferme la page. Les remboursements et litiges doivent encore être reliés à la gestion des droits avant une exploitation commerciale complète.
