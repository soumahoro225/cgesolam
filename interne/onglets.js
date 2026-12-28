/* CGE SOLAM · onglets et sous-onglets de l'espace interne */
{
  const tabs = document.querySelectorAll('.tabs a'), names = ['dossiers', 'topographie', 'foncier', 'sig', 'photogrammetrie', 'copropriete'];
  function show() {
    const cl = document.body.classList, ok = cl.contains('dossiers-seul') ? ['dossiers'] : cl.contains('sans-dossiers') ? names.slice(1) : names, h = location.hash.replace('#', ''), cur = ok.includes(h) ? h : ok[0];
    tabs.forEach(a => a.setAttribute('aria-selected', a.dataset.tab === cur ? 'true' : 'false'));
    names.forEach(n => document.getElementById('panel-' + n).classList.toggle('hide', n !== cur));
    const act = document.querySelector('.tabs a[aria-selected=true]'); if (act) act.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  addEventListener('hashchange', show); addEventListener('gp-acces', show); show();
}
(function () {
  var def = { gest: 'acc', topo: 'audit', fon: 'dt', sig: 'ecad' };
  // Gestion : les onglets sont rangés en familles. Seules celles qui ont un onglet ouvert à ce compte s'affichent.
  var fams = document.querySelectorAll('#familles button'), rangs = document.querySelectorAll('[data-famille]');
  function ouverts(f) { return [].filter.call(document.querySelectorAll('[data-famille="' + f + '"] button'), function (x) { return getComputedStyle(x).display !== 'none'; }); }
  function famille(k) {
    rangs.forEach(function (r) {
      var ici = !!r.querySelector('[data-sub="' + k + '"]'); r.classList.toggle('hide', !ici);
      fams.forEach(function (x) { if (x.dataset.fam === r.dataset.famille) x.setAttribute('aria-selected', ici ? 'true' : 'false'); });
    });
  }
  function droits() {
    var n = 0; fams.forEach(function (x) { var o = ouverts(x.dataset.fam).length > 0; x.classList.toggle('hide', !o); if (o) n++; });
    document.getElementById('familles').classList.toggle('hide', n < 2);
  }
  fams.forEach(function (x) { x.addEventListener('click', function () { var o = ouverts(x.dataset.fam); if (x.getAttribute('aria-selected') !== 'true' && o.length) o[0].click(); }); });
  new MutationObserver(droits).observe(document.body, { attributes: true, attributeFilter: ['class'] }); droits();
  function show(g, k) {
    document.querySelectorAll('.subtabs button[data-grp="' + g + '"]').forEach(function (x) { x.setAttribute('aria-selected', x.dataset.sub === k ? 'true' : 'false'); });
    if (g === 'gest') famille(k);
    document.querySelectorAll('.subpanel.' + g).forEach(function (p) { p.classList.toggle('hide', p.id !== 'sub-' + k); });
    try { localStorage.setItem('cge_sub_' + g, k); } catch (e) {}
    if ((g === 'fon' && k === 'dt') || g === 'sig') dispatchEvent(new Event('resize'));
  }
  document.querySelectorAll('.subtabs button[data-grp]').forEach(function (x) { x.addEventListener('click', function () { show(x.dataset.grp, x.dataset.sub); }); });
  // Gestion s'ouvre sur le tableau de bord ; un simple rechargement de la page garde l'onglet en cours.
  var ouvert = false; try { ouvert = !!sessionStorage.getItem('cge_ouvert'); } catch (e) {}
  Object.keys(def).forEach(function (g) { var k = def[g]; if (g !== 'gest' || ouvert) try { k = localStorage.getItem('cge_sub_' + g) || k; } catch (e) {} if (!document.getElementById('sub-' + k) || document.body.classList.contains('sans-' + k)) k = def[g]; show(g, k); });
})();
