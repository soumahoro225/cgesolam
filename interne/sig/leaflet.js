/* Chargement de Leaflet, à la première carte ouverte seulement */
let attente = null;
export function leaflet() {
  if (attente) return attente;
  attente = new Promise((ok, ko) => {
    const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = new URL('../vendor/leaflet/leaflet.css', import.meta.url).href; document.head.appendChild(c);
    const s = document.createElement('script'); s.src = new URL('../vendor/leaflet/leaflet.js', import.meta.url).href; s.onload = () => ok(window.L);
    s.onerror = () => { attente = null; ko(new Error('carte indisponible (pas de réseau ?)')); }; document.head.appendChild(s);
  });
  return attente;
}
export const fonds = L => ({
  Plan: L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 20, maxNativeZoom: 19, attribution: '&copy; OpenStreetMap' }),
  Satellite: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 20, maxNativeZoom: 19, attribution: 'Imagerie &copy; Esri, Maxar, Earthstar Geographics' })
});
