export interface Changement { titre: string; article: string; avant?: string; apres: string; codes: number[]; memento?: string }
export interface NouvelleLoi { nature: "Loi" | "Décret"; numero: string; date: string; vigueur: string; objet: string; jorf?: string; points: Changement[] }

/** Citations exactes de LEGI, vérifiées par tests/nouvelles-lois.test.ts. Entrée en vigueur la plus récente en premier. */
export const NOUVELLES_LOIS: NouvelleLoi[] = [
  { nature: "Loi", numero: "2026-798", date: "2026-08-18", vigueur: "2027-02-01", objet: "visant à offrir des réponses immédiates aux phénomènes troublant l'ordre public, la sécurité et la tranquillité de nos concitoyens", jorf: "JORFTEXT000054707332", points: [
    { titre: "Protoxyde d'azote interdit à tous, sauf professionnels autorisés", article: "C.SANTE.PUB:L3611-3", apres: "Il est interdit de détenir, de transporter, de céder ou d'offrir du protoxyde d'azote, quel qu'en soit le conditionnement", codes: [40237, 40238] },
    { titre: "Protoxyde d'azote, amende doublée", article: "C.SANTE.PUB:L3611-3", avant: "est punie de deux ans d'emprisonnement et de 7 500 € d'amende", apres: "est punie de deux ans d'emprisonnement et de 15 000 € d'amende", codes: [40237, 40238] },
  ] },
  { nature: "Décret", numero: "2020-605", date: "2020-05-18", vigueur: "2027-01-01", objet: "portant diverses dispositions en matière de sécurité routière", jorf: "JORFTEXT000041897962", points: [
    { titre: "Stationnement à moins de 5 m avant un passage piéton : plus d'exception", article: "C.ROUTE:R417-11", avant: "Sur une distance de cinq mètres en amont des passages piétons dans le sens de la circulation, en dehors des emplacements matérialisés à cet effet", apres: "Sur une distance de cinq mètres en amont des passages piétons dans le sens de la circulation ;", codes: [31092] },
  ] },
  { nature: "Décret", numero: "2026-1261", date: "2026-12-26", vigueur: "2026-12-30", objet: "portant mesures réglementaires de transposition de la directive 2025/2205 relative au permis de conduire", jorf: "JORFTEXT000055363787", points: [
    { titre: "Permis B : véhicules à carburant de substitution jusqu'à 4 250 kg", article: "C.ROUTE:R221-4", apres: "Véhicules alimentés totalement ou partiellement par des carburants de substitution, au sens du IV de l'article R. 312-4, à l'exception des autocaravanes, dont le poids total autorisé en charge (PTAC) excède 3 500 kilogrammes sans dépasser 4 250 kilogrammes", codes: [22872, 32042] },
    { titre: "Permis B : deux ans d'ancienneté pour ces véhicules", article: "C.ROUTE:R221-8", apres: "Deux ans après la délivrance de la catégorie B du permis de conduire, celle-ci autorise la conduite de véhicules alimentés totalement ou partiellement par des carburants de substitution", codes: [22872] },
    { titre: "Permis BE : deux ans d'ancienneté pour les mêmes véhicules avec remorque", article: "C.ROUTE:R221-8", apres: "Deux ans après la délivrance de la catégorie BE du permis de conduire, celle-ci autorise la conduite d'un ensemble de véhicules couplés", codes: [22872] },
  ] },
  { nature: "Loi", numero: "2026-1185", date: "2026-12-16", vigueur: "2026-12-18", objet: "visant à améliorer les moyens d'action de l'Agence de gestion et de recouvrement des avoirs saisis et confisqués et à faciliter l'exercice des missions d'expert judiciaire", jorf: "JORFTEXT000055272703", points: [
    { titre: "Confiscation encourue de plein droit", article: "C.PENAL:131-21", avant: "pour les délits punis d'une peine d'emprisonnement d'une durée supérieure à un an", apres: "pour les délits punis d'une peine d'emprisonnement d'une durée supérieure ou égale à un an", codes: [] },
  ] },
  { nature: "Décret", numero: "2026-989", date: "2026-10-23", vigueur: "2026-10-25", objet: "visant à interdire l'installation des coussins gonflables (airbags) issus d'opération de réemploi ou de réutilisation dans les véhicules", jorf: "JORFTEXT000055012220", points: [
    { titre: "Airbags d'occasion interdits", article: "C.ROUTE:R317-23", apres: "L'installation dans les véhicules d'un ou de plusieurs coussins gonflables issus d'une opération de réemploi ou de réutilisation, au sens de l'article L. 541-1-1 du code de l'environnement, est interdite", codes: [] },
  ] },
  { nature: "Loi", numero: "2026-798", date: "2026-08-18", vigueur: "2026-08-20", objet: "visant à offrir des réponses immédiates aux phénomènes troublant l'ordre public, la sécurité et la tranquillité de nos concitoyens", jorf: "JORFTEXT000054707332", points: [
    { titre: "Ivresse ou usage de stupéfiants manifestes au volant", article: "C.ROUTE:L237-1", apres: "Est puni de trois ans d'emprisonnement et de 9 000 € d'amende le fait de conduire un véhicule", codes: [41, 9009, 40246, 40247, 40248, 40249] },
    { titre: "Refus des vérifications d'alcoolémie", article: "C.ROUTE:L234-8", avant: "est puni de deux ans d'emprisonnement et de 4 500 euros d'amende", apres: "est puni de trois ans d'emprisonnement et de 9 000 euros d'amende", codes: [51, 9164] },
    { titre: "Refus des vérifications de stupéfiants", article: "C.ROUTE:L235-3", avant: "est puni de deux ans d'emprisonnement et de 4 500 euros d'amende", apres: "est puni de trois ans d'emprisonnement et de 9 000 euros d'amende", codes: [22988, 29260] },
    { titre: "Rodéo motorisé", article: "C.ROUTE:L236-1", avant: "est puni d'un an d'emprisonnement et de 15 000 € d'amende", apres: "est puni de deux ans d'emprisonnement et de 30 000 € d'amende", codes: [32805, 32807, 32808, 32809] },
    { titre: "Rodéo motorisé, amende forfaitaire", article: "C.ROUTE:L236-1", apres: "par le versement d'une amende forfaitaire d'un montant de 800 €", codes: [32805] },
    { titre: "Rétention du permis après un rodéo", article: "C.ROUTE:L224-1", apres: "9° En cas d'infraction prévue aux articles L. 236-1 et L. 236-2", codes: [] },
    { titre: "Refus d'obtempérer, confiscation du véhicule", article: "C.ROUTE:L233-1", avant: "5° La confiscation du véhicule dont le condamné s'est servi", apres: "5° La confiscation obligatoire du véhicule dont le condamné s'est servi", codes: [50, 34490] },
    { titre: "Fausse déclaration à l'immatriculation", article: "C.ROUTE:L322-3", avant: "tout propriétaire qui fait une déclaration mensongère certifiant la cession de son véhicule", apres: "Le fait de procéder ou de faire procéder à une déclaration mensongère lors de l'enregistrement des informations prévues à l'article L. 330-1 est puni de deux ans d'emprisonnement et de 30 000 euros d'amende", codes: [40275, 40276] },
    { titre: "Conduite sans assurance, cumul des peines", article: "C.ROUTE:L324-2", apres: "se cumulent, sans possibilité de confusion, avec celles prononcées pour les autres infractions commises à l'occasion de la conduite du véhicule", codes: [6163] },
    { titre: "Rassemblement motorisé interdit, organisateur", article: "C.S.I:L211-17", apres: "est puni d'une peine de trois ans d'emprisonnement et de 75 000 euros d'amende", codes: [40250] },
    { titre: "Rassemblement motorisé interdit, participant", article: "C.S.I:L211-18", apres: "est puni de 5 000 euros d'amende", codes: [40251] },
    { titre: "Rassemblement festif musical illégal, organisation", article: "C.S.I:L211-15", apres: "Est puni de deux ans d'emprisonnement et de 30 000 euros d'amende le fait de contribuer, de manière directe ou indirecte, à la préparation, à la mise en place ou au déroulement d'un rassemblement mentionné à l'article L. 211-5", codes: [40236] },
    { titre: "Rassemblement festif musical illégal, participation", article: "C.S.I:L211-15-4", apres: "est puni de six mois d'emprisonnement et de 7 500 euros d'amende", codes: [40235] },
    { titre: "Usage de stupéfiants, amende forfaitaire", article: "C.SANTE.PUB:L3421-1", avant: "par le versement d'une amende forfaitaire d'un montant de 200 €", apres: "par le versement d'une amende forfaitaire d'un montant de 500 €", codes: [180] },
    { titre: "Protoxyde d'azote, inhalation", article: "C.SANTE.PUB:L3611-4", apres: "L'inhalation de protoxyde d'azote en dehors de tout acte médical est punie d'un an d'emprisonnement et de 3 750 € d'amende", codes: [40239] },
    { titre: "Protoxyde d'azote, vente interdite, détention et transport au-delà du seuil", article: "C.SANTE.PUB:L3611-3", avant: "La violation des interdictions prévues au présent article est punie de 3 750 € d'amende", apres: "La violation des interdictions prévues au présent article est punie de deux ans d'emprisonnement et de 7 500 € d'amende", codes: [40237, 40238] },
    { titre: "Outrage sexiste et sexuel aggravé", article: "C.PENAL:222-33-1-1", avant: "Est puni de 3 750 euros d'amende", apres: "Est puni de deux mois d'emprisonnement et de 3 750 euros d'amende", codes: [32821, 32822, 32823, 32824, 32825, 32826, 32827, 32828] },
    { titre: "Viol dans les transports collectifs", article: "C.PENAL:222-24", apres: "16° Lorsqu'il est commis dans un moyen de transport collectif de voyageurs ou dans un lieu destiné à l'accès à un moyen de transport collectif de voyageurs", codes: [40259] },
    { titre: "Agression sexuelle dans les transports collectifs", article: "C.PENAL:222-28", apres: "12° Lorsqu'elle est commise dans un moyen de transport collectif de voyageurs ou dans un lieu destiné à l'accès à un moyen de transport collectif de voyageurs", codes: [40260] },
    { titre: "Harcèlement sexuel dans les transports collectifs", article: "C.PENAL:222-33", apres: "9° Dans un moyen de transport collectif de voyageurs ou dans un lieu destiné à l'accès à un moyen de transport collectif de voyageurs", codes: [40262, 40263] },
    { titre: "Atteinte sexuelle sur mineur dans les transports collectifs", article: "C.PENAL:227-26", apres: "6° Lorsqu'elle est commise dans un moyen de transport collectif de voyageurs ou dans un lieu destiné à l'accès à un moyen de transport collectif de voyageurs", codes: [40264] },
    { titre: "Musique : fermeture administrative plus longue", article: "C.S.I:L333-1", apres: "En cas de réitération de ce trouble, la durée maximale de la fermeture est portée à six mois", codes: [23936, 23937] },
    { titre: "Installation illicite, amende forfaitaire", article: "C.PENAL:322-4-1", avant: "par le versement d'une amende forfaitaire d'un montant de 500 €", apres: "par le versement d'une amende forfaitaire d'un montant de 1 000 €", codes: [23836] },
    { titre: "Installation illicite avec dégradation ou atteinte à un site protégé", article: "C.PENAL:322-4-2", apres: "sont portées à cinq ans d'emprisonnement et à 75 000 euros d'amende", codes: [40268, 40269, 40270, 40271, 40272] },
    { titre: "Monter à l'extérieur d'un transport public", article: "C.TRANSPORTS:L1634-5", avant: "Est puni de 3 750 euros d'amende", apres: "Est puni de deux mois d'emprisonnement et de 3 750 euros d'amende", codes: [4096, 6365, 31657, 31658] },
    { titre: "Interdiction de paraître en marge d'un match", article: "C.SPORT:L332-16-1A", apres: "est puni de six mois d'emprisonnement et de 3 750 € d'amende", codes: [40256] },
  ] },
  { nature: "Loi", numero: "2026-796", date: "2026-08-18", vigueur: "2026-08-20", objet: "d'urgence pour la protection et la souveraineté agricoles", jorf: "JORFTEXT000054707007", points: [
    { titre: "Vol dans un lieu agricole, de pêche ou d'aquaculture", article: "C.PENAL:311-4", apres: "9° Lorsqu'il est commis dans un lieu dans lequel est exercée une activité agricole, de pêche maritime ou d'aquaculture", codes: [40283, 40284] },
    { titre: "Dégradation d'un bien lié à une activité agricole", article: "C.PENAL:322-3", apres: "Dans un lieu dans lequel est exercée une activité agricole au sens de l'article L. 311-1 du code rural et de la pêche maritime ou sur du matériel propre à l'activité agricole et affecté à une exploitation agricole", codes: [40285, 40286, 40287, 40288, 40289, 40290, 40291, 40292, 40293, 40294] },
    { titre: "Intrusion dans un élevage ou un abattoir", article: "C.PENAL:315-1-1", apres: "est punie de deux ans d'emprisonnement et de 45 000 euros d'amende lorsque sont exercées, dans le local concerné, des activités d'élevage, d'abattage ou de découpe", codes: [40295] },
    { titre: "Installation illicite sur un terrain agricole", article: "C.PENAL:322-4-1", apres: "commis sur un terrain affecté à une activité agricole, les peines sont portées à deux ans d'emprisonnement et à 15 000 euros d'amende", codes: [40280] },
    { titre: "Outrage à un vétérinaire", article: "C.PENAL:433-5", apres: "à un professionnel de santé, à un vétérinaire", codes: [40296, 40297] },
  ] },
  { nature: "Décret", numero: "2026-723", date: "2026-08-01", vigueur: "2026-08-03", objet: "réprimant la méconnaissance des interdictions de baignade et d'activités nautiques", jorf: "JORFTEXT000054596526", points: [
    { titre: "Baignade ou activité nautique malgré l'interdiction", article: "C.PENAL:R643-3", apres: "Est puni de l'amende prévue pour les contraventions de la 3e classe, le fait de pratiquer une activité de baignade ou une activité nautique", codes: [30380, 40231, 40232, 40233] },
  ] },
  { nature: "Loi", numero: "2026-651", date: "2026-07-23", vigueur: "2026-07-25", objet: "sur la justice criminelle et le respect des victimes", jorf: "JORFTEXT000054470584", points: [
    { titre: "Fichier des empreintes génétiques, homicide routier", article: "C.P.P:706-55", apres: "7° Le délit d'homicide routier prévu à l'article 221-18 du même code", codes: [] },
    { titre: "Fichier des empreintes génétiques, abus de confiance", article: "C.P.P:706-55", avant: "Les crimes et délits de vols, d'extorsions", apres: "Les crimes et délits de vols, d'abus de confiance, d'extorsions", codes: [] },
    { titre: "Prélèvement génétique, vérification préalable", article: "C.P.P:706-56", avant: "par un agent de police judiciaire placé sous son contrôle", apres: "par un agent de police judiciaire ou un assistant d'enquête placé sous son contrôle", codes: [] },
    { titre: "Prise d'empreintes sans consentement", article: "C.P.P:55-1", apres: "Les décisions prises sur le fondement des deux premiers alinéas du présent article sont écrites et motivées", codes: [] },
  ] },
  { nature: "Décret", numero: "2026-117", date: "2026-02-20", vigueur: "2026-07-01", objet: "portant mesures de simplification de l'action publique locale et des normes applicables aux collectivités territoriales et à leurs groupements", jorf: "JORFTEXT000053523983", points: [
    { titre: "Vide-greniers, dépôt du registre", article: "C.PENAL:R321-10", avant: "il est déposé à la préfecture ou à la sous-préfecture du lieu de la manifestation", apres: "il est déposé à la mairie du lieu de la manifestation", codes: [10031] },
  ] },
  { nature: "Loi", numero: "2026-534", date: "2026-06-25", vigueur: "2026-06-27", objet: "relative à la lutte contre les fraudes sociales et fiscales", jorf: "JORFTEXT000054309429", points: [
    { titre: "Taxi sans autorisation de stationnement", article: "C.TRANSPORTS:L3124-4", avant: "Est puni d'un an d'emprisonnement et de 15 000 € d'amende", apres: "Est puni de trois ans d'emprisonnement et de 45 000 € d'amende", codes: [25354] },
    { titre: "VTC sans inscription au registre", article: "C.TRANSPORTS:L3124-7", avant: "uni d'un an d'emprisonnement et de 15 000 € d'amende", apres: "uni de trois ans d'emprisonnement et de 45 000 € d'amende", codes: [30756, 30757] },
    { titre: "Prise en charge sans réservation ou sans carte professionnelle", article: "C.TRANSPORTS:L3124-12", avant: "Est puni d'un an d'emprisonnement et de 15 000 € d'amende", apres: "Est puni de trois ans d'emprisonnement et de 45 000 € d'amende", codes: [30635, 30770, 30771, 40195] },
    { titre: "Escroquerie en bande organisée contre une personne publique", article: "C.PENAL:313-2", apres: "Les peines sont portées à quinze ans de réclusion criminelle et à un million d'euros d'amende lorsque l'escroquerie mentionnée au 5° est commise en bande organisée", codes: [40185, 40186] },
  ] },
  { nature: "Décret", numero: "2026-433", date: "2026-06-02", vigueur: "2026-06-05", objet: "relatif à la police des déchets et à la lutte contre l'abandon de déchets, à la traçabilité et au tri performant", jorf: "JORFTEXT000054190097", points: [
    { titre: "Déchets déposés sans respecter les règles de collecte", article: "C.PENAL:R633-6", apres: "sans respecter les conditions fixées par cette autorité, notamment en matière d'adaptation du contenant à leur enlèvement, de jours et d'horaires de collecte, ou de tri des ordures", codes: [26511] },
  ] },
  { nature: "Loi", numero: "2026-201", date: "2026-03-20", vigueur: "2026-03-22", objet: "relative à l'organisation des jeux Olympiques et Paralympiques de 2030", jorf: "JORFTEXT000053707088", points: [
    { titre: "Interdiction de paraître lors d'un grand événement", article: "C.S.I:L226-2", apres: "Le fait de se soustraire aux obligations du présent article est puni de trois ans d'emprisonnement et de 45 000 euros d'amende", codes: [40298, 40299] },
  ] },
  { nature: "Décret", numero: "2025-1437", date: "2025-12-31", vigueur: "2026-01-02", objet: "relatif aux conditions d'agrément des organismes chargés de l'organisation des épreuves du permis de conduire et à la simplification de diverses mesures relatives à l'éducation routière", jorf: "JORFTEXT000053275856", points: [
    { titre: "Permis présenté sur téléphone", article: "C.ROUTE:R233-1", avant: "Tout titre justifiant de son autorisation de conduire", apres: "Tout titre numérique ou physique justifiant de son autorisation de conduire", codes: [] },
  ] },
  { nature: "Loi", numero: "2025-622", date: "2025-07-09", vigueur: "2025-12-31", objet: "créant l'homicide routier et visant à lutter contre la violence routière", jorf: "JORFTEXT000051871463", points: [
    { titre: "Excès de vitesse d'au moins 50 km/h : un délit dès la première fois", article: "C.ROUTE:L413-1", avant: "commet la même infraction en état de récidive", apres: "de dépasser de 50 kilomètres à l'heure ou plus la vitesse maximale autorisée est puni de trois mois d'emprisonnement et de 3 750 euros d'amende", codes: [21526, 21540, 22037] },
    { titre: "Excès de vitesse d'au moins 50 km/h, amende forfaitaire", article: "C.ROUTE:L413-1", apres: "par le versement d'une amende forfaitaire d'un montant de 300 euros", codes: [21526] },
  ] },
  { nature: "Loi", numero: "2025-1057", date: "2025-11-06", vigueur: "2025-11-08", objet: "modifiant la définition pénale du viol et des agressions sexuelles", jorf: "JORFTEXT000052533258", points: [
    { titre: "Définition de l'agression sexuelle et du viol", article: "C.PENAL:222-22", avant: "Constitue une agression sexuelle toute atteinte sexuelle commise avec violence, contrainte, menace ou surprise", apres: "Constitue une agression sexuelle tout acte sexuel non consenti", codes: [] },
    { titre: "Définition du consentement", article: "C.PENAL:222-22", apres: "le consentement est libre et éclairé, spécifique, préalable et révocable", codes: [] },
  ] },
  { nature: "Décret", numero: "2025-894", date: "2025-09-05", vigueur: "2025-09-07", objet: "modifiant la réglementation des armes blanches", jorf: "JORFTEXT000052197391", points: [
    { titre: "Couteaux et machettes à lame dentelée, à trous ou à pointes, en catégorie A", article: "C.S.I:R311-2", apres: "Couteaux, coutelas et machettes, à lame fixe disposant d'un côté tranchant, d'une extrémité pointue, d'un côté dentelé", codes: [] },
    { titre: "Coups de poing américains en catégorie A", article: "C.S.I:R311-2", apres: "Armes contondantes dites \" coups de poing américains \"", codes: [] },
  ] },
  { nature: "Loi", numero: "2025-622", date: "2025-07-09", vigueur: "2025-07-11", objet: "créant l'homicide routier et visant à lutter contre la violence routière", jorf: "JORFTEXT000051871463", points: [
    { titre: "Homicide routier", article: "C.PENAL:221-18", apres: "constitue un homicide routier puni de sept ans d'emprisonnement et de 100 000 euros d'amende", codes: [], memento: "six-points-accidents" },
    { titre: "Blessures routières, plus de 3 mois d'incapacité", article: "C.PENAL:221-19", apres: "punies de cinq ans d'emprisonnement et de 75 000 euros d'amende", codes: [], memento: "six-points-accidents" },
    { titre: "Conduite sous l'empire d'un état alcoolique", article: "C.ROUTE:L234-1", avant: "est puni de deux ans d'emprisonnement et de 4 500 euros d'amende", apres: "est puni de trois ans d'emprisonnement et de 9 000 euros d'amende", codes: [1247, 8544] },
    { titre: "Conduite après usage de stupéfiants", article: "C.ROUTE:L235-1", avant: "est punie de deux ans d'emprisonnement et de 4 500 euros d'amende", apres: "est punie de trois ans d'emprisonnement et de 9 000 euros d'amende", codes: [23761, 29256] },
    { titre: "Conduite avec alcool et stupéfiants", article: "C.ROUTE:L235-1", avant: "les peines sont portées à trois ans", apres: "les peines sont portées à cinq ans", codes: [23762, 29259] },
    { titre: "Alcool et stupéfiants, retrait de points", article: "C.ROUTE:L235-1", apres: "trois quarts", codes: [23762, 29259] },
  ] },
  { nature: "Loi", numero: "2025-623", date: "2025-07-09", vigueur: "2025-07-11", objet: "visant à renforcer la sécurité des professionnels de santé", jorf: "JORFTEXT000051871545", points: [
    { titre: "Violences dans un lieu de soins", article: "C.PENAL:222-13", apres: "11° bis Dans un établissement de santé, un centre de santé, une maison de santé", codes: [35930, 35931] },
    { titre: "Outrage dans le milieu de la santé", article: "C.PENAL:433-5", apres: "à un professionnel de santé ou à un membre du personnel d'un établissement de santé", codes: [35936, 36072, 36073] },
  ] },
  { nature: "Décret", numero: "2025-582", date: "2025-06-27", vigueur: "2025-06-29", objet: "relatif aux espaces sans tabac et à la lutte contre la vente aux mineurs des produits du tabac et du vapotage", jorf: "JORFTEXT000051806161", points: [
    { titre: "Nouveaux lieux sans tabac : plages, parcs, abords des écoles", article: "C.SANTE.PUB:R3512-2", apres: "8° Dans les parcs et jardins publics", codes: [35910, 35911, 35912, 35913, 35914, 35958] },
  ] },
  { nature: "Loi", numero: "2025-568", date: "2025-06-23", vigueur: "2025-06-25", objet: "visant à renforcer l'autorité de la justice à l'égard des mineurs délinquants et de leurs parents", jorf: "JORFTEXT000051782996", points: [
    { titre: "Parent dont l'enfant commet des infractions", article: "C.PENAL:227-17", apres: "Lorsque cette soustraction a directement conduit à la commission, par le mineur, d'au moins un crime ou de plusieurs délits ayant donné lieu à une condamnation définitive, elle est punie de trois ans d'emprisonnement et de 45 000 euros d'amende", codes: [35948] },
  ] },
  { nature: "Décret", numero: "2025-540", date: "2025-06-13", vigueur: "2025-06-16", objet: "relatif aux conditions de circulation d'un véhicule sous déclaration d'achat et aux conditions de mainlevée d'un véhicule mis en fourrière", jorf: "JORFTEXT000051736269", points: [
    { titre: "Véhicule sous déclaration d'achat sans plaque W garage", article: "C.ROUTE:R322-4", apres: "Le fait de circuler avec un véhicule sous déclaration d'achat sans plaque W garage est puni de l'amende prévue pour les contraventions de la quatrième classe", codes: [35861] },
  ] },
  { nature: "Loi", numero: "2025-532", date: "2025-06-13", vigueur: "2025-06-15", objet: "visant à sortir la France du piège du narcotrafic", jorf: "JORFTEXT000051734851", points: [
    { titre: "Concours à une organisation criminelle", article: "C.PENAL:450-1-1", apres: "est puni de trois ans d'emprisonnement et 150 000 euros d'amende", codes: [35859] },
    { titre: "Recruter sur les réseaux pour un trafic", article: "C.PENAL:227-18-2", apres: "est puni de sept ans d'emprisonnement et de 150 000 euros d'amende", codes: [35880] },
    { titre: "Association de malfaiteurs, crime le plus grave", article: "C.PENAL:450-1", apres: "est punie de quinze ans de réclusion criminelle et de 225 000 euros d'amende", codes: [35860, 35866] },
  ] },
];
