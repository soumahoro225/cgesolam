/* CGE SOLAM · offre technique au format Word, dans l'ordre et la présentation de l'ancien dossier du cabinet */
import { MISSIONS, SERVICES, planning } from './offre-textes.js?v=8f93b8167f';

const LARG = 9638; // largeur utile en twips : A4, marges de 2 cm
const BLEU = '0A4180', PALE = 'E6F0F8', ORANGE = 'B84A10';
const x = s => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Le texte entre crochets est surligné : c'est ce qui reste à compléter.
function run(t, o = {}) {
  return String(t == null ? '' : t).split(/(\[[^\]]*\])/).filter(Boolean).map(m => '<w:r><w:rPr>' + (o.b ? '<w:b/>' : '') + (o.i ? '<w:i/>' : '') + (o.c ? '<w:color w:val="' + o.c + '"/>' : '') + (o.t ? '<w:sz w:val="' + o.t * 2 + '"/><w:szCs w:val="' + o.t * 2 + '"/>' : '') + (m[0] === '[' ? '<w:highlight w:val="yellow"/>' : '') + '</w:rPr>' + m.split('\n').map((l, i) => (i ? '<w:br/>' : '') + '<w:t xml:space="preserve">' + x(l) + '</w:t>').join('') + '</w:r>').join('');
}
const p = (t, o = {}) => '<w:p><w:pPr>' + (o.s ? '<w:pStyle w:val="' + o.s + '"/>' : '') + (o.kn ? '<w:keepNext/>' : '') + (o.saut ? '<w:pageBreakBefore/>' : '') + (o.num ? '<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>' : '') + (o.av != null || o.ap != null ? '<w:spacing w:before="' + (o.av || 0) + '" w:after="' + (o.ap == null ? 120 : o.ap) + '"/>' : '') + (o.al ? '<w:jc w:val="' + o.al + '"/>' : '') + '</w:pPr>' + (Array.isArray(t) ? t.join('') : run(t, o)) + '</w:p>';
const puce = t => p(t, { num: 1, ap: 40 });
const bord = (c, n = 4) => ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(k => '<w:' + k + ' w:val="single" w:sz="' + n + '" w:space="0" w:color="' + c + '"/>').join('');
function cel(contenu, l, o = {}) {
  return '<w:tc><w:tcPr><w:tcW w:w="' + l + '" w:type="dxa"/>' + (o.span ? '<w:gridSpan w:val="' + o.span + '"/>' : '') + (o.fond ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.fond + '"/>' : '') + '<w:vAlign w:val="' + (o.haut ? 'top' : 'center') + '"/></w:tcPr>' + (o.brut ? contenu : p(contenu, { ap: 0, t: 10, ...o })) + '</w:tc>';
}
const ligne = (cs, o = {}) => '<w:tr><w:trPr>' + '<w:cantSplit/>' + (o.tete ? '<w:tblHeader/>' : '') + '</w:trPr>' + cs.join('') + '</w:tr>';
const tableau = (cols, lignes) => '<w:tbl><w:tblPr><w:tblW w:w="' + cols.reduce((a, b) => a + b, 0) + '" w:type="dxa"/><w:tblBorders>' + bord('8FA3B5') + '</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="50" w:type="dxa"/><w:left w:w="90" w:type="dxa"/><w:bottom w:w="50" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + cols.map(c => '<w:gridCol w:w="' + c + '"/>').join('') + '</w:tblGrid>' + lignes.join('') + '</w:tbl>' + p('', { ap: 80 });
const tete = (cols, noms) => ligne(noms.map((n, i) => cel(n, cols[i], { b: 1, fond: PALE, al: 'center' })), { tete: 1 });
// Titre encadré, comme les intercalaires de l'ancien dossier
const partie = t => p(t, { s: 'Heading1' });
const aFaire = (v, quoi) => v ? String(v) : '[À compléter : ' + quoi + ']';
const francs = v => v == null || v === '' ? '' : /^\d+$/.test(String(v)) ? String(v).replace(/\B(?=(\d{3})+$)/g, '\u00a0') : String(v);

function fiche(r) {
  const d = r.donnees || {}, a = 5600, b = LARG - a, et = (l, v, o) => [run(l + ' : ', { t: 10 }), run(v || '—', { t: 10, b: 1, ...o })];
  // Les lignes se suivent sur la même page : une fiche n'est pas coupée en deux.
  return tableau([a, b], [
    ligne([cel(et('Nom de la mission', r.titre), a, { haut: 1, fond: PALE }), cel(et('Valeur du contrat (FCFA)', francs(d.montant)), b, { haut: 1, fond: PALE })]),
    ligne([cel(et('Lieu', d.lieu), a, { haut: 1 }), cel(et('Durée de la mission', d.duree), b, { haut: 1 })]),
    ligne([cel(et('Autorité contractante', d.client), a, { haut: 1 }), cel(et('Personnel mobilisé', d.effectif), b, { haut: 1 })]),
    ligne([cel(et('Adresse', d.adresse), a, { haut: 1 }), cel(et('Contact', d.contact), b, { haut: 1 })]),
    ligne([cel(et('Démarrage', d.debut), a, { haut: 1 }), cel(et('Achèvement', d.fin), b, { haut: 1 })]),
    ligne([cel(et('Partenaires', d.partenaires), a, { haut: 1 }), cel(et('Équipe', d.equipe, { b: 0 }), b, { haut: 1 })]),
    ligne([cel(p([run('Description du projet : ', { t: 10, b: 1 }), run(d.description || '—', { t: 10 })], { ap: 60 }) + p('Services effectivement rendus :', { t: 10, b: 1, ap: 20 }) + (String(d.services || '').split('\n').map(s => s.trim()).filter(Boolean).map(s => p(s, { num: 1, ap: 0, t: 10 })).join('') || p('—', { ap: 0 })), LARG, { span: 2, brut: 1 })])
  ].map((l, i, t) => i < t.length - 1 ? l.replaceAll('<w:pPr>', '<w:pPr><w:keepNext/>') : l));
}

/* o : appel d'offres ; c : cabinet ; d : { mission, semaines, chiffre, effectif, personnes, materiel, references:{specifiques, generales}, images:{admin, attestations, cv}, joindre } ; logo : PNG */
export async function construire(JSZip, { o, c, d, logo, date }) {
  const medias = []; let nid = 0;
  const image = (im, l, h, nom) => {
    const k = Math.min(l / im.l, h / im.h), cx = Math.round(im.l * k * 360000), cy = Math.round(im.h * k * 360000), n = ++nid;
    let i = medias.indexOf(im); if (i < 0) i = medias.push(im) - 1;
    return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + n + '" name="Image ' + n + '" descr="' + x(nom) + '"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="' + n + '" name="Image ' + n + '"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIm' + i + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  };
  const scans = (l, vide) => l.length ? l.map((im, i) => p([image(im, 16.5, 22, im.nom)], { al: 'center', ap: 0, saut: i > 0 })).join('') : p(vide);
  const m = MISSIONS[d.mission], pl = planning(m.etapes, d.semaines), B = [];

  // ----- couverture -----
  B.push(p([image(logo, 5, 4.6, 'Logo ' + c.nom)], { al: 'center', av: 600, ap: 240 }), p(c.nom, { al: 'center', b: 1, t: 22, c: BLEU, ap: 40 }), p(c.activite, { al: 'center', t: 12, ap: 900 }),
    p('OFFRE TECHNIQUE', { al: 'center', b: 1, t: 30, c: ORANGE, ap: 400 }), p(o.objet, { al: 'center', b: 1, t: 16, ap: 500 }),
    p([run('Maître d’ouvrage : ', { t: 12 }), run(o.organisme, { t: 12, b: 1 })], { al: 'center' }), p([run('Référence de l’avis : ', { t: 12 }), run(aFaire(o.reference, 'référence de l’avis'), { t: 12, b: 1 })], { al: 'center' }),
    ...(o.echeance ? [p([run('Date limite de dépôt : ', { t: 12 }), run(date(o.echeance), { t: 12, b: 1 })], { al: 'center' })] : []),
    p([c.adresse, 'Tél. ' + c.telephone, c.email].filter(Boolean).join('\n'), { al: 'center', av: 1500, t: 10 }));

  // ----- sommaire -----
  B.push(p('SOMMAIRE', { saut: 1, al: 'center', b: 1, t: 18, c: BLEU, ap: 300 }), ...['Lettre de motivation', 'Documents administratifs', 'Présentation du cabinet', 'Personnel', 'Matériel', 'Expériences', 'Attestations de bonne exécution', 'Conception et méthodologie', 'Plan de travail'].map((t, i) => p((i + 1) + '.  ' + t, { t: 13, ap: 140 })));

  // ----- lettre -----
  B.push(partie('Lettre de motivation'), p('[Ville], le [date]', { al: 'right', ap: 300 }), p('À l’attention de : ' + o.organisme, { b: 1 }), p([run('Objet : ', { b: 1 }), run('offre technique pour « ' + o.objet + ' »' + (o.reference ? ', avis ' + o.reference : ''))], { ap: 240 }),
    p('Madame, Monsieur,'), p('Nous avons étudié avec attention votre dossier d’appel d’offres et nous avons l’honneur de vous présenter notre offre technique.'),
    p(c.nom + ' est un cabinet de géomètre-expert' + (c.ordre ? ' inscrit au tableau de l’Ordre des géomètres-experts sous le n° ' + c.ordre : '') + '. Pour cette mission, nous proposons ' + (d.personnes.length ? 'une équipe de ' + d.personnes.length + ' personne' + (d.personnes.length > 1 ? 's' : '') : 'une équipe') + ', les moyens matériels décrits dans ce dossier et une méthode de travail adaptée à votre besoin.'),
    p('[À compléter : ce qui rend le cabinet bien placé pour ce dossier, par exemple une mission semblable ou une bonne connaissance de la zone.]'), p('Nous restons à votre disposition pour toute précision et vous prions d’agréer, Madame, Monsieur, l’expression de nos salutations distinguées.', { ap: 500 }),
    p((c.expert || '[Nom du signataire]') + '\nGéomètre-expert', { al: 'right', b: 1 }), p('[Signature et cachet]', { al: 'right' }));

  // ----- documents administratifs -----
  B.push(partie('Documents administratifs'), scans(d.images.admin, '[À joindre : registre du commerce, déclaration fiscale d’existence, attestation de régularité fiscale en cours de validité, attestation CNPS, et les autres pièces demandées par le dossier.]'));

  // ----- cabinet -----
  const k = [3200, LARG - 3200], id = [['Raison sociale', [c.nom, c.forme].filter(Boolean).join(' / ')], ['Date de création', aFaire(c.creation && date(c.creation), 'date de création')], ['Inscription à l’Ordre', aFaire(c.ordre && 'n° ' + c.ordre, 'numéro')], ['Géomètre-expert', aFaire(c.expert, 'nom')], ['Adresse', c.adresse], ['Téléphone', c.telephone], ['E-mail', c.email], ['Chiffre d’affaires', aFaire(d.chiffre, 'trois derniers exercices')], ['Effectif', aFaire(d.effectif, 'effectif actuel')]];
  B.push(partie('Présentation du cabinet'), p('Le cabinet', { s: 'Heading2' }), p(c.nom + ' accompagne les administrations, les entreprises et les particuliers dans leurs projets fonciers et d’aménagement. Ses principaux domaines sont :'), ...SERVICES.map(s => p([run(s[0] + ' : ', { b: 1 }), run(s[1] + '.')], { num: 1, ap: 40 })),
    p('', { ap: 60 }), tableau(k, id.map(l => ligne([cel(l[0], k[0], { b: 1, fond: PALE }), cel(l[1], k[1])]))),
    p('Nos atouts pour cette mission', { s: 'Heading2' }), p(m.contexte + ' Le cabinet y répond par une équipe encadrée par un géomètre-expert agréé, un matériel adapté et un contrôle interne avant chaque remise.'), p('[À compléter : atouts propres à ce dossier.]'));

  // ----- personnel -----
  const cp = [2600, 2150, 2250, 1238, 1400];
  B.push(partie('Personnel'), tableau(cp, [tete(cp, ['Nom et prénoms', 'Fonction', 'Diplôme', 'Nationalité', 'Années d’expérience']), ...(d.personnes.length ? d.personnes : [{ titre: '', donnees: {} }]).map(r => ligne([cel(aFaire(r.titre, 'nom'), cp[0], { b: 1 }), cel(aFaire(r.donnees.fonction, 'fonction'), cp[1]), cel(aFaire(r.donnees.diplome, 'diplôme'), cp[2]), cel(aFaire(r.donnees.nationalite, 'nationalité'), cp[3], { al: 'center' }), cel(aFaire(r.donnees.experience, 'années'), cp[4], { al: 'center' })]))]));
  if (d.joindre.length) B.push(p('[CV à joindre : ' + d.joindre.join(', ').replace(/[[\]]/g, '') + ']'));
  if (d.images.cv.length) B.push(p('Curriculum vitae', { s: 'Heading2', saut: 1 }), scans(d.images.cv, ''));

  // ----- matériel -----
  const cm = [2300, 4538, 1400, 1400], types = [...new Set(d.materiel.map(r => r.donnees.type || 'Autre'))];
  B.push(partie('Matériel'), tableau(cm, [tete(cm, ['Type', 'Désignation', 'En propre', 'En location']), ...(d.materiel.length ? types.flatMap(t => d.materiel.filter(r => (r.donnees.type || 'Autre') === t).map((r, i) => ligne([cel(i ? '' : t, cm[0], { b: 1 }), cel(r.titre, cm[1]), cel(String(r.donnees.propre || '—'), cm[2], { al: 'center' }), cel(String(r.donnees.location || '—'), cm[3], { al: 'center' })]))) : [ligne([cel('[À compléter]', cm[0]), cel('', cm[1]), cel('', cm[2]), cel('', cm[3])])])]));

  // ----- expériences -----
  const { specifiques: s, generales: g } = d.references;
  B.push(partie('Expériences'), p('A. Expériences spécifiques', { s: 'Heading2' }), ...(s.length ? s.map(fiche) : [p('[À compléter : missions semblables à celle-ci.]')]), p('B. Expériences générales', { s: 'Heading2' }), ...(g.length ? g.map(fiche) : [p('[À compléter ou à supprimer : autres missions du cabinet.]')]));
  B.push(partie('Attestations de bonne exécution'), scans(d.images.attestations, '[À joindre : attestations signées par les maîtres d’ouvrage des missions citées.]'));

  // ----- méthodologie et planning -----
  B.push(partie('Conception et méthodologie'), p('Compréhension de la mission', { s: 'Heading2' }), p(m.contexte), p('[À compléter : objectifs, périmètre et contraintes décrits dans les termes de référence.]'), p('Déroulement', { s: 'Heading2' }), ...m.etapes.flatMap((e, i) => [p((i + 1) + '. ' + e[0], { b: 1, c: BLEU, ap: 40, av: 120, kn: 1 }), p(e[1], { ap: 40 }), p([run('Livrable : ', { b: 1 }), run(e[2] + '.')])]),
    p('Qualité, sécurité et confidentialité', { s: 'Heading2' }), puce('Contrôle des appareils avant le départ et vérification de l’étalonnage.'), puce('Mesures de contrôle indépendantes sur les points importants, et sauvegarde quotidienne des données.'), puce('Équipements de protection et respect des consignes du site.'), puce('Aucune donnée du projet transmise à un tiers sans l’accord du maître d’ouvrage.'));
  const n = d.semaines, pas = Math.ceil(n / 16), nc = Math.ceil(n / pas), w = Math.floor((LARG - 3400) / nc), cg = [LARG - w * nc, ...Array(nc).fill(w)];
  B.push(partie('Plan de travail'), p('Durée prévue : ' + n + ' semaine' + (n > 1 ? 's' : '') + ' à compter de l’ordre de service. Ce planning est indicatif et sera arrêté avec le maître d’ouvrage au démarrage.'),
    tableau(cg, [ligne([cel('Étape', cg[0], { b: 1, fond: PALE }), ...Array.from({ length: nc }, (_, i) => cel(pas === 1 ? 'S' + (i + 1) : String(i * pas + 1), w, { b: 1, fond: PALE, al: 'center', t: 8 }))], { tete: 1 }), ...m.etapes.map((e, j) => ligne([cel(e[0], cg[0]), ...Array.from({ length: nc }, (_, i) => cel('', w, { fond: pl[j][0] < (i + 1) * pas && pl[j][1] > i * pas ? '2468B0' : '' }))]))]),
    ...(pas > 1 ? [p('Chaque colonne représente ' + pas + ' semaines ; le chiffre indique la première.', { t: 9, i: 1 })] : []));

  // ----- paquet -----
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"', X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', z = new JSZip(), R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/', CT = 'application/vnd.openxmlformats-officedocument.wordprocessingml.';
  const titre = (i, t, plus) => '<w:style w:type="paragraph" w:styleId="Heading' + i + '"><w:name w:val="heading ' + i + '"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/>' + plus + '<w:outlineLvl w:val="' + (i - 1) + '"/></w:pPr><w:rPr><w:b/><w:color w:val="' + BLEU + '"/><w:sz w:val="' + t * 2 + '"/><w:szCs w:val="' + t * 2 + '"/></w:rPr></w:style>';
  z.file('[Content_Types].xml', X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="' + CT + 'document.main+xml"/><Override PartName="/word/styles.xml" ContentType="' + CT + 'styles+xml"/><Override PartName="/word/numbering.xml" ContentType="' + CT + 'numbering+xml"/><Override PartName="/word/footer1.xml" ContentType="' + CT + 'footer+xml"/></Types>');
  z.file('_rels/.rels', X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + R + 'officeDocument" Target="word/document.xml"/></Relationships>');
  z.file('word/_rels/document.xml.rels', X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rS" Type="' + R + 'styles" Target="styles.xml"/><Relationship Id="rN" Type="' + R + 'numbering" Target="numbering.xml"/><Relationship Id="rF" Type="' + R + 'footer" Target="footer1.xml"/>' + medias.map((im, i) => '<Relationship Id="rIm' + i + '" Type="' + R + 'image" Target="media/image' + i + '.' + im.ext + '"/>').join('') + '</Relationships>');
  z.file('word/styles.xml', X + '<w:styles ' + NS + '><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="fr-FR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>'
    + titre(1, 18, '<w:pageBreakBefore/><w:pBdr>' + ['top', 'left', 'bottom', 'right'].map(b => '<w:' + b + ' w:val="single" w:sz="12" w:space="6" w:color="' + BLEU + '"/>').join('') + '</w:pBdr><w:spacing w:before="0" w:after="320"/><w:ind w:left="1400" w:right="1400"/><w:jc w:val="center"/>').replace('<w:b/><w:color', '<w:b/><w:caps/><w:color') + titre(2, 14, '<w:spacing w:before="240" w:after="120"/>') + '</w:styles>');
  z.file('word/numbering.xml', X + '<w:numbering ' + NS + '><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="500" w:hanging="260"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>');
  const champ = c => '<w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:instrText xml:space="preserve"> ' + c + ' </w:instrText></w:r><w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:t>1</w:t></w:r><w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r>';
  z.file('word/footer1.xml', X + '<w:ftr ' + NS + '>' + p([run(c.nom + ' · Offre technique · page ', { t: 9 }), champ('PAGE'), run(' sur ', { t: 9 }), champ('NUMPAGES')], { al: 'center', ap: 0 }) + '</w:ftr>');
  medias.forEach((im, i) => z.file('word/media/image' + i + '.' + im.ext, im.octets));
  z.file('word/document.xml', X + '<w:document ' + NS + '><w:body>' + B.join('') + '<w:sectPr><w:footerReference w:type="default" r:id="rF"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/><w:titlePg/></w:sectPr></w:body></w:document>');
  return z.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: CT + 'document' });
}
