# Site du cabinet CGE SOLAM

Site vitrine du cabinet de géomètre-expert CGE SOLAM, en Côte d'Ivoire.

Le site tient dans `index.html` et ses images, sans installation ni compilation : ouvrez le fichier dans un navigateur pour le voir.

## Avant la mise en ligne

- Remplir les coordonnées dans l'objet `CAB`, au début du script en bas de `index.html`. Une valeur vide s'affiche « À compléter ». Le bouton WhatsApp apparaît dès que `whatsapp` est rempli, au format international (`+225…`).
- Ajouter le numéro d'inscription à l'Ordre dans `CAB.ordre` dès qu'il est connu. La ligne reste masquée tant qu'elle est vide.
- Faire confirmer par le cabinet le matériel et les textes.
- Faire valider `logo.svg`, redessiné d'après l'image du logo fournie (198 × 172 px), ou le remplacer par le fichier d'origine du graphiste. Le même dessin est intégré dans l'en-tête de `index.html`.
- Supprimer le bandeau jaune « Maquette » (`<div class="draft">`).

## Mise en ligne

Adresse prévue : `https://cgesolam.com`. Le domaine n'est pas encore acheté et rien n'est publié.

`index.html` (adresse canonique, aperçu de partage, données pour Google), `robots.txt` et `sitemap.xml` utilisent déjà cette adresse. Si le domaine change, la remplacer dans ces trois fichiers.

Une fois le domaine acheté, avec GitHub Pages :

1. Dans Settings > Pages, publier la branche `main`, dossier `/ (root)`.
2. Indiquer `cgesolam.com` comme domaine personnalisé.
3. Chez le vendeur du domaine, créer les enregistrements DNS que demande la documentation de GitHub Pages.
4. Cocher « Enforce HTTPS » quand le certificat est prêt.

## Crédits

- Photo aérienne d'accueil (`accueil.jpg`, `accueil-mobile.jpg`) : Pexels, sous la [licence Pexels](https://www.pexels.com/license/), qui permet l'usage commercial et la modification sans crédit obligatoire.
