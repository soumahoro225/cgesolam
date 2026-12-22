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

Une fois le domaine acheté chez Cloudflare (Domain Registration > Register domains), avec le site hébergé par GitHub Pages :

1. Confirmer l'adresse e-mail du titulaire avec le lien envoyé après l'achat. Sans cela, Cloudflare suspend le domaine.
2. Sur GitHub, dans les réglages du compte, Settings > Pages, vérifier le domaine `cgesolam.com` : GitHub donne un enregistrement TXT à créer dans Cloudflare.
3. Dans les réglages du dépôt, Settings > Pages, publier la branche `main`, dossier `/ (root)`, puis saisir `cgesolam.com` dans « Custom domain ». Le faire avant l'étape 4.
4. Dans Cloudflare, ouvrir `cgesolam.com` > DNS > Records et créer ces enregistrements, en mode « DNS only » (nuage gris) :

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
