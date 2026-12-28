# Hit & Kiss — réponses, changements de morceaux et état réel

Mise à jour : 29 décembre 2026. Version de préparation, pas encore activée sur le site public.

## Fonctionnement préparé et testé

- Un seul moteur de comparaison pour les interfaces des mariés et le contrôle serveur de préparation. Le navigateur utilise un fichier généré depuis le même code source.
- Accents, casse, espaces, apostrophes, tirets et ponctuation ignorés ; caractères Unicode conservés, ligatures courantes normalisées.
- Réponses officielles et variantes explicites acceptées, notamment les variantes de Michael Jackson déjà fournies dans le projet.
- Petite faute ou inversion de lettres : jusqu’à une modification pour une réponse de 7 à 11 caractères normalisés, deux à partir de 12. Les noms de 6 caractères ou moins restent stricts, sauf variante explicite. Les chiffres ne sont pas corrigés par approximation.
- Pour les collaborations, un artiste officiel suffit. Les combinaisons prévues avec « & », « feat. », « featuring », « et » ou « and » sont aussi reconnues, avec inversion de l’ordre pour les duos.
- Années : quatre chiffres et appartenance à la liste prévue. Plusieurs années peuvent être acceptées ; aucune date approchante ni conversion implicite de « 83 ».
- La sélection de départ fournie est prête à utiliser. Un changement de réponses invalide sa validation ; les mariés peuvent tester une proposition et confirmer les nouvelles règles.

## Lorsqu’un morceau change

Une modification de forme seule, comme des majuscules ou un accent, conserve les règles. Un changement réel de titre ou d’artiste réexamine les variantes, les années et le lien du morceau.

Les variantes d’un ancien artiste ne sont pas transférées à un nouveau. Les variantes et années de la sélection fournie peuvent être proposées lorsqu’une correspondance exacte de titre/artistes est connue. Pour un morceau inconnu, les mariés renseignent eux-mêmes ses années et éventuelles variantes particulières. Les variantes personnelles de l’artiste sont conservées si seul le titre change et que l’artiste reste identique.

Le serveur contrôle aussi ces changements pour éviter qu’un ancien navigateur conserve les anciennes réponses. Les identifiants de morceaux restent stables lors de la sauvegarde et du réordonnancement ; un conflit de version est refusé.

Il est impossible de promettre toutes les fautes imaginables sans accepter de mauvaises réponses. Les tests comprennent donc aussi des artistes incorrects, des noms courts, une mauvaise collaboration, des années erronées, des réponses vides et trop longues.

## Spotify au lancement

Une playlist dédiée, créée/modifiée dans Spotify, et son lien enregistré dans Conubia suffisent. Le lien est sauvegardé par mariage et visible par le DJ autorisé. Les paramètres de suivi sont retirés ; un lien vers un autre domaine ou vers un morceau ne remplace pas un lien de playlist.

Aucune API Spotify n’est nécessaire pour ce parcours manuel. Aucun morceau n’est téléchargé, généré ou incorporé par ces contrôles. Un lien valide ne démontre ni l’accès réel à une playlist privée ni sa concordance avec les réponses. Le couple et le DJ doivent vérifier les morceaux, les versions et l’ordre. Une modification faite uniquement dans Spotify ne synchronise pas Conubia.

## Ce qui reste à raccorder au jeu réel

Le simulateur et le contrôle serveur de préparation fonctionnent. Ils ne constituent pas encore une manche multijoueur : le contrôle serveur est réservé aux rôles mariés/coorganisateur/DJ, ne crée aucun score et indique explicitement `previewOnly`.

Avant ouverture : salle isolée par mariage ; DJ autorisé qui choisit le morceau courant ; invités identifiés ; réponses validées côté serveur contre le morceau de la manche ; limitation des réponses et du temps ; calcul unique des points ; masquage des réponses aux invités ; pause/reconnexion ; révocation du DJ et essais à plusieurs appareils. Les règles d’une manche commencée doivent être figées, même si les mariés modifient ensuite la sélection.

Les essais actuels utilisent des données et comptes fictifs, un stockage simulé et des interfaces locales. La réception réelle des e-mails, la disponibilité réelle de la playlist Spotify et la partie physique restent à valider.
