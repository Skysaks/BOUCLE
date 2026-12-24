/* ---------- moteur local : lecture du débrief, sujets, exercices et mémoire, par règles, sans IA ---------- */
const plat = s => String(s??"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[’‘]/g,"'");

/* Thèmes de jeu : le mot-clé trouvé donne la phase, le principe, le sujet et l'indicateur à compter. */
const THEMES = [
  {id:"cpa", phase:"CPA", rx:/\b(corners?|coups? francs?|coups? de pied arretes?|cpa|penaltys?|touches? longues?|(?:deuxieme|second|premier) poteau)\b/g, poids:4, principe:"Marquage sur coup de pied arrêté", sujet:"Défendre les coups de pied arrêtés", kpi:"Duels gagnés / corners concédés"},
  {id:"sortie", phase:"Construction", rx:/\b(sorties? (?:courtes?|de pressing|de balle|propres?)|casser leur pression|relances?|ressort\w*|jou(?:e|ent|ait|aient|ons) long|dos au jeu|(?:nos|notre|les) centr(?:aux|al) (?:jou|relanc)\w*|construction|(?:leur|leurs)[^.]{0,30}press\w*|pression de leur|creer un angle|cache derriere)\b/g, poids:3, principe:"Créer un joueur libre", sujet:"Sortir proprement sous pression", kpi:"Sorties réussies / tentatives face au pressing"},
  {id:"perte", phase:"Transition défensive", rx:/\b((?:a|apres) la perte|(?:une|chaque|apres une) perte|pertes?|ballons? perdus?|on perd le ballon|revien\w* (?:tres )?vite|en revenant|(?:pas|jamais) (?:rentres?|revenus?|replaces?)|(?:nous|on se fait) contr\w*|contre-attaques? adverses?|repli\w*|rest defence|contre-press\w*|(?:deux|trois|2|3) contre (?:deux|trois|2|3)|personne ne couvre|couverture|latera\w* (?:droit |gauche )?(?:mont\w*|restent hauts?)|mont\w* ensemble|recuperations? en moins)\b/g, poids:3, principe:"Garder une couverture à la perte", sujet:"Couvrir derrière à la perte", kpi:"Récupérations en moins de 5 s / pertes"},
  {id:"pressing", phase:"Pressing", rx:/\b((?:nos|notre|on|nous)[^.]{0,28}press\w*|etouff\w*|dans leur camp|pressing haut|declench\w*|sort\w* trop tard|cadrer? le porteur)\b/g, poids:3, principe:"Presser ensemble", sujet:"Déclencher le pressing ensemble", kpi:"Pressings à trois joueurs ou plus / déclenchements"},
  {id:"finition", phase:"Finition", rx:/\b(frappes?|occasions?|centres? en retrait|dernier geste|dernieres? passes?|cadr(?:e|ee|ees|er)|finition|debordements?|buts? sur|face a face|devant le but)\b/g, poids:3, principe:"Finir l'action dans la surface", sujet:"Finir les situations créées", kpi:"Frappes cadrées / entrées dans la surface"},
  {id:"offensive", phase:"Transition offensive", rx:/\b(recuperations? hautes?|(?:on|nous) (?:recuper\w*|part en contre|partait en contre|partons en contre)|des la recuperation|projections?|se projet\w*|a la recuperation|en contre-attaque)\b/g, poids:3, principe:"Jouer vers l'avant à la récupération", sujet:"Jouer vers l'avant dès la récupération", kpi:"Premières passes vers l'avant réussies / récupérations"},
  {id:"bloc", phase:"Défense organisée", rx:/\b(bloc|entre nos lignes|coulisse\w*|marquage|deuxiemes? ballons?|profondeur|dans notre dos|duels? defensifs?|bloc bas)\b/g, poids:2, principe:"Rester compacts", sujet:"Fermer l'intérieur en bloc", kpi:"Passes reçues entre nos lignes / attaques placées adverses"},
  {id:"progression", phase:"Progression", rx:/\b(entre les lignes|entre leurs lignes|renversements?|changements? de jeu|jeu vers l'avant|avancer dans l'axe|appuis?|troisieme homme)\b/g, poids:2, principe:"Trouver un relais entre les lignes", sujet:"Trouver un relais entre les lignes", kpi:"Passes reçues entre les lignes / possessions placées"},
  {id:"gestion", phase:"Gestion du match", rx:/\b(fin de match|dernier quart d'heure|derniers? minutes?|menait|menions|cartons?|nerv\w*|concentration|remplacements?|rythme|fatigu\w*)\b/g, poids:1, principe:"Gérer les temps faibles", sujet:"Gérer les temps faibles", kpi:"Occasions concédées après la 75e minute"}
];
const POSITIF = /\b(mieux(?! defend)|compacts?|soignee?s?|beaux?|belles?|bonnes?|sauve\w*|etouff\w*|on marque|ouvert le score|(?:ca|cela) pass\w*|tranquill\w*|disponible|juste|remarquable\w*|a mis (?:les|deux|son|le)|toujours couvert\w*|serein\w*|reste\w* (?:compacts?|solides?|calmes?|en place)|propre\w*|coordonn\w*|superbe\w*|plus vite|rapide\w*|rien lache|maitris\w*|reuss\w*|bien|fonctionn\w*|solides?|efficaces?|progress\w*|gagn\w*|super|excellent\w*|tres bon\w*|buts? sur centres?|recuperations? en moins|a permis|enfin|plus rapides?)\b/g;
const NEGATIF = /\b(souffert|aurait du|aurions du|n'(?:a|ont|est|etait|etaient|avons|arriv\w*)[^.]{0,14}(?:pas|jamais|plus|personne)|ralenti\w*|coupe en deux|pris (?:le|un) |battus?|en retard|panique\w*|oubli\w*|debord\w* (?:par|sur)|deconcentr\w*|souffr\w*|pertes?|perd\w*|perdu\w*|expos\w*|cache|encaiss\w*|trop|personne|manqu\w*|difficil\w*|dos au jeu|en retard|ne couvre|seuls?|rat\w*|fautes?|subi\w*|subit|mal|contrent|contre a contre|(?:deux|trois|2|3) contre (?:deux|trois|2|3)|le but vient|jou(?:ait|ent|e) long|faibles?|lents?|aucun\w*|pas assez|jamais)\b/g;
const compte = (s,rx) => (s.match(rx)||[]).length;
const VIDES = new Set("le la les un une des on nous nos notre leur leurs ils elles il elle en sur par dans quand encore deux trois quatre premiere deuxieme sept six sorties sortie mais et avec sans apres avant pour contre tres trop bien mal aussi puis enfin mt".split(" "));

function joueursCites(phrase, connus){
  const out=new Set(), mots=phrase.match(/[A-Za-zÀ-ÿ'’-]+/g)||[];
  mots.forEach((m,i)=>{ if(connus.has(m)) out.add(m); else if(i>0 && /^[A-ZÀ-Ý][a-zà-ÿ]{2,}$/.test(m) && !VIDES.has(plat(m))) out.add(m); });
  const p=plat(phrase);
  if(/\bcentra(ux|l)\b/.test(p)) out.add("Centraux");
  if(/\blateraux\b/.test(p)) out.add("Latéraux");
  if(/\b(notre )?gardien\b/.test(p)) out.add("Gardien");
  return [...out].slice(0,6);
}

/** Découpe un débrief libre en observations. Garde les mots du coach, ne reformule pas. */
function lireDebrief(texte, historique=[], adversaire=""){
  const phrases=String(texte||"").replace(/\s+/g," ").split(/(?<=[.!?…])\s+|\s*;\s*|\n+/).map(s=>s.trim()).filter(Boolean);
  const connus=new Set(historique.flatMap(o=>o.players||[]).filter(n=>/^[A-ZÀ-Ý][a-zà-ÿ]+$/.test(n) && !["Centraux","Latéraux","Gardien","Attaquants"].includes(n)));
  const adv=new Set((adversaire||"").split(/\s+/));
  phrases.forEach(p=>(p.match(/[A-Za-zÀ-ÿ'’-]+/g)||[]).forEach((m,i)=>{ if(i>0 && /^[A-ZÀ-Ý][a-zà-ÿ]{2,}$/.test(m) && !VIDES.has(plat(m)) && !adv.has(m)) connus.add(m); }));
  adv.forEach(m=>connus.delete(m));
  let periode="", dernier=null; const out=[];
  for(const phrase of phrases){
    const morceaux=phrase.split(/,?\s+(?=(?:mais|par contre|en revanche|sauf que)\s)/i);
    for(let m of morceaux){
      m=m.replace(/^(mais|par contre|en revanche|sauf que)[\s,]+/i,"").replace(/[.!…]+$/,"").trim();
      const p=plat(m);
      if(/\b(premiere|1re) (mi-temps|periode|mt)\b|\ben premiere\b/.test(p)) periode="1re MT";
      if(/\b(deuxieme|seconde|2e) (mi-temps|periode|mt)\b|\ben (deuxieme|seconde)\b/.test(p)) periode="2e MT";
      const minute=p.match(/\b(\d{1,2})e? ?min(?:ute)?s?\b/);
      if((m.match(/[A-Za-zÀ-ÿ]+/g)||[]).length<4) continue;
      const notes=THEMES.map(t=>({t, n:compte(p,t.rx)*t.poids})).sort((a,b)=>b.n-a.n);
      const theme=notes[0].n ? notes[0].t : dernier;
      if(notes[0].n) dernier=theme;
      const plus=compte(p,POSITIF), moins=compte(p,NEGATIF);
      const [corps,...reste]=m.split(/\s+:\s+/);
      const cause=reste.length && corps.split(" ").length>=4 ? reste.join(" : ") : ((m.match(/\b(?:parce qu[e'’]\s*|car |à cause d[e'’]\s*)(.+)$/i)||[])[1]||"");
      out.push({
        phase: theme?theme.phase:"Gestion du match", principle: theme?theme.principe:"", players: joueursCites(m,connus).filter(n=>!adv.has(n)),
        period: minute?`minute ${minute[1]}`:(theme&&theme.id==="cpa"&&!/mi-temps|en (premiere|deuxieme|seconde)/.test(p)?"":periode),
        valence: plus>moins?"+":"-", doute: plus===moins, text: m.charAt(0).toUpperCase()+m.slice(1)+".", hypothesis: cause&&plus<=moins?cause.charAt(0).toUpperCase()+cause.slice(1)+".":"",
        certainty: plus===moins||/\b(je crois|peut-etre|il me semble|pas sur|l'impression|je pense)\b/.test(p)?"basse":/\d|\b(vraiment|toujours|systemat\w*|deux fois|trois fois|tout de suite|a chaque)\b/.test(p)?"haute":"moyenne"
      });
    }
  }
  return out.slice(0,20);
}

function themeDe(x){
  const p=plat([x.title,x.text,x.summary,x.principle,x.problem].filter(Boolean).join(" . "));
  const notes=THEMES.map(t=>({t, n:compte(p,t.rx)*t.poids + (t.phase===x.phase?5:0)})).sort((a,b)=>b.n-a.n);
  return notes[0].n?notes[0].t:null;
}

/** Trois sujets au plus : le nombre de matchs concernés passe avant le nombre de phrases. */
function proposerSujets(observations, debriefs, dejaTraites){
  const pris=new Set(dejaTraites.map(t=>(themeDe(t)||{}).id)), date=id=>(debriefs.find(d=>d.id===id)||{}).date||"";
  const dernier=debriefs.map(d=>d.date||"").sort().pop()||"", groupes=new Map();
  observations.forEach(o=>{ const t=themeDe(o); if(!t||pris.has(t.id)) return; (groupes.get(t)||groupes.set(t,[]).get(t)).push(o); });
  return [...groupes].map(([t,obs])=>{
    const matchs=new Set(obs.map(o=>o.debriefId)).size, moins=obs.filter(o=>o.valence==="-").length, neg=moins*2>=obs.length;
    const recent=[...obs].sort((a,b)=>date(b.debriefId).localeCompare(date(a.debriefId)));
    const cite=(neg?recent.find(o=>o.valence==="-"):recent[0])||recent[0];
    return {note:matchs*4+moins*2+(recent.some(o=>date(o.debriefId)===dernier)?2:0),
      title:neg?t.sujet:"Consolider : "+t.sujet.charAt(0).toLowerCase()+t.sujet.slice(1), phase:t.phase, valence:neg?"-":"+", kpi:t.kpi, evidenceIds:recent.map(o=>o.id),
      summary:`${obs.length} observation${obs.length>1?"s":""} sur ${matchs} match${matchs>1?"s":""}${neg?`, dont ${moins} problème${moins>1?"s":""}`:""}. Dernière en date : « ${cite.text.replace(/\.$/,"")} ».`};
  }).sort((a,b)=>b.note-a.note).slice(0,3).map(({note,...t})=>t);
}

/* Banque d'exercices : trois approches par thème. Point de départ, à valider par un entraîneur diplômé. */
const EX=(approach,title,setup,constraint,expected,why,success,tradeoff,cues)=>({approach,title,setup,constraint,expected,why,success,tradeoff,cues});
const EXERCICES = {
  sortie:[
    EX("decouverte","Jeu de position 4 contre 4 + 3","30 × 25 m, 4 contre 4 et 3 jokers, 5 × 3 min, récupération 1 min.","Réception orientée obligatoire pour le joker central.","Les porteurs trouvent seuls le joueur libre derrière la première pression.","Le surnombre laisse chercher la solution sans la donner.","Au moins 8 passes trouvées vers le joker central par série.","Peu de lien avec les distances réelles du match.",["Regarde avant de recevoir","Oriente ton corps","Trouve le troisième"]),
    EX("repetition","Rondo 4 contre 2, 6 au centre","12 × 12 m, 4 contre 2 avec le 6 au centre, 6 × 2 min.","Point bonus si le 6 reçoit de profil et rejoue vers l'avant.","Le 6 se démarque de l'ombre du pressant et reçoit de profil.","Beaucoup de répétitions du même geste sous pression courte.","6 réceptions orientées sur 10.","Fatigue mentale rapide : séries courtes.",["Sors de l'ombre","Profil ouvert","Joue vite devant"]),
    EX("realisme","6 et gardien contre 4 pressants","Demi-terrain, 7 contre 4, deux mini-buts à 45 m, 5 × 4 min.","But valable seulement après une passe reçue par le 6 ; 3 touches maximum pour les centraux.","L'équipe attire puis ressort par le 6 ou le latéral opposé.","Reproduit la première pression rencontrée en match.","6 sorties réussies sur 10 tentatives en fin d'exercice.","Risque de forcer la sortie courte quand le jeu long est meilleur.",["Attire, puis joue","Reçois de profil","Change de côté"])],
  perte:[
    EX("decouverte","7 contre 7 à deux ballons","45 × 35 m, 7 contre 7, second ballon lancé par le coach à la perte, 4 × 4 min.","Aucune : le coach relance où l'équipe est mal placée.","Les joueurs découvrent qui doit rester derrière le ballon.","L'erreur de placement est punie tout de suite, sans consigne.","Moins de 2 buts encaissés par série.","Désordre volontaire, à cadrer en temps.",["Qui reste ?","Ferme l'axe","Communique"]),
    EX("repetition","7 contre 7 + 2, règle des 5 secondes","40 × 35 m, 7 contre 7 et 2 jokers, 4 × 4 min, récupération 1 min.","Point bonus pour une récupération en moins de 5 s ; un seul latéral au-delà du ballon.","Pression immédiate sur le porteur et couverture derrière.","Multiplie les pertes pour automatiser la réaction.","1 récupération sur 2 en moins de 5 s.","Moins de monde dans la surface adverse.",["Premier : presse","Deuxième : ferme l'axe","Un latéral reste"]),
    EX("realisme","Attaque placée 8 contre 6, retour 3 contre 2","Deux tiers de terrain, 8 contre 6, contre adverse vers le grand but, 6 × 3 min.","Trois joueurs obligatoires derrière le ballon.","L'équipe attaque en gardant une supériorité derrière.","Reproduit la situation de contre subie en match.","Aucun contre à égalité numérique sur les deux dernières séries.","Attaque moins fournie, à assumer.",["Trois derrière","Retarde le porteur","Oriente vers la ligne"])],
  cpa:[
    EX("decouverte","Corners en jeu libre, 8 contre 8","Surface réelle, 8 contre 8, 10 corners par côté, rotation des rôles.","L'équipe choisit seule son organisation entre deux séries.","Les joueurs identifient la zone faible et s'y répartissent.","L'organisation est mieux tenue quand elle vient du groupe.","Moins de 3 ballons touchés en premier par l'adversaire sur 10.","Temps d'échange à limiter.",["Qui prend la zone ?","Parlez","Attaquez le ballon"]),
    EX("repetition","Duel au second poteau","Demi-surface, 2 contre 2 sur ballons brossés, 4 × 8 ballons.","Départ dans le dos de l'adversaire direct.","Le défenseur garde le contact visuel et attaque le ballon.","Isole le duel perdu en match.","6 duels gagnés sur 8.","Charge de sauts : pas la veille du match.",["Vois ballon et joueur","Pars avant lui","Dégage haut"]),
    EX("realisme","Corners adverses réels, puis contre","Terrain réel, 11 contre 9, corners des trois derniers adversaires, 12 ballons.","Le jeu continue 10 s après le dégagement.","Zone tenue, premier ballon gagné, sortie rapide.","Mêmes trajectoires et même nombre de joueurs qu'en match.","Aucun but et 3 sorties propres sur 12.","Demande un tireur régulier.",["Zone d'abord","Premier ballon","Sortez vite"])],
  pressing:[
    EX("decouverte","4 contre 4 à quatre buts","30 × 25 m, 4 contre 4, deux buts par équipe, 5 × 3 min.","Un but après récupération haute vaut 2.","L'équipe trouve seule quand sortir ensemble.","Les quatre buts obligent à choisir un côté.","3 récupérations hautes par série.","Peu de repères de poste.",["Ensemble ou pas","Ferme un côté","Avance au contrôle"]),
    EX("repetition","Déclencheur : passe en retrait","45 × 40 m, 6 contre 6, 6 × 2 min.","Tous avancent de 10 m sur chaque passe en retrait adverse.","Premier joueur sur le porteur, les autres ferment les lignes.","Un seul déclencheur, répété jusqu'à l'automatisme.","8 déclenchements collectifs sur 10.","Laisse de l'espace dans le dos.",["Passe en retrait : go","Cadre le porteur","Ferme l'intérieur"]),
    EX("realisme","Bloc haut 8 contre 8 + gardien","Demi-terrain plus 10 m, 8 contre 8, relance du gardien adverse, 5 × 4 min.","Récupération sous 8 s, sinon repli derrière la ligne médiane.","L'équipe presse ensemble puis sait renoncer.","Reproduit la relance adverse et le choix de rester haut.","4 pressings sur 10 suivis d'une récupération.","Exigeant : loin du match.",["Tous ou personne","8 secondes","Repli si battu"])],
  finition:[
    EX("decouverte","5 contre 4 vers la surface","35 × 40 m, 5 contre 4 et gardien, 8 attaques par équipe.","Aucune limite de touches.","Les attaquants trouvent la meilleure position de frappe.","Le surnombre crée la situation, le choix reste libre.","5 frappes cadrées sur 8 attaques.","Défenseurs souvent battus : tourner les rôles.",["Lève la tête","Attaque l'espace","Choisis tôt"]),
    EX("repetition","Centre en retrait, trois courses","Surface réelle, vagues de 4, 6 ballons par côté.","Une course au premier poteau, une au point de penalty, une au second.","Les trois zones sont occupées à chaque centre.","Fixe les courses autour d'un même centre.","7 frappes cadrées sur 12.","Peu d'opposition.",["Trois zones","Course tardive","Cadre d'abord"]),
    EX("realisme","Attaque-défense 7 contre 6, 12 secondes","Demi-terrain, 7 contre 6 et gardien, 5 × 3 min.","Frappe obligatoire en moins de 12 s après l'entrée dans le dernier tiers.","Décision rapide dans la surface malgré l'opposition.","Même densité et même urgence qu'en match.","1 but toutes les 4 attaques.","Peut pousser à frapper trop tôt.",["Entre vite","Remise en retrait","Suis le ballon"])],
  offensive:[
    EX("decouverte","Trois zones, récupérer et sortir","45 × 30 m en 3 zones, 6 contre 6, 5 × 3 min.","But doublé si le ballon change de zone en moins de 5 s.","Les joueurs cherchent la première passe vers l'avant.","La règle récompense la vitesse sans imposer le chemin.","4 sorties de zone rapides par série.","Jeu haché au début.",["Regarde devant","Écarte-toi","Accompagne"]),
    EX("repetition","Récupération puis passe verticale","30 × 20 m, 5 contre 3, 8 × 90 s.","La première passe après récupération doit aller vers l'avant.","Appui immédiat, soutien, course en profondeur.","Répète le premier geste après la récupération.","7 premières passes réussies sur 10.","Peut faire oublier la conservation.",["Devant d'abord","Appui-soutien","Cours au-delà"]),
    EX("realisme","Bloc médian, départ à 40 m","Trois quarts de terrain, 9 contre 9, 5 × 4 min.","10 s pour finir après la récupération.","Sortie rapide avec au moins trois joueurs.","Reproduit les récupérations médianes du match.","1 frappe sur 3 récupérations.","Équipe étirée si la frappe manque.",["Trois joueurs","Largeur opposée","Finis l'action"])],
  bloc:[
    EX("decouverte","6 contre 6, but intérieur","40 × 35 m, 6 contre 6, porte centrale à défendre, 5 × 3 min.","But par la porte centrale vaut 3, ailleurs 1.","Le bloc se resserre de lui-même vers l'axe.","Le barème montre où est le danger.","Moins de 2 passes par la porte par série.","Couloirs concédés.",["Serrez l'axe","Avancez ensemble","Parlez"]),
    EX("repetition","Coulissement en deux lignes","50 × 25 m, 8 défenseurs contre 8 passeurs, 6 × 2 min.","10 m maximum entre les deux lignes.","Les lignes coulissent à la vitesse du ballon.","Isole les distances, sans duel.","Aucune passe entre les lignes sur 10 circulations.","Peu de duels.",["10 m","Vitesse du ballon","Regarde ton dos"]),
    EX("realisme","Bloc 9 contre 10, attaque placée","Demi-terrain, 9 contre 10, 5 × 4 min.","But adverse doublé après une passe reçue entre les lignes.","Compacité tenue malgré l'infériorité.","Même circulation adverse qu'en match.","Moins de 3 passes entre les lignes par série.","Peu de travail avec ballon.",["Compacts","Sortez au contrôle","Couvrez"])]
};
EXERCICES.progression=EXERCICES.sortie; EXERCICES.gestion=EXERCICES.bloc;
function exercicesPour(dec){
  const t=themeDe(dec)||THEMES[1], ref=t.id==="sortie"||t.id==="perte";
  return EXERCICES[t.id].map(o=>({...o, cues:[...o.cues], fromGraph:ref}));
}

/** Répond en citant les débriefs. Aucune génération : recherche, comptage, citation. */
function repondreMemoire(question, {debriefs, observations, decisions}){
  const q=plat(question), forme=(question.match(/\d-\d-\d(?:-\d)?/)||[])[0]||"", freq=/\b(souvent|reviennent|revient|recurrent\w*|principaux|depuis le debut)\b/.test(q);
  const themes=THEMES.map(t=>({t,n:compte(q,t.rx)+(q.includes(plat(t.phase))?2:0)+(t.id==="sortie"&&/pressing/.test(q)?1:0)})).filter(x=>x.n).sort((a,b)=>b.n-a.n).map(x=>x.t);
  const noms=[...new Set(observations.flatMap(o=>o.players||[]))].filter(n=>q.split(/[^a-z]+/).includes(plat(n)));
  const deb=id=>debriefs.find(d=>d.id===id)||{}, quand=o=>deb(o.debriefId).date||"";
  let obs=observations.filter(o=>(!forme||deb(o.debriefId).shape===forme)&&(!noms.length||noms.some(n=>(o.players||[]).includes(n))));
  if(themes.length&&!freq) obs=obs.filter(o=>{ const t=themeDe(o); return t&&themes.includes(t); });
  obs=[...obs].sort((a,b)=>quand(a).localeCompare(quand(b)));
  const L=[], cite=o=>`${fmtDate(quand(o))}, ${deb(o.debriefId).opponent||"match"} : ${o.text}`;
  if(!observations.length) return "La mémoire est vide. Faites un premier débrief, puis reposez la question.";
  if(freq){
    const g=new Map(); obs.filter(o=>o.valence==="-").forEach(o=>{ const t=themeDe(o); if(t) (g.get(t)||g.set(t,[]).get(t)).push(o); });
    const rang=[...g].map(([t,l])=>({t,l,m:new Set(l.map(o=>o.debriefId)).size})).sort((a,b)=>b.m-a.m||b.l.length-a.l.length).slice(0,3);
    if(!rang.length) return "Aucun problème noté pour ce filtre.";
    L.push("Les problèmes les plus fréquents, comptés en matchs :"); rang.forEach((r,i)=>L.push(`${i+1}. ${r.t.sujet} : ${r.m} match${r.m>1?"s":""}. Dernier exemple, ${cite(r.l[r.l.length-1])}`));
    return L.join("\n");
  }
  const decs=decisions.filter(d=>{ const t=themeDe(d); return !themes.length||(t&&themes.includes(t)); });
  if(!obs.length&&!(themes.length&&decs.length)) return `Rien dans la mémoire${forme?` contre un ${forme}`:""}${noms.length?` sur ${noms.join(", ")}`:""}. Notez-le au prochain débrief pour pouvoir répondre.`;
  const plus=obs.filter(o=>o.valence==="+"), moins=obs.filter(o=>o.valence==="-");
  if(moins.length){ L.push("Ce qui a posé problème :"); moins.slice(-4).forEach(o=>L.push("− "+cite(o))); }
  if(plus.length){ L.push((L.length?"\n":"")+"Ce qui a semblé fonctionner :"); plus.slice(-4).forEach(o=>L.push("+ "+cite(o))); }
  if(themes.length&&decs.length){ L.push("\nCe que nous avons essayé :"); decs.slice(0,2).forEach(d=>L.push(`• ${d.title}. ${d.intervention?`Travaillé avec « ${d.intervention.title} »${d.workedAt?` le ${fmtDate(d.workedAt)}`:""}. `:""}Revues : ${(d.reviews||[]).filter(r=>r.verdict&&r.verdict!=="na").map(r=>`${r.verdict}${r.count?` (${r.count})`:""}`).join(", ")||"aucune"}.`)); }
  if(new Set(obs.map(o=>o.debriefId)).size<3) L.push("\nMoins de trois matchs concernés : à prendre comme une piste.");
  return L.join("\n");
}

/* ---------- mémoire du navigateur : même interface que la base partagée ---------- */
const CLE_LOCALE="boucle-memoire-v1";
function dbLocale(){
  const COLS=["debriefs","observations","topics","decisions"], abonnes=[];
  const neuf=()=>{ const m={"meta/team":{...EXAMPLE.team}}; COLS.forEach(c=>EXAMPLE[c].forEach(({id,...x})=>{ m[c+"/"+id]=x; })); return JSON.parse(JSON.stringify(m)); };
  let m=null; try{ m=JSON.parse(localStorage.getItem(CLE_LOCALE)||"null"); }catch(e){}
  if(!m||typeof m!=="object") m=neuf();
  const vue=k=>k.includes("/")?{exists:!!m[k], data:()=>m[k]}:{docs:Object.keys(m).filter(x=>x.startsWith(k+"/")).map(x=>({id:x.slice(k.length+1), data:()=>m[x]}))};
  const garder=()=>{ try{ localStorage.setItem(CLE_LOCALE,JSON.stringify(m)); }catch(e){ S.sansStockage=true; } };
  const change=k=>{ garder(); abonnes.filter(a=>a.k===k||a.k===k.split("/")[0]).forEach(a=>a.f(vue(a.k))); };
  const suivre=k=>f=>{ abonnes.push({k,f}); f(vue(k)); };
  const doc=k=>({id:k.split("/")[1], onSnapshot:suivre(k), set:async v=>{ m[k]=JSON.parse(JSON.stringify(v)); change(k); }, update:async v=>{ m[k]={...m[k],...JSON.parse(JSON.stringify(v))}; change(k); }, delete:async()=>{ delete m[k]; change(k); }});
  let n=0;
  return {doc, collection:c=>({onSnapshot:suivre(c), doc:id=>doc(c+"/"+(id||Date.now().toString(36)+(n++).toString(36)+Math.random().toString(36).slice(2,6)))}),
    reinitialiser(){ m=neuf(); garder(); abonnes.forEach(a=>a.f(vue(a.k))); }};
}
