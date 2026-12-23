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
  var def = { gest: 'aff', topo: 'audit', fon: 'dt', sig: 'ecad' };
  function show(g, k) {
    document.querySelectorAll('.subtabs button[data-grp="' + g + '"]').forEach(function (x) { x.setAttribute('aria-selected', x.dataset.sub === k ? 'true' : 'false'); });
    document.querySelectorAll('.subpanel.' + g).forEach(function (p) { p.classList.toggle('hide', p.id !== 'sub-' + k); });
    try { localStorage.setItem('cge_sub_' + g, k); } catch (e) {}
    if ((g === 'fon' && k === 'dt') || g === 'sig') dispatchEvent(new Event('resize'));
  }
  document.querySelectorAll('.subtabs button[data-grp]').forEach(function (x) { x.addEventListener('click', function () { show(x.dataset.grp, x.dataset.sub); }); });
  Object.keys(def).forEach(function (g) { var k = def[g]; try { k = localStorage.getItem('cge_sub_' + g) || k; } catch (e) {} if (!document.getElementById('sub-' + k) || document.body.classList.contains('sans-' + k)) k = def[g]; show(g, k); });
})();
