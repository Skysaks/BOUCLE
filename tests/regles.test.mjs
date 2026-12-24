// Moteur local : lecture du débrief, sujets, exercices et mémoire, sans navigateur ni réseau.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const lire = (f) => readFileSync(new URL(`../src/js/${f}.js`, import.meta.url), 'utf8');
const stock = {};
const ctx = vm.createContext({
  localStorage: { getItem: (k) => stock[k] ?? null, setItem: (k, v) => { stock[k] = v; } },
  document: { getElementById() {} },
});
vm.runInContext(`${['01-donnees', '02-etat', '03-utilitaires', '11-regles-locales'].map(lire).join('\n')}
globalThis.B = { EXAMPLE, PHASES, EXERCICES, lireDebrief, proposerSujets, repondreMemoire, exercicesPour, dbLocale };`, ctx);
const B = ctx.B;
const { reglage, temoin } = JSON.parse(readFileSync(new URL('./corpus-debriefs.json', import.meta.url), 'utf8'));
const trouve = (liste, phase) => liste.find((o) => o.phase === phase);

test('la saison d’exemple retrouve les phases et les sens étiquetés', () => {
  for (const d of B.EXAMPLE.debriefs) {
    const lus = B.lireDebrief(d.text, B.EXAMPLE.observations, d.opponent);
    for (const ref of B.EXAMPLE.observations.filter((o) => o.debriefId === d.id)) {
      assert.ok(lus.some((o) => o.phase === ref.phase && o.valence === ref.valence), `${d.opponent} : ${ref.phase} ${ref.valence}`);
    }
  }
});

test('le vocabulaire ne régresse pas', () => {
  const juste = (corpus) => corpus.filter(([t, phase, sens]) => trouve(B.lireDebrief(t), phase)?.valence === sens).length;
  assert.ok(juste(reglage) >= 18, `réglage : ${juste(reglage)} sur ${reglage.length}`);
  assert.ok(juste(temoin) >= 9, `témoin : ${juste(temoin)} sur ${temoin.length}`);
});

test('le texte du coach est gardé mot pour mot', () => {
  const [o] = B.lireDebrief('Nos deux centraux jouent long sous la pression.');
  assert.equal(o.text, 'Nos deux centraux jouent long sous la pression.');
});

test('un débrief vide ou trop court ne produit rien', () => {
  assert.equal(B.lireDebrief('').length, 0);
  assert.equal(B.lireDebrief('Bon match. Merci.').length, 0);
});

test('l’adversaire n’est pas pris pour un joueur', () => {
  const lus = B.lireDebrief('On perd le ballon côté droit et Garonne nous contre avec Malik battu.', [], 'AS Garonne');
  assert.deepEqual([...lus[0].players], ['Malik']);
});

test('trois sujets au plus, sans reprendre un sujet déjà traité', () => {
  const { observations, debriefs, topics } = B.EXAMPLE;
  const neufs = B.proposerSujets(observations, debriefs, []);
  assert.equal(neufs.length, 3);
  assert.ok(neufs.every((t) => B.PHASES.includes(t.phase) && t.evidenceIds.length));
  const suite = B.proposerSujets(observations, debriefs, topics);
  assert.deepEqual([...suite].map((t) => t.phase), ['Finition']);
});

test('chaque thème donne trois approches complètes', () => {
  for (const [nom, liste] of Object.entries(B.EXERCICES)) {
    assert.deepEqual([...liste].map((e) => e.approach), ['decouverte', 'repetition', 'realisme'], nom);
    for (const e of liste) {
      for (const k of ['title', 'setup', 'constraint', 'expected', 'why', 'success', 'tradeoff']) assert.ok(e[k], `${nom} ${k}`);
      assert.equal(e.cues.length, 3);
    }
  }
});

test('la mémoire cite les matchs et avoue quand elle ne sait pas', () => {
  const r = B.repondreMemoire('Contre les 4-4-2, que faire du pressing ?', B.EXAMPLE);
  assert.match(r, /AS Garonne/);
  assert.doesNotMatch(r, /Stade Minimois/);
  assert.match(B.repondreMemoire('Contre les 5-3-2 ?', B.EXAMPLE), /Rien dans la mémoire/);
});

test('la mémoire locale survit à un rechargement', async () => {
  await B.dbLocale().doc('debriefs/x1').set({ opponent: 'Racing' });
  let vus = [];
  B.dbLocale().collection('debriefs').onSnapshot((s) => { vus = s.docs.map((d) => d.data().opponent); });
  assert.ok(vus.includes('Racing'));
});
