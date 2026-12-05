// English / French. The choice is kept on the phone; the first visit follows the phone's language.
const DICT = {
  en: {
    'title.sub': 'Puzzle 01 — The Clockmaker\'s Chest',
    'how.turn': '<b>Swipe or two fingers</b> turn the chest · pinch to zoom',
    'how.face': '<b>Triple tap</b> to face a side · again to go back',
    'how.slide': '<b>One finger</b> slides a part along its groove',
    'how.tap': '<b>Tap</b> to press, turn or switch',
    'how.keep': '<b>Drag an object off the screen</b> to keep it',
    'mode.apprentice': 'Apprentice', 'mode.craftsman': 'Craftsman', 'mode.master': 'Master',
    'blurb.apprentice': 'Unlimited hints', 'blurb.craftsman': 'A code · 3 hints', 'blurb.master': '3 dials · no hints · a trap',
    'best': 'Best {t}',
    'load.0': 'Opening the workshop', 'load.1': 'Sanding the walnut', 'load.2': 'Cutting the key', 'load.3': 'Oiling the hinges', 'load.4': 'Polishing the brass',
    'load.ready': 'Ready', 'load.failed': 'Could not load the chest. Check your connection and reload.',
    'level': '01 · {mode}',
    'skip': 'Skip', 'menu': 'Main menu', 'ok': 'OK', 'try': 'Try {mode}',
    'win.solved': 'SOLVED', 'win.master': 'MASTER',
    'win.stats': '{mode} · {t} · {hints}', 'hints.one': '1 hint', 'hints.many': '{n} hints', 'win.record': ' · New record!',
    'plate.apprentice.title': 'Bizzee Brain', 'plate.apprentice.note': 'Every secret has a mechanism.',
    'plate.craftsman.title': 'Set the dial to', 'plate.craftsman.note': '— the Clockmaker',
    'plate.master.title': 'Set the dials, left to right', 'plate.master.note': 'The true lock lies behind.',
    'start.normal': 'Open the chest.', 'start.master': 'Master mode. No hints. Nothing is what it seems.',
    'still.loading': 'Still loading the chest…',
    'view.face': 'Face view', 'view.start': 'Start view',
    'strip.loose': 'This strip feels a little loose…',
    'gears': 'Gears turn somewhere inside…',
    'panel.moves': 'The side panel moves now.', 'panel.stuck': 'The side panel won\'t budge.',
    'key.found': 'A brass key. Drag it off the screen to keep it.',
    'lock.locked': 'Locked. There\'s a keyhole…', 'lock.decor': 'This keyhole is only decoration…',
    'lock.fake.master': 'The key slides in… but it will not turn. A fake!', 'lock.fake': 'The key won\'t go in. This keyhole is a fake.',
    'lock.real.master': 'This one turns smoothly…', 'lock.real': 'The key slides in.',
    'blocked': 'Something inside is blocking it.',
    'dial.found': 'There\'s a little brass dial under it.', 'compartment': 'A hidden compartment!',
    'bag.added': 'Key added to your bag.', 'bag.howto': 'Drag it off the screen to keep it.', 'wrong.place': 'That doesn\'t go there.',
    'hint.none': 'No hints left. Trust your hands.',
    'hint.0': ['The chest isn\'t as solid as it looks.', 'One of the strips on the front sits in a groove.', 'Slide the light wooden strip on the front to the right.'],
    'hint.1.code': ['You uncovered a numbered brass dial.', 'Clockmakers sign the underside of their work.', 'Turn the chest upside down: the plate underneath gives the number. Tap the dial until it points to it.'],
    'hint.1': ['You uncovered something under the strip.', 'Small brass dials can be turned.', 'Tap the brass dial.'],
    'hint.2': ['Gears turned inside. Look around the chest.', 'Check the right-hand side of the chest.', 'Slide the right side panel toward the back.'],
    'hint.3': ['Something is resting on the velvet.', 'That key looks useful.', 'Drag the key off the screen to keep it.'],
    'hint.4.master': ['Two keyholes… only one is true.', 'Read the plate under the chest again.', 'Use the keyhole on the back of the chest.'],
    'hint.4': ['Where does a key go?', 'The brass plate on the front has a keyhole.', 'Drag the key from your bag onto the keyhole.'],
    'hint.5': ['Almost there.', 'A key needs to turn.', 'Tap the key.'],
  },
  fr: {
    'title.sub': 'Énigme 01 — Le coffre de l\'horloger',
    'how.turn': '<b>Glisse ou deux doigts</b> pour tourner le coffre · pince pour zoomer',
    'how.face': '<b>Triple tap</b> pour voir un côté de face · encore pour revenir',
    'how.slide': '<b>Un doigt</b> fait glisser une pièce dans sa rainure',
    'how.tap': '<b>Tape</b> pour appuyer, tourner ou basculer',
    'how.keep': '<b>Fais glisser un objet hors de l\'écran</b> pour le garder',
    'mode.apprentice': 'Apprenti', 'mode.craftsman': 'Artisan', 'mode.master': 'Maître',
    'blurb.apprentice': 'Indices illimités', 'blurb.craftsman': 'Un code · 3 indices', 'blurb.master': '3 cadrans · aucun indice · un piège',
    'best': 'Record {t}',
    'load.0': 'On ouvre l\'atelier', 'load.1': 'On ponce le noyer', 'load.2': 'On taille la clé', 'load.3': 'On huile les charnières', 'load.4': 'On fait briller le laiton',
    'load.ready': 'Prêt', 'load.failed': 'Impossible de charger le coffre. Vérifie ta connexion et recharge.',
    'level': '01 · {mode}',
    'skip': 'Passer', 'menu': 'Menu', 'ok': 'OK', 'try': 'Essayer {mode}',
    'win.solved': 'RÉSOLU', 'win.master': 'MAÎTRE',
    'win.stats': '{mode} · {t} · {hints}', 'hints.one': '{n} indice', 'hints.many': '{n} indices', 'win.record': ' · Nouveau record !',
    'plate.apprentice.title': 'Bizzee Brain', 'plate.apprentice.note': 'Chaque secret a son mécanisme.',
    'plate.craftsman.title': 'Règle le cadran sur', 'plate.craftsman.note': '— l\'Horloger',
    'plate.master.title': 'Règle les cadrans, de gauche à droite', 'plate.master.note': 'La vraie serrure est derrière.',
    'start.normal': 'Ouvre le coffre.', 'start.master': 'Mode Maître. Aucun indice. Rien n\'est ce qu\'il paraît.',
    'still.loading': 'Le coffre charge encore…',
    'view.face': 'Vue de face', 'view.start': 'Vue de départ',
    'strip.loose': 'Cette réglette a un peu de jeu…',
    'gears': 'Des engrenages tournent à l\'intérieur…',
    'panel.moves': 'Le panneau latéral bouge maintenant.', 'panel.stuck': 'Le panneau latéral ne bouge pas.',
    'key.found': 'Une clé en laiton. Fais-la glisser hors de l\'écran pour la garder.',
    'lock.locked': 'Fermé à clé. Il y a une serrure…', 'lock.decor': 'Cette serrure n\'est qu\'une décoration…',
    'lock.fake.master': 'La clé entre… mais ne tourne pas. Une fausse !', 'lock.fake': 'La clé n\'entre pas. Cette serrure est fausse.',
    'lock.real.master': 'Celle-ci tourne sans forcer…', 'lock.real': 'La clé entre.',
    'blocked': 'Quelque chose bloque à l\'intérieur.',
    'dial.found': 'Il y a un petit cadran en laiton dessous.', 'compartment': 'Un compartiment secret !',
    'bag.added': 'Clé ajoutée à ton sac.', 'bag.howto': 'Fais-la glisser hors de l\'écran pour la garder.', 'wrong.place': 'Ça ne va pas là.',
    'hint.none': 'Plus d\'indices. Fais confiance à tes mains.',
    'hint.0': ['Le coffre n\'est pas aussi solide qu\'il en a l\'air.', 'Une des réglettes de la face avant est dans une rainure.', 'Fais glisser la réglette en bois clair de la face avant vers la droite.'],
    'hint.1.code': ['Tu as découvert un cadran numéroté en laiton.', 'Les horlogers signent le dessous de leurs œuvres.', 'Retourne le coffre : la plaque dessous donne le chiffre. Tape sur le cadran jusqu\'à ce qu\'il le pointe.'],
    'hint.1': ['Tu as découvert quelque chose sous la réglette.', 'Les petits cadrans en laiton peuvent tourner.', 'Tape sur le cadran en laiton.'],
    'hint.2': ['Des engrenages ont tourné. Regarde autour du coffre.', 'Regarde le côté droit du coffre.', 'Fais glisser le panneau de droite vers l\'arrière.'],
    'hint.3': ['Quelque chose repose sur le velours.', 'Cette clé a l\'air utile.', 'Fais glisser la clé hors de l\'écran pour la garder.'],
    'hint.4.master': ['Deux serrures… une seule est la vraie.', 'Relis la plaque sous le coffre.', 'Utilise la serrure à l\'arrière du coffre.'],
    'hint.4': ['Où va une clé ?', 'La plaque en laiton de la face avant a une serrure.', 'Fais glisser la clé de ton sac sur la serrure.'],
    'hint.5': ['Presque fini.', 'Une clé, ça se tourne.', 'Tape sur la clé.'],
  },
};

function stored() { try { return localStorage.getItem('bb.lang'); } catch (_) { return null; } }
export let LANG = stored() || ((navigator.language || 'en').toLowerCase().startsWith('fr') ? 'fr' : 'en');
if (!DICT[LANG]) LANG = 'en';

export function hintsText(n) {
  const one = LANG === 'fr' ? n <= 1 : n === 1; // French: 0 and 1 are singular
  return t(one ? 'hints.one' : 'hints.many', { n });
}

export function t(key, vars) {
  let s = DICT[LANG][key] ?? DICT.en[key] ?? key;
  if (vars && typeof s === 'string') for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
  return s;
}

// fill every element marked data-i18n (text) or data-i18n-html (markup from this file only)
export function applyStatic() {
  document.documentElement.lang = LANG;
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  document.querySelectorAll('[data-lang]').forEach((b) => b.classList.toggle('on', b.dataset.lang === LANG));
}

export function setLang(l) {
  if (!DICT[l]) return;
  LANG = l;
  try { localStorage.setItem('bb.lang', l); } catch (_) { /* private mode */ }
  applyStatic();
}
