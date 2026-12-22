# Site du cabinet CGE SOLAM

Site vitrine du cabinet de géomètre-expert CGE SOLAM, en Côte d'Ivoire.

Le site tient dans `index.html` et ses images, sans installation ni compilation : ouvrez le fichier dans un navigateur pour le voir.

## Points à compléter

- Remplir les coordonnées dans l'objet `CAB`, au début du script en bas de `index.html`. Une valeur vide s'affiche « À compléter ». Le bouton WhatsApp apparaît dès que `whatsapp` est rempli, au format international (`+225…`).
- Ajouter le numéro d'inscription à l'Ordre dans `CAB.ordre` dès qu'il est connu. La ligne reste masquée tant qu'elle est vide.
- Partie matériel : ajouter le niveau et le drone si le cabinet confirme les utiliser, et la photo de la station totale.
- Faire valider `logo.svg`, redessiné d'après l'image du logo fournie (198 × 172 px), ou le remplacer par le fichier d'origine du graphiste. Le même dessin est intégré dans l'en-tête de `index.html`.
- Ajouter l'adresse précise du siège de Bingerville Akandjé, dans la partie « Siège social », dans `CAB.adresse2` et dans les données pour Google.

## Mise en ligne

Le site est en ligne sur <https://cge-solam.com> depuis le 22 décembre 2026. GitHub Pages publie la branche `main` : chaque modification envoyée sur `main` apparaît sur le site en quelques minutes.

- **Domaine** : `cge-solam.com`, enregistré chez Cloudflare et vérifié dans les réglages Pages du compte GitHub. Le renouveler avant son expiration. Garder l'enregistrement TXT `_github-pages-challenge-soumahoro225` et le fichier `CNAME`.
- **DNS** (Cloudflare, en mode « DNS only ») :

  | Type | Nom | Contenu |
  | --- | --- | --- |
  | A | `@` | `185.199.108.153` |
  | A | `@` | `185.199.109.153` |
  | A | `@` | `185.199.110.153` |
  | A | `@` | `185.199.111.153` |
  | CNAME | `www` | `soumahoro225.github.io` |

- **HTTPS** : imposé dans Settings > Pages.

En cas de changement de domaine, adapter `index.html` (adresse canonique, aperçu de partage, données pour Google), `robots.txt`, `sitemap.xml` et `CNAME`.

## Crédits

- Photo aérienne d'accueil (`accueil.jpg`, `accueil-mobile.jpg`) : Pexels, sous la [licence Pexels](https://www.pexels.com/license/), qui permet l'usage commercial et la modification sans crédit obligatoire.
- Carte des projets en cours : contours [geoBoundaries](https://www.geoboundaries.org/), d'après OCHA Côte d'Ivoire et la Banque mondiale (2016), sous licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr), simplifiés pour le web. Position des localités : [GeoNames](https://www.geonames.org/), sous licence CC BY 4.0.
- Logos des clients (`client-*.png`) : repris tels quels des sites officiels de la DGI, du ministère de l'Agriculture et du ministère de l'Urbanisme. Ils appartiennent à ces administrations.
