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

Le nom de domaine reste à choisir et rien n'est publié. Dans les étapes ci-dessous, `DOMAINE` désigne le nom retenu.

Une fois le domaine connu, ajouter dans `index.html` l'adresse canonique, `og:url` et `og:image` (image de partage `partage.jpg`, avec l'adresse complète), puis créer `sitemap.xml` et l'indiquer dans `robots.txt`.

Une fois le domaine acheté chez Cloudflare (Domain Registration > Register domains), avec le site hébergé par GitHub Pages :

1. Confirmer l'adresse e-mail du titulaire avec le lien envoyé après l'achat. Sans cela, Cloudflare suspend le domaine.
2. Sur GitHub, dans les réglages du compte, Settings > Pages, vérifier le domaine `DOMAINE` : GitHub donne un enregistrement TXT à créer dans Cloudflare.
3. Dans les réglages du dépôt, Settings > Pages, publier la branche `main`, dossier `/ (root)`, puis saisir `DOMAINE` dans « Custom domain ». Le faire avant l'étape 4.
4. Dans Cloudflare, ouvrir `DOMAINE` > DNS > Records et créer ces enregistrements, en mode « DNS only » (nuage gris) :

   | Type | Nom | Contenu |
   | --- | --- | --- |
   | A | `@` | `185.199.108.153` |
   | A | `@` | `185.199.109.153` |
   | A | `@` | `185.199.110.153` |
   | A | `@` | `185.199.111.153` |
   | CNAME | `www` | `soumahoro225.github.io` |

5. Quand GitHub indique que le certificat est prêt (jusqu'à 24 heures), cocher « Enforce HTTPS ».

Adresses IP d'après la [documentation de GitHub Pages](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site), à revérifier le jour de la mise en ligne.

## Crédits

- Photo aérienne d'accueil (`accueil.jpg`, `accueil-mobile.jpg`) : Pexels, sous la [licence Pexels](https://www.pexels.com/license/), qui permet l'usage commercial et la modification sans crédit obligatoire.
