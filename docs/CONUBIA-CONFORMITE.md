# Conubia — mise en service juridique et données

Version des textes : 2026-12-28.1. Statut : PROJET, entreprise en création. Ce dossier et ses pages ne certifient pas une conformité globale et ne doivent pas être présentés comme une validation par un avocat.

## Ce qui a été ajouté

- Centre public `/conubia/legal/` : mentions, CGV, CGU, confidentialité, cookies, rétractation et modèle imprimable, exercice des droits/signalement, annexe données invités.
- Liens permanents depuis accueil, studio, atelier, album et invitation.
- Acceptation non précochée des CGU à l’inscription, contrôlée au serveur et enregistrée avec version et date. Information de confidentialité distincte, sans consentement publicitaire forcé.
- CGV à consulter et accepter séparément avant Checkout ; version conservée dans la commande préparée et les métadonnées. Aucun consentement de démarrage anticipé n’est déduit de cette acceptation.
- Démarrage par défaut après 14 jours, contrôlé sur les publications préparées. Pas de mise en service anticipée tant que la procédure et la confirmation durable ne sont pas prêtes.
- Données de repas facultatives ; accord explicite par personne et qualité du déclarant requis côté serveur, version et horodatage conservés. Une simple case générale ne suffit plus aux allergies.
- Sauvegarde locale de l’invitation nettoyée des allergies, du consentement santé et des notes libres ; les données serveur restent à gérer conformément aux droits.
- Demandes légales : double étape de vérification/confirmation, réception horodatée, accusé texte téléchargeable, stockage privé, contrôle d’origine et limite technique. Formulaire fermé par défaut tant que le contact n’est pas opérationnel.
- Barrière juridique supplémentaire avant vente. Aucune exclusion générale de rétractation, aucune clause réservant tout litige à un seul tribunal, aucune licence publicitaire forcée sur les photos.

## Décision concernant la rétractation

Conubia fournit un service continu (hébergement, stockage, interactions). La personnalisation et la publication initiale ne permettent pas de présenter tout le service comme entièrement exécuté dès paiement. Le texte n’applique donc pas automatiquement l’exception des biens personnalisés à ce service.

La procédure prévue conserve le délai de principe de 14 jours. Un démarrage anticipé exige une demande expresse distincte ; si le client se rétracte, une retenue doit correspondre aux prestations réellement fournies, sous les conditions légales. Aucune retenue forfaitaire de 99 € ni requalification artificielle de l’ensemble en téléchargement n’est programmée.

Le code bloque actuellement le démarrage anticipé. Le paiement peut être confirmé sans ouvrir immédiatement la publication. La publication préparée a `startsAt` et refuse l’accès avant cette date ; cela ne supprime pas le droit de rétractation. Les remboursements, les annulations d’un service en attente et les notifications durables restent à raccorder avant vente.

## Informations que seul l’exploitant peut confirmer

Dans `public/conubia/legal/identite.json` : nom légal, forme, adresse professionnelle à publier, numéro BCE, régime et numéro TVA selon attribution, e-mail SAV/RGPD et téléphone. Ne pas remplacer ces champs par des coordonnées privées tirées d’autres dossiers.

L’identité reste `status: draft`, `contactEnabled: false`, `transactionalEmailReady: false`, `retentionAutomationReady: false`. Garder ce statut jusqu’à vérification, puis émettre une NOUVELLE version de documents et actualiser les références client/serveur. Les copies versionnées déjà acceptées doivent rester intactes. Lancer `python scripts/generate-conubia-legal.py` après mise à jour des données.

## Activation contrôlée

Le calcul de disponibilité de Checkout exige à la fois :
- disponibilité produit et paiement déjà prévus ;
- identité validée et champs de vendeur complets ;
- confirmation durable par e-mail opérationnelle ;
- traitement de conservation / suppression validé ;
- `CONUBIA_LEGAL_READY=true` confirmé par l’exploitant.

Le simple fait de passer un indicateur à true ne réalise pas ces tâches. Ne pas activer sur cette base seule. Les ventes restent fermées dans cette livraison.

Pour le formulaire légal, activer `contactEnabled` seulement après validation du contact et de la surveillance de la file. Les demandes sont dans `conubia-legal/requests/` sur le stockage existant. Ne pas les exposer dans les assets publics. Les limites anti-abus sont dans `conubia-legal/limits/` ; leur champ d’expiration nécessite une vraie purge, pas une supposition de TTL automatique de R2.

Consultation opérateur : variable `CONUBIA_LEGAL_ADMIN_ACCOUNT_ID` limitée à un compte opérateur dont l’identité et le contrôle ont été vérifiés. Une session authentifiée de ce compte peut lire `GET /api/conubia/account/legal-requests`, pagination par cursor. Aucun compte de client n’obtient cet accès par défaut. Ne pas utiliser une simple adresse déclarée dans un compte non vérifié comme preuve d’habilitation. L’interface de suivi, les alertes et les réponses manuelles doivent être organisées avant activation. Le code n’envoie pas encore d’e-mail ; il le dit explicitement.

## Registre simplifié, à compléter avec les traitements réels

| Traitement | Données | Finalité | Fondement / rôle | Destinataires | Durée et état |
|---|---|---|---|---|---|
| Comptes et projets | E-mail, secrets dérivés, projet | Service demandé | Contrat, Conubia RT | Personnel habilité, Cloudflare | Session 7 jours ; purge comptes d’essai à implémenter |
| Sécurité | Requêtes, IP traitée en empreinte pour limite | Protection | Intérêt légitime, Conubia RT | Personnel habilité, infrastructure | Cible 30 jours hors incident ; réglages/purge à vérifier |
| Réponses invités | Foyer, personnes, présences | Organisation | Instructions de l’organisateur ; qualification selon contexte | Organisateurs habilités | Durée par finalité à appliquer |
| Besoins santé | Restriction facultative, déclaration d’accord, qualité, date | Repas adapté | Consentement explicite + base du traitement ; rôle à documenter | Organisateurs et intervenants nécessaires | Cible suppression active J+30 après mariage ; non automatique actuellement |
| Médias et voix | Contributions et prénom/table | Souvenirs choisis | Fonction demandée, instructions et droits des personnes | Organisateurs et audience autorisée | Offre cible J+12 mois ; module partagé et purge à finaliser |
| Commandes | Format, montant, références, preuves d’accord | Vente et obligations | Contrat / loi, Conubia RT | Personnel habilité, Stripe selon rôle | Durées comptables/fiscales par catégorie à confirmer |
| Demandes et signalements | Contact, référence, déclaration | Droits et assistance | Obligation légale / demande / défense de droits | Opérateur habilité | File fermée par défaut ; fixer conservation proportionnée après clôture |
| Spotify | Autorisation/jeton temporaire | Connexion demandée | Instructions et contrat du service | Spotify | Session navigateur / expiration fournisseur |

Documenter les sources indirectes (invité ajouté par les mariés), fournir l’information utile à la première communication et traiter les droits de tiers. L’exemption domestique éventuelle des mariés ne dispense pas le prestataire commercial de ses obligations propres.

## Fournisseurs et transferts

Vérifier l’entité Cloudflare du compte, le DPA applicable, la liste des sous-traitants, les réglages de région, les éventuels transferts et garanties. Le site utilise un compte et un bucket partagés avec le projet existant : l’isolation logique doit être testée, sans affirmer une infrastructure dédiée.

Stripe est prévu pour les paiements ; documenter ses rôles propres et de sous-traitant selon la finalité. Spotify ne doit être sollicité qu’à la demande de l’utilisateur. Aucun pixel marketing n’a été ajouté par cette livraison. Auditer les traceurs réellement déployés et les autres chemins du domaine avant d’étendre une déclaration « aucun traceur » à tout le site.

Les liens publics des fournisseurs ne constituent pas une preuve de signature/acceptation de leur DPA. Ne pas ajouter de clauses contractuelles types en affirmant qu’elles sont en vigueur sans vérifier le contrat réellement applicable.

## Procédures internes avant commercialisation

1. Droits : réception surveillée, vérification proportionnée, réponse dans un mois sauf prolongation motivée, recherche des données, restitution sécurisée, preuve minimale de clôture.
2. Rétractation : réception sans obstacle inutile, accusé immédiat sur support durable, gel du démarrage, calcul motivé du remboursement, restitution via Stripe et droit mis à jour. Pas de rejet automatique d’une demande au seul motif « plus de 14 jours » sans vérifier les informations légalement remises.
3. Fin de service : rappels, export, suppression par catégorie et expiration réelle ; sauvegardes et journal de purge. Les dates héritées de la commande restent calculées à 365 jours du paiement : remplacer par les dates exactes après mariage avant vente.
4. Incident : contenir, identifier les données/personnes, conserver les éléments utiles, alerter l’organisateur sans retard injustifié ; apprécier la notification à l’APD sous 72 heures et aux personnes selon le risque. Le prestataire ne doit pas attendre 72 heures pour avertir son client.
5. Accès : contrôle du compte opérateur, accès minimal du DJ, séparation des données de repas, révocation des liens et journalisation proportionnée.
6. Conservation fiscale : faire confirmer par le comptable les pièces, durées et obligations de facturation applicables à l’activité et au régime de l’exploitant ; pas de durée unique inventée pour toutes les données.
7. Évaluer/documenter l’obligation éventuelle de DPO, d’analyse d’impact et les obligations d’hébergement/signalement applicables. Ne pas conclure automatiquement à une exemption.

## Sources de préparation, consultées le 28/12/2026

- SPF Économie : ventes par internet et FAQ obligations d’information / rétractation en ligne.
  https://economie.fgov.be/fr/themes/ventes/formes-de-vente/ventes-par-internet-e-commerce
  https://economie.fgov.be/fr/themes/entreprises/guidance/pratiques-commerciales/obligations-dinformation-dans/questions-frequemment-posees
- SPF Économie, information sur l’exécution commencée pendant le délai :
  https://economie.fgov.be/sites/default/files/Files/Ventes/Information-droit-retractation-consommateur-vente-a-distance.pdf
- RGPD (UE) 2016/679, notamment articles 5, 6, 9, 12–22, 28, 32–35, 44 et suivants :
  https://eur-lex.europa.eu/eli/reg/2016/679/oj/fra
- APD : cookies et droits des citoyens.
  https://www.autoriteprotectiondonnees.be/professionnel/themes/internet/cookies
  https://www.autoriteprotectiondonnees.be/citoyen/agir/introduire-une-plainte
- SPF Économie : garantie numérique ; Service de Médiation pour le Consommateur.
  https://news.economie.fgov.be/214975-garantie-legale-le-consommateur-mieux-protege/
  https://www.consumerombudsman.be/
- Commission européenne : fermeture ODR.
  https://consumer-redress.ec.europa.eu/site-relocation_en
- Fournisseurs :
  https://www.cloudflare.com/cloudflare-customer-dpa/
  https://stripe.com/legal/privacy-center

Une vérification juridique belge de l’offre mixte et du parcours de vente, ainsi que l’exécution des mesures ci-dessus, restent nécessaires avant de déclarer le lancement juridiquement prêt.
