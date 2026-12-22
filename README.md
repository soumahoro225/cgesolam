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

Adresse : `https://cge-solam.com`, domaine enregistré chez Cloudflare. Le site n'est pas encore publié. `index.html` (adresse canonique, aperçu de partage, données pour Google), `robots.txt` et `sitemap.xml` utilisent cette adresse.

1. Confirmer l'adresse e-mail du titulaire avec le lien envoyé après l'achat. Sans cela, Cloudflare suspend le domaine.
2. Dans les [réglages Pages du compte GitHub](https://github.com/settings/pages), cliquer sur « Add a domain », saisir `cge-solam.com`, puis créer dans Cloudflare l'enregistrement TXT que GitHub affiche et cliquer sur « Verify ».
3. Dans Cloudflare, ouvrir `cge-solam.com` > DNS > Records et créer ces enregistrements, en mode « DNS only » (nuage gris) :

   | Type | Nom | Contenu |
   | --- | --- | --- |
   | A | `@` | `185.199.108.153` |
   | A | `@` | `185.199.109.153` |
   | A | `@` | `185.199.110.153` |
   | A | `@` | `185.199.111.153` |
   | CNAME | `www` | `soumahoro225.github.io` |

4. Publier : dans les réglages du dépôt, Settings > Pages, choisir la branche `main`, dossier `/ (root)`, puis saisir `cge-solam.com` dans « Custom domain ».
5. Quand GitHub indique que le certificat est prêt (jusqu'à 24 heures), cocher « Enforce HTTPS ».

Ne créer les enregistrements de l'étape 3 qu'après la vérification de l'étape 2 : elle empêche un autre compte GitHub d'utiliser le domaine. Adresses IP d'après la [documentation de GitHub Pages](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).

## Crédits

- Photo aérienne d'accueil (`accueil.jpg`, `accueil-mobile.jpg`) : Pexels, sous la [licence Pexels](https://www.pexels.com/license/), qui permet l'usage commercial et la modification sans crédit obligatoire.
