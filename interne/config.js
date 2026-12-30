/* CGE SOLAM · réglages de l'espace interne */
// L'espace ne s'affiche pas dans la page d'un autre site (piège au clic).
if (window.top !== window.self) {
  var memeSite = false; try { memeSite = window.top.location.origin === window.location.origin; } catch (e) {}
  if (!memeSite) { document.documentElement.style.display = 'none'; throw new Error('Affichage refusé dans un autre site.'); }
}
window.CGE_CONFIG = {
  // Base du cabinet (Supabase). Vide : l'espace s'ouvre en mode essai, avec des données fictives gardées dans le navigateur.
  // Mettez ici l'adresse du projet et sa clé « publishable », jamais une clé secrète.
  base: { url: 'https://dsbzcvdiuqtzxedladks.supabase.co', cle: 'sb_publishable_v4db24o0AyO5ewzqQxTo8Q_OteWmr6J' },
  cabinet: {
    nom: 'CGE SOLAM',
    activite: 'Cabinet de géomètre-expert agréé',
    ville: 'Bingerville',
    adresse: 'Bingerville Akandjé, et Bondoukou, Quartier Commerce',
    telephone: '+225 07 09 57 28 29',
    email: 'cgesolam@gmail.com',
    // Signataire des offres techniques. Numéro d'Ordre, date de création et forme : dans la base, jamais ici, car ce fichier est copié dans un dépôt public.
    expert: 'Soumahoro Lamine'
  },
  // Adresse publique de la page de vérification des dossiers techniques, imprimée dans leur QR code, par exemple 'https://…/verif/?c='.
  // Vide : la page verif/ placée à côté de cet espace. À fixer avant d'imprimer un vrai dossier, car un QR code ne se corrige plus.
  verification: 'https://cge-solam.com/interne/verif/?c=',
  // Suffixe proposé à la création d'un compte, par exemple 'cge-solam.com'. Vide : aucune proposition.
  domaineEmail: '',
  // Modules facultatifs : false pour les masquer.
  modules: { location: true, impressions: true, achats: true, comptabilite: true }
};
(function () {
  var m = window.CGE_CONFIG.modules, code = { location: 'loc', impressions: 'imp', achats: 'ach', comptabilite: 'compta' };
  Object.keys(code).forEach(function (k) { if (!m[k]) document.body.classList.add('sans-' + code[k]); });
})();
