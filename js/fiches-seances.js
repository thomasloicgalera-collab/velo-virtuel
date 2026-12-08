"use strict";
/* =====================================================================
   (v113) Fiches des séances de la bibliothèque, rangées par nom (voir BIBLIO dans seance.js).
   n : difficulté sur 5 (repère donné par l'application) · r : comment la ressentir · b : bénéfices
   q : pour qui et quand · max : efforts maximaux (rappel de prudence) · adapte : ce qui change par rapport à l'étude
   etudes : [référence et résultat en bref, adresse]. Les textes sont écrits pour l'application ; chaque étude a été
   retrouvée par une recherche (08/12/2026), le plus souvent à partir de son résumé, pas du texte complet.
   ===================================================================== */
const FICHES = (function () {
  const U = (id) => "https://pubmed.ncbi.nlm.nih.gov/" + id + "/";
  const E = {
    ronnestad: ["Rønnestad et al., 2020 : 3 semaines, 18 cyclistes de très haut niveau. Les séries de 30 s / 15 s ont fait progresser la puissance sur 20 min (+4,7 %), pas les efforts de 5 min à effort égal.", U("31977120")],
    seiler: ["Seiler et al., 2013 : 7 semaines, 35 cyclistes amateurs entraînés. 4 × 8 min (32 min d’effort) a donné plus de progrès que 4 × 4 min ou 4 × 16 min.", U("21812820")],
    helgerud: ["Helgerud et al., 2007 : essai chez des hommes modérément entraînés, en course à pied. 4 × 4 min à 90-95 % de la FC max a amélioré la VO2max (environ +7 %), plus que l’endurance lente.", U("17414804")],
    bossi: ["Bossi et al., 2020 : 14 cyclistes bien entraînés, une séance de chaque type. Avec des accélérations dans l’effort, ils ont passé plus de temps près de leur VO2max (6 min 50 contre 4 min 46). Étude sur une séance, pas sur des progrès.", "https://kar.kent.ac.uk/77645"],
    laursen: ["Laursen et al., 2002 : 38 cyclistes et triathlètes très entraînés. Les trois formes d’intervalles testées ont amélioré le contre-la-montre de 40 km (+4,4 à +5,8 %).", U("12439086")],
    stepto: ["Stepto et al., 1999 : 20 cyclistes, 6 séances en 3 semaines, cinq formats comparés. Les meilleurs gains sur 40 km : 8 × 4 min et 12 × 30 s.", U("10331896")],
    burgomaster: ["Burgomaster et al., 2005 : 8 personnes actives, 6 séances de 4 à 7 sprints de 30 s en 2 semaines. Endurance à effort soutenu doublée, VO2max inchangée.", U("15705728")],
    little: ["Little et al., 2010 : 7 jeunes hommes, 6 séances de 8 à 12 fois 1 min en 2 semaines. Muscles mieux équipés pour utiliser l’oxygène et meilleure performance.", U("20100740")],
    tabata: ["Tabata et al., 1996 : 6 semaines, petit groupe. 7 à 8 efforts de 20 s (10 s de repos), jusqu’à l’épuisement : VO2max et capacité anaérobie en hausse.", U("8897392")],
    almquist: ["Almquist et al., 2020 : cyclistes de haut niveau pendant 3 semaines allégées. Ajouter 3 × 3 sprints de 30 s à une sortie facile de 1 h 30 par semaine a amélioré le sprint, sans perte d’endurance.", U("33041839")],
    achten: ["Achten et al., 2002 : 18 cyclistes. L’utilisation des graisses est la plus forte autour de 64 % de la VO2max (zone de 55 à 72 %), avec de grandes différences d’une personne à l’autre.", "https://research.birmingham.ac.uk/en/publications/determination-of-the-exercise-intensity-that-elicits-maximal-fat-"],
    stoggl: ["Stöggl et Sperlich, 2014 : 9 semaines, 48 sportifs d’endurance. Beaucoup de facile et un peu de très dur a donné les meilleurs progrès.", U("24550842")],
    nimmerichter: ["Nimmerichter et al., 2012 : 18 cyclistes, 4 semaines. 6 × 5 min à 60 tr/min en côte : +4,4 % en contre-la-montre en montée. Le petit groupe rend le résultat fragile.", U("21479957")],
    kristoffersen: ["Kristoffersen et al., 2014 : 12 semaines à 40 tr/min chez des cyclistes vétérans, sans gain par rapport à la cadence libre.", "https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2014.00034/pdf"],
    vollaard: ["Vollaard et al., 2017 : synthèse d’études sur les sprints. Au-delà de 2 sprints à fond par séance, en ajouter n’augmentait pas le gain de VO2max.", "https://dspace.stir.ac.uk/handle/1893/24963"]
  };
  const f = (n, r, b, q, plus) => Object.assign({ n, r, b, q }, plus);
  return {
    "Récupération active": f(1, "Très facile du début à la fin : tu respires par le nez, les jambes tournent sans forcer.", "Remet les jambes en route sans ajouter de fatigue et garde l’habitude de rouler.", "Pour tout le monde, le lendemain d’une séance dure ou d’une course."),
    "Endurance 45 min": f(1.5, "Tu peux parler en phrases entières. Si ce n’est plus le cas, baisse l’intensité (▼).", "Construit la base d’endurance : cœur, muscles, habitude de la selle.", "Débutants et reprise ; n’importe quel jour entre deux séances dures."),
    "Endurance 1 h": f(2, "Allure « conversation », régulière. La fin ne doit pas être difficile.", "La brique principale de l’entraînement d’endurance, peu fatigante.", "Pour tout le monde, une à plusieurs fois par semaine."),
    "Endurance FC 1 h": f(2, "La puissance s’ajuste à ton cœur : elle peut baisser quand il fait chaud ou quand tu es fatigué, c’est normal.", "Endurance qui respecte ta forme du jour.", "Les jours de fatigue ou de chaleur, avec une ceinture cardio."),
    "Récupération FC 40 min": f(1, "Très facile : le home trainer t’allège si ton cœur monte.", "Récupérer sans risquer de rouler trop fort.", "Après une grosse séance, avec une ceinture cardio."),
    "Sortie longue 2 h": f(3, "Facile au début, la fatigue vient avec la durée. Bois et mange en route.", "Endurance de longue durée et habitude de manger sur le vélo.", "Quand tu tiens déjà 1 h 15 facilement ; plutôt le week-end."),
    "Tempo 2 × 15 min": f(2.5, "« Soutenu mais tenable » : tu parles par petites phrases.", "Apprend à tenir un effort long sans s’épuiser.", "Intermédiaires, ou débutants à l’aise sur 1 h ; une fois par semaine."),
    "Sweet spot 2 × 10 min": f(3, "Juste sous le seuil : exigeant mais régulier, les jambes chauffent sans exploser.", "Beaucoup de travail utile en peu de temps, pour la puissance tenue longtemps.", "Pour commencer le travail près du seuil, quand on a peu de temps."),
    "Sweet spot 3 × 12 min": f(3.5, "Le troisième bloc doit être dur mais terminé proprement.", "Allonge le temps passé près du seuil.", "Après quelques semaines de sweet spot court ; 1 à 2 fois par semaine."),
    "Seuil 3 × 5 min": f(3, "Dur : respiration forte mais contrôlée, quelques mots au plus.", "Première approche du travail à ton FTP.", "Débutants dans les intervalles ; en forme, après un jour facile."),
    "Seuil 2 × 20 min": f(4.5, "Long et dur dans la tête : pars calme, ne dépasse pas la cible.", "La séance classique pour tenir longtemps une forte puissance.", "Cyclistes entraînés, bien reposés ; une fois par semaine au plus."),
    "Over-under": f(4, "Les minutes « au-dessus » font monter la brûlure, les minutes « en dessous » laissent à peine souffler.", "Habitue à encaisser des changements de rythme autour du seuil, comme en course.", "Cyclistes entraînés, avant une période de courses.", { max: true }),
    "VO2max 5 × 3 min": f(4, "Très dur : essoufflé dès la deuxième minute. Si tu ne tiens plus, baisse de 5 % (▼).", "Travaille ta capacité maximale à utiliser l’oxygène.", "Cyclistes entraînés et reposés ; 1 à 2 fois par semaine au plus.", { max: true }),
    "30/30 – 2 séries de 8": f(3.5, "Les 30 s passent vite au début, chaque récupération paraît ensuite plus courte.", "Du temps à haute intensité avec une fatigue plus facile à supporter qu’un long effort.", "Bonne entrée dans le travail très intense.", { max: true }),
    "Pyramide": f(3.5, "La montée vers 4 min est le plus dur ; la descente paraît plus facile.", "Varie les durées d’effort et apprend à doser.", "Pour changer des répétitions identiques, en forme.", { max: true }),
    "Sprints 8 × 15 s": f(3, "Explosif et bref. Reste assis ou debout, mais gaine le buste.", "Puissance et coordination au sprint, peu de fatigue au total.", "Toute l’année, quand les jambes sont fraîches.", { max: true }),
    "Test FTP 20 minutes": f(5, "À fond mais régulier : ne pars pas trop vite sur les 20 minutes.", "Mesure ton FTP, la base de toutes les cibles de l’application.", "Toutes les 6 à 8 semaines, reposé, ventilateur allumé.", { max: true }),
    "Test FTP 2 × 8 minutes": f(4.5, "Deux efforts francs et réguliers.", "Estime le FTP avec des efforts plus courts.", "Si 20 minutes à fond te paraissent trop longues.", { max: true }),
    "Test en rampe": f(4.5, "Facile au début, puis de plus en plus dur jusqu’à ne plus pouvoir.", "Estimation rapide du FTP, sans avoir à doser son effort.", "Pour un repère rapide, reposé.", { max: true }),
    "Suivre le profil – endurance": f(2, "Comme une sortie vallonnée tranquille : tu sens les côtes sans te mettre dans le rouge.", "Endurance moins monotone, dosée toute seule.", "Pour tout le monde, sur un parcours vallonné."),
    "Suivre le profil – tempo": f(3, "Soutenu, avec des pointes dans les côtes.", "Tempo qui ressemble à une vraie sortie.", "Cyclistes à l’aise en endurance."),
    "Efforts en montée – tempo (85 %)": f(3, "Tu forces dans les montées, tu récupères ailleurs.", "Apprend à grimper à allure régulière.", "Pour préparer des sorties en montagne."),
    "Efforts en montée – seuil (98 %)": f(4, "Dur dans chaque montée ; les longues demandent de la patience.", "Puissance tenue en côte.", "Cyclistes entraînés, une fois par semaine au plus."),
    "Efforts en montée – VO2 (112 %)": f(4.5, "Très dur : choisis des montées courtes.", "Capacité à encaisser les raidillons.", "Cyclistes entraînés et reposés.", { max: true }),
    "Force 10 × 2 min à 55 tr/min": f(2.5, "Chaque coup de pédale est appuyé, le cœur reste assez calme.", "Travail musculaire à basse cadence. Les études ne montrent pas toutes un gain sur la cadence libre.", "En complément, genoux en bon état.", { etudes: [E.kristoffersen] }),
    "Force 5 × 5 min à 60 tr/min": f(3, "Appuyé et long : buste immobile, jambes qui poussent rond.", "Force tenue dans la durée, comme dans une longue côte. Bénéfice discuté selon les études.", "Cyclistes déjà réguliers, genoux en bon état.", { etudes: [E.nimmerichter, E.kristoffersen] }),
    "Vélocité 8 × 1 min à 110 tr/min": f(2, "Jambes rapides, bassin immobile : si tu rebondis sur la selle, ralentis un peu.", "Coordination et aisance à haute cadence.", "Pour tout le monde, idéal un jour tranquille."),
    "Vélocité en escalier": f(2, "La difficulté vient de la coordination, pas de la puissance.", "Apprend à tourner vite en restant souple.", "Pour tout le monde."),
    "Force et vélocité alternées": f(3, "Gros contraste entre pousser lentement et tourner vite.", "Travaille les deux extrêmes de la cadence.", "Cyclistes réguliers, genoux en bon état."),

    /* ----- les 15 séances ajoutées en v113 ----- */
    "Endurance zone 2 – 1 h 15": f(2, "Facile et régulier. Tu finis avec l’impression d’avoir pu continuer longtemps.", "Développe l’endurance de base ; à cette intensité, les graisses participent beaucoup à l’énergie. Facile à répéter souvent.", "Pour tout le monde : la majorité des sorties de la semaine peut ressembler à celle-ci.",
      { etudes: [E.achten, E.stoggl], adapte: "Les études donnent la zone d’intensité, pas cette séance précise ; 65 % du FTP est un repère choisi dans cette zone." }),
    "Endurance 1 h 30 avec sprints": f(3.5, "La sortie reste facile, sauf pendant les 9 sprints : là, tout ce que tu as, en restant 30 s.", "Entretient ou améliore le sprint sans transformer la sortie facile en séance épuisante.", "Cyclistes déjà à l’aise sur 1 h 30 ; en période calme ou en hiver.",
      { max: true, etudes: [E.almquist], adapte: "Même structure que l’étude (3 séries de 3 sprints, 4 min entre eux, 15 min entre séries). La puissance facile est donnée en % du FTP au lieu de la VO2max." }),
    "30/15 – 3 séries de 13": f(4.5, "La récupération de 15 s est trop courte pour souffler : le cœur reste très haut pendant toute la série.", "Beaucoup de temps près de ta consommation d’oxygène maximale ; peut faire progresser la puissance sur 20 min.", "Cyclistes bien entraînés et reposés ; 2 fois par semaine au plus.",
      { max: true, etudes: [E.ronnestad], adapte: "Dans l’étude, chacun réglait la puissance à l’effort maximal tenable. Ici : 120 % du FTP et 60 % pendant les 15 s. Baisse avec ▼ si tu ne finis pas la première série." }),
    "VO2max 4 × 4 min": f(4, "Respiration très forte à partir de la deuxième minute. Garde la même puissance du premier au dernier.", "Travaille la VO2max avec des efforts simples à suivre.", "Sportifs déjà réguliers ; 1 à 2 fois par semaine.",
      { max: true, etudes: [E.helgerud], adapte: "L’étude porte sur la course à pied et se règle sur la fréquence cardiaque. Ici : vélo, à 110 % du FTP." }),
    "Intervalles longs 4 × 8 min": f(4.5, "Dur mais régulier : le premier bloc doit sembler presque facile à la fin comparé au dernier.", "Cumule beaucoup de temps à haute intensité ; utile pour la VO2max et la puissance au seuil.", "Cyclistes entraînés ; une fois par semaine.",
      { max: true, etudes: [E.seiler], adapte: "L’étude demandait l’effort le plus fort tenable sur les 4 blocs. Ici : 104 % du FTP et 3 min de récupération (choix de l’application)." }),
    "5 × 5 min avec accélérations": f(4.5, "Dans chaque bloc, trois accélérations de 30 s : on ne récupère jamais vraiment entre elles.", "Passer plus de temps près de la VO2max qu’avec des blocs à puissance constante.", "Cyclistes bien entraînés, pour varier les séances de VO2max.",
      { max: true, etudes: [E.bossi], adapte: "L’étude faisait 6 blocs, à 100 % et 77 % de la puissance maximale aérobie. Ici : 5 blocs, à 122 % et 95 % du FTP (plus accessible)." }),
    "8 × 2 min 30 à haute puissance": f(5, "Chaque effort est très dur ; les 5 minutes faciles sont nécessaires.", "Améliore la puissance maximale aérobie et le contre-la-montre chez des cyclistes très entraînés.", "Cyclistes très entraînés. Commence par 5 répétitions (touche N pour passer la suite).",
      { max: true, etudes: [E.laursen], adapte: "L’étude réglait puissance et durée d’après un test en laboratoire. Ici : 2 min 30 à 120 % du FTP, récupération deux fois plus longue comme dans l’étude." }),
    "Contre-la-montre 8 × 4 min": f(4, "Allure d’un contre-la-montre : appuyée, posée, sans à-coups.", "Puissance tenue longtemps, pour le contre-la-montre et les longues côtes.", "Cyclistes entraînés qui préparent une course ou un triathlon.",
      { etudes: [E.stepto], adapte: "L’étude demandait environ 85 % de la puissance maximale aérobie. Ici : 100 % du FTP, plus facile ; 2 min de récupération (choix de l’application)." }),
    "Sprints 30 s × 6": f(4.5, "À fond dès le départ : la fin du sprint brûle beaucoup, la récupération paraît courte.", "Endurance à effort soutenu et tolérance à l’acide, avec très peu de temps d’effort.", "Personnes actives en bonne santé ; 2 à 3 fois par semaine au plus sur une courte période.",
      { max: true, etudes: [E.burgomaster], adapte: "Même format que l’étude (30 s à fond, 4 min de récupération), en effort libre : choisis ton braquet." }),
    "10 × 1 min – séance courte": f(3.5, "Minute dure mais pas à fond : tu dois pouvoir finir la dixième comme la première.", "Un gain aérobie net avec une séance courte.", "Quand tu as moins de 40 minutes ; convient pour débuter les intervalles intenses.",
      { max: true, etudes: [E.little], adapte: "Dans l’étude, 8 à 12 répétitions à la puissance maximale aérobie. Ici : 10 répétitions à 120 % du FTP." }),
    "20/10 – 2 séries de 8": f(5, "Quatre minutes qui paraissent très longues. Les derniers efforts sont vraiment pénibles.", "Sollicite à la fois le système aérobie et l’anaérobie.", "Sportifs entraînés en bonne santé, de temps en temps.",
      { max: true, etudes: [E.tabata], adapte: "L’étude faisait une série jusqu’à l’épuisement, à une intensité réglée en laboratoire. Ici : 2 séries en effort libre, avec échauffement." }),
    "Force au seuil 6 × 5 min à 60 tr/min": f(4, "Braquet lourd et souffle fort en même temps. Arrête au moindre mal aux genoux.", "Puissance en côte à basse cadence.", "Cyclistes entraînés, genoux en bon état, avant un objectif en montagne.",
      { etudes: [E.nimmerichter, E.kristoffersen], adapte: "L’étude faisait les blocs en côte, à une intensité mesurée en laboratoire. Ici : 95 % du FTP et 3 min de récupération (choix de l’application)." }),
    "Sweet spot 3 × 20 min": f(4.5, "Soutenu et très long : le dernier bloc demande de la tête. Mange et bois.", "Endurance près du seuil pour les longues montées et les courses.", "Cyclistes à l’aise en sweet spot 3 × 12 min ; une fois par semaine.",
      { etudes: [E.seiler], adapte: "Aucune étude solide ne teste cette séance précise : le « sweet spot » est surtout un usage d’entraîneurs. L’étude citée a testé 4 × 16 min, qui progressait moins que 4 × 8 min." }),
    "Puissance 12 × 30 s": f(4.5, "Chaque effort est très violent ; les longues récupérations permettent de recommencer.", "Puissance maximale et résistance à la répétition des attaques ; gains vus aussi en contre-la-montre.", "Cyclistes entraînés qui préparent des courses nerveuses.",
      { max: true, etudes: [E.laursen, E.stepto], adapte: "Les études donnaient une puissance très élevée mesurée en laboratoire. Ici : effort libre ; 4 min 30 de récupération comme dans la première étude." }),
    "Express 30 min – 2 sprints": f(2.5, "Presque tout est tranquille, sauf deux fois 20 secondes à fond absolu.", "Un coup de fouet pour la forme cardio avec très peu d’effort total.", "Quand on manque de temps ou d’envie ; personnes en bonne santé.",
      { max: true, etudes: [E.vollaard], adapte: "Les études utilisent une séance de 10 min ; ici l’échauffement et la fin sont allongés à 30 min." }),
    "Gravel – force sur piste 4 × 8 min": f(3.5, "Les jambes poussent lourd mais le souffle reste maîtrisé. Arrête au moindre mal aux genoux.", "Habitue à appuyer à basse cadence, comme dans le sable, la boue ou une montée caillouteuse.", "Cyclistes réguliers aux genoux en bon état, une fois par semaine avant un objectif gravel.",
      { adapte: "Séance composée par l’application, sans étude qui la teste telle quelle." }),
    "Gravel – relances 3 × 12 min": f(4, "Soutenu en continu ; chaque relance fait monter le souffle qui n’a pas le temps de redescendre.", "Relancer sans s’asphyxier, ce que demande un parcours qui casse le rythme.", "Cyclistes entraînés, une fois par semaine.",
      { adapte: "Séance composée par l’application, sans étude qui la teste telle quelle." }),
    "Gravel – longue 2 h 30 à secteurs": f(4, "Facile entre les secteurs, appuyé dedans. La difficulté vient surtout de la durée.", "Endurance longue et gestion de l’effort et du ravitaillement.", "Pour préparer une sortie ou une course gravel de plusieurs heures.",
      { adapte: "Séance composée par l’application, sans étude qui la teste telle quelle." })
  };
})();
const PRUDENCE_MAX = "Effort maximal : fais-le seulement en bonne santé et bien échauffé. Arrête en cas de douleur dans la poitrine, de malaise, de vertige ou d’essoufflement anormal. Reprise après une longue pause, problème de cœur ou doute : demande d’abord l’avis d’un médecin.";
