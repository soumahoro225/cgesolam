/* CGE SOLAM · textes types de l'offre technique, par genre de mission. Point de départ à adapter à chaque dossier : [entre crochets], ce qui reste à compléter. */
// Chaque étape : [titre, description, livrable, poids dans le planning]
const PREPA = ['Préparation et reconnaissance', 'Réunion de démarrage avec le maître d’ouvrage, collecte des plans et documents existants, visite du site, puis choix des points d’appui et de l’organisation des équipes.', 'Compte rendu de démarrage et programme de travail', 1];
const APPUI = ['Rattachement et réseau d’appui', 'Mise en place de points d’appui stables, déterminés par GNSS bifréquence et rattachés au système de coordonnées demandé ([WGS 84 / UTM, zone 29 ou 30 Nord]). Chaque point est contrôlé par une seconde détermination.', 'Fiches signalétiques et liste des coordonnées', 1];
const REMISE = ['Contrôle interne et remise', 'Contrôle des mesures et des plans par une personne qui n’a pas fait le levé, correction des écarts, puis remise du dossier provisoire. Le dossier définitif intègre les observations du maître d’ouvrage.', 'Dossier provisoire, puis définitif, sur papier et en fichier numérique', 1];

export const MISSIONS = {
  leve: { nom: 'Levé topographique', mots: /lev[ée]|relev|topograph|etat des lieux|état des lieux/i,
    contexte: 'La mission consiste à décrire fidèlement le terrain, en plan et en altitude, afin que les études et les travaux reposent sur une base sûre.',
    etapes: [PREPA, APPUI,
      ['Levé de détail', 'Levé du terrain naturel, des voies, constructions, clôtures, réseaux apparents, ouvrages et végétation remarquable, au GNSS en zone dégagée et à la station totale près des bâtiments ou sous couvert. La densité des points suit l’échelle demandée ([1/500 ou 1/1000]).', 'Fichiers de points et croquis de terrain', 3],
      ['Calculs et dessin', 'Calcul des points, modèle numérique de terrain, courbes de niveau et mise au net du plan selon la charte graphique du maître d’ouvrage.', 'Plan topographique au format DWG et PDF', 2], REMISE] },
  bornage: { nom: 'Délimitation et bornage', mots: /born|d[ée]limit|morcel|parcell/i,
    contexte: 'La mission consiste à fixer les limites des parcelles sur le terrain, avec les personnes concernées, et à les matérialiser de façon durable.',
    etapes: [PREPA, APPUI,
      ['Recherche et reconnaissance des limites', 'Étude des titres et plans existants, recherche des bornes anciennes, puis reconnaissance des limites en présence des propriétaires, des riverains et des autorités concernées.', 'Procès-verbal de reconnaissance des limites', 2],
      ['Implantation et pose des bornes', 'Implantation des sommets, pose et numérotation des bornes, puis nouveau levé de chaque borne posée pour en vérifier la position.', 'Liste des bornes et de leurs coordonnées', 3],
      ['Plans et dossier technique', 'Calcul des surfaces, établissement du plan de bornage et constitution du dossier technique destiné à l’administration.', 'Plan de bornage, tableau des surfaces et dossier technique', 2], REMISE] },
  lotissement: { nom: 'Lotissement et aménagement', mots: /lotis|am[ée]nag|urbanis/i,
    contexte: 'La mission consiste à transformer un terrain en lots desservis, en respectant les règles d’urbanisme et les besoins de la population.',
    etapes: [PREPA, APPUI,
      ['État des lieux', 'Délimitation du périmètre, levé topographique et relevé des occupations, des voies et des réseaux existants.', 'Plan d’état des lieux', 2],
      ['Projet de lotissement', 'Dessin des îlots, lots, voies, équipements et espaces publics, présentation au maître d’ouvrage et aux parties concernées, puis mise au point du projet retenu.', 'Plan de lotissement et tableau des surfaces', 2],
      ['Dossier d’approbation', 'Constitution du dossier demandé par l’administration et suivi de son instruction. Le délai de l’administration n’est pas compris dans le planning.', 'Dossier d’approbation', 1],
      ['Application sur le terrain', 'Implantation des îlots et des lots, pose et numérotation des bornes, puis contrôle des dimensions.', 'Plan d’application et liste des bornes', 3], REMISE] },
  rural: { nom: 'Foncier rural et territoires de villages', mots: /rural|village|villageois|certificat foncier|territoire/i,
    contexte: 'La mission consiste à établir des limites acceptées par tous, afin de sécuriser les droits sur la terre et de prévenir les conflits.',
    etapes: [PREPA,
      ['Information des populations', 'Réunions avec les autorités administratives et coutumières, les villages voisins et les exploitants, pour expliquer la démarche et arrêter le calendrier des visites.', 'Comptes rendus de réunion', 1],
      ['Reconnaissance et layonnage', 'Parcours des limites avec les représentants de chaque partie, ouverture des layons et relevé des points de désaccord éventuels, à soumettre aux autorités compétentes.', 'Procès-verbaux signés par les parties', 3],
      ['Bornage et mesures', 'Pose des bornes aux sommets retenus et détermination de leurs coordonnées par GNSS bifréquence dans le système demandé.', 'Liste des bornes et de leurs coordonnées', 2],
      ['Cartographie et dossiers', 'Établissement des plans, calcul des surfaces et constitution du dossier technique de chaque parcelle ou territoire.', 'Plans et dossiers techniques de délimitation', 2], REMISE] },
  implantation: { nom: 'Implantation et suivi de travaux', mots: /implant|chantier|travaux|route|voirie|b[âa]timent/i,
    contexte: 'La mission consiste à reporter le projet sur le terrain et à suivre sa bonne exécution, au rythme du chantier.',
    etapes: [PREPA, APPUI,
      ['Vérification du projet', 'Contrôle de la cohérence des plans d’exécution avec le terrain et signalement des écarts avant toute implantation.', 'Note de vérification', 1],
      ['Implantation', 'Implantation des axes, des limites et des repères d’altitude, avec contrôle par des mesures indépendantes.', 'Procès-verbaux d’implantation', 3],
      ['Suivi et récolement', 'Contrôles en cours de travaux à la demande du maître d’ouvrage, puis levé des ouvrages réalisés.', 'Fiches de contrôle et plans de récolement', 3], REMISE] },
  reseaux: { nom: 'Récolement de réseaux', mots: /r[ée]col|r[ée]seau|assainis|conduite|canalis/i,
    contexte: 'La mission consiste à connaître la position et les caractéristiques des réseaux existants, afin de mieux les exploiter et de préparer les travaux à venir.',
    etapes: [PREPA, APPUI,
      ['Repérage des ouvrages', 'Repérage des regards, conduites, branchements et ouvrages annexes avec les agents de l’exploitant, dans le respect des consignes de sécurité.', 'Croquis de repérage', 2],
      ['Levé et mesures', 'Levé en plan et en altitude des ouvrages, avec relevé des profondeurs, diamètres et matériaux accessibles.', 'Fichiers de points et fiches d’ouvrage', 3],
      ['Plans et base de données', 'Dessin des plans de récolement et intégration des ouvrages et de leurs caractéristiques dans un système d’information géographique.', 'Plans DWG et PDF, couches SIG', 2], REMISE] }
};
export const deviner = objet => { const l = ['reseaux', 'lotissement', 'rural', 'implantation', 'bornage', 'leve']; return l.find(k => MISSIONS[k].mots.test(objet || '')) || 'leve'; };

export const SERVICES = [
  ['Foncier', 'bornage et délimitation, division et partage de propriétés, plans parcellaires, travaux cadastraux'],
  ['Topographie', 'relevés terrestres et bathymétriques, profils, plans d’intérieur et de façade, implantations'],
  ['Urbanisme', 'lotissements et autres aménagements, certificats de localisation'],
  ['Ingénierie', 'voirie et réseaux divers, maîtrise d’œuvre, ouvrages de génie civil'],
  ['Copropriété', 'état descriptif de division et règlement de copropriété']
];
// Répartit les étapes sur la durée, en semaines entières : [début, fin exclue]
export function planning(etapes, semaines) {
  const total = etapes.reduce((s, e) => s + e[3], 0); let c = 0;
  return etapes.map(e => { const a = Math.min(semaines - 1, Math.floor(c / total * semaines)); c += e[3]; return [a, Math.max(a + 1, Math.min(semaines, Math.ceil(c / total * semaines - 1e-9)))]; });
}
