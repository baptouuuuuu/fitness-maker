# Fitness Maker

Une application statique pour composer et suivre des séances à son rythme.

## Utilisation

- Parcourez les 708 exercices RepDB et filtrez par une ou plusieurs parties du corps (dos, abdos, fessiers, mollets, cuisses, bras, épaules et pectoraux), matériel ou favoris. Sans partie sélectionnée, elles sont toutes incluses. La recherche accepte les noms anglais, les muscles et des termes français courants comme « pompes », « tractions » ou « développé couché » ; les noms restent en anglais. Le tri par pertinence privilégie la variété et ne constitue pas un conseil médical.
- Dans la bibliothèque, filtrez par renforcement, étirement et/ou mobilité. Sans sélection, tous les types d'exercice sont affichés, y compris le cardio. Certains mouvements combinent étirement et mobilité.
- Ajoutez des exercices depuis la bibliothèque, réglez jusqu'à 999 séries et les temps d'effort et de repos dans « Ma séance » avec les boutons +/− ou les champs, puis donnez un nom à la séance lors de son enregistrement. Le bouton « Remplacer cet exercice » ouvre la bibliothèque et conserve ses réglages ; l'opération peut être annulée.
- Activez « Alterner les exercices » pour effectuer une série de chaque bloc dans l'ordre, puis recommencer jusqu'à épuisement des séries de chacun. Les chronos libres participent aussi à l'alternance ; chaque série conserve son repos, sauf la dernière de la séance. La durée totale peut donc changer. Le réglage est conservé dans les séances enregistrées, les exports JSON et les séances en cours. Pendant une alternance, « Passer à la série suivante » passe directement à la prochaine série.
- Enregistrer une séance sous un nouveau nom crée une copie sans remplacer l'originale ; conserver son nom met à jour la séance ouverte. Un nom déjà utilisé par une autre séance est refusé. Dans « Mes séances », utilisez « Renommer » pour changer le nom sans modifier les blocs.
- « Chrono libre » ajoute un bloc sans exercice, avec 8 séries de 20 secondes d'effort et 10 secondes de repos par défaut. Réglez ces valeurs pour une séance d'intervalles seule ou combinez ce bloc avec des exercices. Comme pour les exercices, il n'y a pas de repos après la dernière série de la séance.
- Dans la bibliothèque, générez un brouillon de 5 à 120 minutes, repos compris, à partir des filtres affichés, y compris les favoris lorsqu'ils sont activés. Sélectionnez le matériel disponible : un exercice ne correspond que si tout son matériel obligatoire est disponible. Les exercices sans matériel sont toujours inclus ; sans sélection, ils sont les seuls affichés. Par défaut, seul le tapis est sélectionné ; il est facultatif pour les exercices au sol. Les filtres « Barres de musculation » (barre droite, EZ et trap) et « Barres de traction et dips » sont distincts. « Machines » regroupe les autres équipements de salle. La génération remplace le brouillon après confirmation et ouvre « Ma séance » pour le modifier ; vérifiez le matériel et adaptez la séance à votre niveau.
- « Remplacement automatique » choisit un exercice absent de la séance, en conservant les séries et les temps. Pour une séance générée, il respecte les filtres utilisés lors de sa génération ; sinon, il choisit dans tout le catalogue : vérifiez le matériel nécessaire. Si aucun autre exercice ne convient, la séance reste inchangée. Les filtres de génération sont conservés dans le brouillon, les séances enregistrées et les exports JSON.
- Activez « x2 » pour effectuer deux fois le même effort, sans repos entre les deux côtés. Un compte à rebours vocal précède le changement de côté, annoncé à voix haute. Le réglage est disponible pour les exercices et les chronos libres, et activé par défaut pour les mouvements unilatéraux détectés approximativement. Les anciennes séances avec deux durées utilisent désormais la durée du premier côté pour les deux. Les étapes déjà planifiées d'une séance en cours restent inchangées jusqu'à leur modification ou au redémarrage.
- Une préparation de 3 secondes avec compte à rebours vocal précède le premier exercice, qui est annoncé. Pendant chaque pause, l'exercice suivant est annoncé et affiché en grand avec son image ; l'exercice terminé apparaît en petit. Un compte à rebours vocal de 3 secondes termine chaque effort et chaque repos, sans remplacer le temps affiché ; il est inclus dans la durée de l'étape en cours. La préparation initiale s'ajoute à la durée totale.
- Lancez le chronomètre : la séance s'affiche sur un écran dédié, avec les blocs suivants défilant horizontalement. Les icônes permettent de mettre en pause ou reprendre, passer l'étape ou passer à la série suivante ; tout l'écran tient dans la fenêtre sans défilement vertical. La synthèse vocale française dépend du navigateur et peut être désactivée. Le minuteur utilise l'heure réelle même si l'onglet est en arrière-plan ; les annonces intermédiaires ne sont pas garanties si le navigateur suspend l'onglet.
- Pendant la séance, retrouvez les illustrations et le compteur de séries de l'exercice en cours, les exercices suivants et une barre de progression calculée sur la durée totale, repos compris. Le nom ou la vignette d'un exercice ouvre sa fiche sans interrompre le chronomètre. Pendant le repos, l'image de l'exercice à venir est légèrement grisée. Dans toute l'application, les positions de départ et de fin alternent lorsqu'elles sont disponibles ; si les animations réduites sont demandées, seule la première position est affichée.
- Dans la fiche d'exercice, les instructions sont affichées en anglais.
- Exportez le brouillon depuis « Ma séance » ou une séance enregistrée depuis « Mes séances » au format JSON. Importez ce fichier dans « Mes séances » sur un autre appareil : une nouvelle copie est créée sans remplacer vos séances existantes. Le fichier contient le nom, les paramètres des blocs (un chrono libre a un `exerciseId` nul) et les éventuels filtres de génération, pas les favoris ; les exercices doivent exister dans le catalogue de l'application.
- Les séances, le brouillon, les favoris et la progression d'une séance en cours sont stockés uniquement dans le navigateur, sans synchronisation ni sauvegarde en ligne. La fermeture avec × met la séance en pause. Depuis « Ma séance », la progression peut être ouverte, reprise, redémarrée ou supprimée indépendamment du brouillon ; démarrer une nouvelle séance la remplace. Après un rechargement, une séance qui tournait en arrière-plan continue selon le temps écoulé ; les annonces sonores ne sont pas garanties lorsque l'application est fermée ou suspendue. Effacer les données du navigateur les supprime.
- Dans « Suivi », chaque exercice peut être enregistré en répétitions ou en secondes avec un poids facultatif. L'unité est proposée selon le nom de l'exercice et reste modifiable ; pour les exercices en secondes, la durée d'effort est préremplie depuis une séance. Les anciennes données restent en répétitions et ne sont pas converties automatiquement. Les graphiques partent de zéro et séparent les historiques exprimés dans des unités différentes.
- Dans « Suivi », alternez entre la liste détaillée et le calendrier mensuel : sélectionnez un jour pour afficher et modifier toutes ses séances. Le widget présente les graphiques des cinq exercices les plus pratiqués, classés selon le nombre de séances contenant au moins une série ; les répétitions et les secondes sont affichées séparément.
- Les séances et brouillons créés avant le changement de catalogue restent accessibles avec leurs exercices d'origine ; les anciens favoris restent stockés, mais ne figurent plus dans la bibliothèque RepDB.
- Les anciens objectifs de répétitions restent conservés dans les séances et exports existants, mais ne sont plus affichés ni utilisés.

- Pendant une séance en cours, ajustez l'effort, le repos et « x2 » du bloc actif ; pendant le repos, ces réglages sont disponibles pour le bloc terminé et pour le prochain bloc. Les modifications s'appliquent aux étapes suivantes sans interrompre le chrono en cours ; les deux côtés d'une même série conservent la même durée. Elles sont conservées avec la progression, sans modifier la séance enregistrée ou le brouillon.

Adaptez l'effort à vos capacités, arrêtez en cas de douleur et demandez conseil à un professionnel de santé si nécessaire.

## Démarrage local

Avec Node.js 22 ou plus récent :

```sh
python3 -m http.server 8000
```

Ouvrir http://localhost:8000. Pour les tests : `npm test`. Aucune dépendance npm n'est nécessaire.

## Publication GitHub Pages

Après fusion sur `main`, le workflow `.github/workflows/pages.yml` exécute les tests et déploie le site via GitHub Actions. Dans **Settings → Pages**, sélectionner **GitHub Actions** comme source. Une première activation peut nécessiter les droits d'administration du dépôt.

Le dépôt est privé : GitHub Pages pour les dépôts privés dépend de l'offre GitHub et des réglages de l'organisation. La visibilité du dépôt ne garantit pas celle du site : vérifier les paramètres et les conditions de publication avant d'activer Pages. Si Pages n'est pas disponible pour ce dépôt, adapter l'offre ou choisir un hébergement adapté.

## Données et images

Exercise data by [RepDB (repdb.co)](https://repdb.co). Le catalogue et les images fixes proviennent de [RepDB/exercise-dataset](https://github.com/RepDB/exercise-dataset), révision `f12da458a90f353a86c953f204304d5a8bd98275`, sous la [licence gratuite RepDB](https://github.com/RepDB/exercise-dataset/blob/f12da458a90f353a86c953f204304d5a8bd98275/LICENSE-DATA.md). Elle autorise l'utilisation dans une application avec attribution, mais interdit notamment la redistribution sous forme de jeu de données. Les illustrations sont chargées depuis GitHub et nécessitent une connexion Internet. Pour actualiser le catalogue, télécharger `exercises.json` de la révision choisie, exécuter `node generate-data.mjs chemin/vers/exercises.json` et actualiser la révision des images dans `exercises.js`.

Les anciennes séances conservent leurs données issues de [hasaneyldrm/exercises-dataset](https://github.com/hasaneyldrm/exercises-dataset) sous licence MIT ; voir [LICENSE-DATA](LICENSE-DATA). Elles ne chargent pas d'images Gym visual.

Les animations premium de RepDB ne sont pas incluses dans la licence gratuite.
