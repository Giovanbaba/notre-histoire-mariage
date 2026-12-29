# Hit & Kiss — règles confirmées et partie partagée

Version de préparation du 29 décembre 2026. Aucune activation sur le site public ni ouverture des paiements par cette modification.

## Règles choisies par le fondateur

1. Les mariés choisissent avant la partie le mode individuel ou par table et les morceaux préparés. Le DJ autorisé anime la partie. Les règles et variantes des morceaux sont figées dans la partie ; modifier ensuite la playlist de préparation ne change pas une manche déjà préparée.
2. Chaque personne renseigne son prénom et son nom. Les noms et les points sont visibles dans le classement du mariage. Un compte invité confirmé peut accueillir plusieurs profils familiaux distincts ; un même nom repris depuis ce compte retrouve sa participation existante.
3. En individuel, une personne possède sa réponse et son score. Par table, chaque personne est identifiée, mais les membres d’une table partagent une réponse et un score. Un code de table communiqué par les organisateurs évite de rejoindre arbitrairement une table rivale.
4. Lancer une musique ouvre sa réponse sans démarrer de délai. Le premier envoi non vide, même faux et même incomplet, démarre exactement 180 secondes communes pour cette musique. Les envois suivants et les modifications ne repoussent jamais cette échéance.
5. Le DJ peut passer à la musique suivante rapidement. Cela ne ferme aucune musique précédente : plusieurs délais sont indépendants et simultanés. Un invité peut revenir à toute musique encore ouverte pour compléter ou modifier sa réponse.
6. La pause du DJ arrête le lancement des prochaines musiques, mais pas les délais ni la possibilité de compléter les réponses ouvertes.
7. À l’échéance serveur, la réponse est verrouillée. Une modification arrivant exactement à l’échéance est refusée. L’écran ne peut pas rallonger ce délai, y compris après un rechargement, un changement d’appareil ou une modification de l’horloge du téléphone.
8. Les points et les bonnes réponses sont publiés à la clôture de la musique, jamais à chaque saisie : titre 1, artiste 1, année 2, bonus 1 si les trois sont corrects. Une musique vaut au maximum 5 points, cinq musiques jouées au maximum 25. Aucun bonus de rapidité.
9. Le classement accessible par balayage et boutons s’actualise automatiquement. Il inclut les participants à zéro, les égalités à la même place et le nombre de musiques lancées/clôturées. Les points des musiques encore ouvertes restent en attente.
10. Quand le DJ termine, aucune nouvelle musique ni inscription n’est admise. Les délais déjà déclenchés finissent normalement. Les musiques lancées sans aucun envoi sont clôturées à zéro. Le classement devient final après la dernière échéance. Les morceaux jamais lancés ne sont pas ajoutés au maximum des points.

## Parcours et protections

- Entrée depuis l’espace des mariés/DJ ou le lien invité `/conubia/jeu/?event=…` ; le formulaire RSVP propose également le lien.
- Compte invité confirmé et invitation active au mariage requis. Le prénom/nom ne remplacent pas cette vérification d’accès.
- Les mariés/coorganisateurs préparent le mode et la sélection. Le DJ peut lancer, mettre en pause, reprendre et terminer, mais ne peut pas changer le mode choisi.
- Les réponses sont évaluées contre les métadonnées figées côté serveur. Le client ne fournit jamais un rôle, un score, une bonne réponse ou un horodatage faisant autorité.
- Les tables partagent une version de réponse ; une modification obsolète est refusée au lieu d’effacer celle d’un autre membre. Les modifications non enregistrées restent visibles dans le formulaire.
- Les confirmations d’envoi n’apparaissent qu’après sauvegarde. Le tableau est actualisé par interrogation périodique ; l’horloge affichée est estimée depuis l’heure serveur. Le refus des réponses tardives reste côté serveur.
- Chaque mariage utilise sa propre salle et ses propres données. Les parties terminées restent séparées lors de la préparation d’une nouvelle partie. Aucune lecture des réponses rivales, des codes de table, des morceaux à venir ou des bonnes réponses avant clôture n’est fournie aux invités.
- Un retrait de l’invitation ou de l’accès DJ est contrôlé à la requête suivante. Les demandes d’export, de suppression et les durées globales du produit restent à terminer avant lancement commercial.

## Réalisation et vérification

Le stockage du jeu utilise une nouvelle classe Durable Object SQLite, `ConubiaGameRoom`, avec migration distincte. Les classes et les données du mariage initial ne sont pas remplacées. Les échéances sont traitées par alarmes et revérifiées à chaque requête ; un retard d’exécution d’alarme ne rouvre jamais une fenêtre expirée.

Les 244 contrôles du jeu passent avec 150 participants, les fenêtres simultanées, le premier envoi faux/partiel, les modifications avant/après la limite exacte, les pauses, la fin différée, les scores, les égalités et zéros, la réouverture de la base SQLite, les réponses de table, les conflits et les refus d’accès. Les douze parcours navigateur passent ; celui du jeu couvre l’identification, le retour vers une musique précédente, le classement, le rechargement et le code de table sur affichage mobile.

Un test local du moteur Workers a passé avec une alarme réelle de 180 secondes, sans accélérer l’horloge. Son point de contrôle temporaire existe uniquement dans le script de test ; il n’est pas livré avec la classe de production. Le moteur local installé utilise la date de compatibilité 2026-07-30 ; la configuration de production conserve sa date existante 2026-08-26. La compilation complète, le contrôle TypeScript strict du jeu et la vérification Wrangler sans déploiement passent également. La validation sur le déploiement Cloudflare et sur de vrais téléphones reste nécessaire.

Le jeu ne lit ni ne télécharge de musique : le DJ utilise sa playlist Spotify dédiée et lance la manche correspondante. L’accès réel à la playlist et la concordance des versions musicales restent à contrôler.
