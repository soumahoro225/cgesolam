/* CGE SOLAM · Préremplit les outils métier avec l'identité du cabinet (config.js) et prépare le code QR de l'application de levé. */
import { matrice, png } from './dt/dt-trace.js?v=622f98a591';
const cab = window.CGE_CONFIG.cabinet, $ = id => document.getElementById(id);
const valeurs = Object.assign({ adresseTel: cab.adresse + ' - Tél : ' + cab.telephone }, cab);
document.querySelectorAll('[data-cabinet]').forEach(i => { if (!i.value) i.value = valeurs[i.dataset.cabinet] || ''; });

if (window.CGE_CONFIG.base.url) {
  const img = await png(await matrice(new URL('leve/', location.href).href));
  $('leveQr').innerHTML = '<img src="' + img.dataUrl + '" alt="" style="width:100%">';
} else {
  $('leveQr').removeAttribute('role');
  $('leveQr').innerHTML = '<p class="muted" style="font-size:13px;padding:50px 14px">Le code QR s’affichera ici quand l’espace sera en ligne.</p>';
}
