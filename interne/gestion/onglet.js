/* CGE SOLAM · outils des onglets qui rechargent leurs données à chaque ouverture */
export const visible = k => !document.getElementById('sub-' + k).classList.contains('hide');
export const aller = k => { const b = document.querySelector('.subtabs [data-sub="' + k + '"]'); if (b) b.click(); };
// Lance f quand l'onglet s'ouvre, et quand les données communes changent pendant qu'il est ouvert
export function aLOuverture(k, f) {
  const go = () => { if (window.gpG && visible(k)) f(); };
  document.querySelector('.subtabs [data-sub="' + k + '"]').addEventListener('click', go);
  addEventListener('gp-data', go); go();
}
// Lit une table entière : la base ne rend que 1 000 lignes à la fois, et un total calculé sur une partie serait faux
export async function tout(table, tri = 'id') {
  const rows = [];
  for (let de = 0; ; de += 1000) {
    const r = await window.gpSB.from(table).select('*').order(tri).range(de, de + 999);
    if (r.error) throw Object.assign(new Error(r.error.message), { code: r.error.code, table });
    rows.push(...r.data); if (r.data.length < 1000) return rows;
  }
}
// Lignes de tableau qui ouvrent une affaire
export function brancherAffaires(el) {
  el.querySelectorAll('.dRow').forEach(tr => { const go = () => window.gpG.openDossier(+tr.dataset.id); tr.addEventListener('click', go); tr.addEventListener('keydown', e => { if (e.key === 'Enter') go(); }); });
}
