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
    'blurb.apprentice': '12 steps · unlimited hints', 'blurb.craftsman': '17 steps · 5 hints', 'blurb.master': '24 steps · no hints · a trap',
    'best': 'Best {t}',
    'load.0': 'Opening the workshop', 'load.1': 'Sanding the plywood', 'load.2': 'Cutting the key', 'load.3': 'Oiling the hinges', 'load.4': 'Polishing the brass',
    'load.ready': 'Ready', 'load.failed': 'Could not load the chest. Check your connection and reload.',
    'level': '01 · {mode}', 'steps': '{n}/{total}',
    'skip': 'Skip', 'menu': 'Main menu', 'ok': 'OK', 'try': 'Try {mode}',
    'win.solved': 'SOLVED', 'win.master': 'MASTER',
    'win.stats': '{mode} · {t} · {hints}', 'hints.one': '1 hint', 'hints.many': '{n} hints', 'win.record': ' · New record!',
    'plate.apprentice.title': 'Bizzee Brain', 'plate.apprentice.note': 'Every secret has a mechanism.',
    'plate.craftsman.title': 'Turn the dial to', 'plate.craftsman.note': '— the Clockmaker',
    'plate.master.title': 'Set the dials, left to right', 'plate.master.note': 'The true lock hides behind.',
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
    'dial.found': 'There\'s a little dial under it.', 'compartment': 'A hidden compartment!',
    'bag.added': 'Key added to your bag.', 'bag.howto': 'Drag it off the screen to keep it.', 'wrong.place': 'That doesn\'t go there.',
    'hint.none': 'No hints left. Trust your hands.',
    'gear.found': 'A wooden gear. Drag it off the screen to keep it.',
    'bag.key': 'Key added to your bag.', 'bag.gear': 'Gear added to your bag.',
    'latch.open': 'The little latch swings free.', 'panelL.stuck': 'A small latch holds this panel.',
    'train.found': 'A gear train… one gear is missing.', 'train.found2': 'A gear train… two gears are missing.',
    'peg.empty': 'An empty peg. Something round would fit here.', 'peg.fit': 'The gear drops onto the peg.',
    'crank.jam': 'The crank turns a little, then jams. A gear is missing.', 'crank.held': 'The gears won\'t move. Something at the back holds them.',
    'crank.front': 'Click! Something unlocked at the front.', 'crank.back': 'Click! Something unlocked at the back.', 'crank.lid': 'Click! Something unlocked on the lid.',
    'drawer.stuck': 'A small drawer. It\'s locked from inside.', 'drawer.moves': 'The drawer moves now.', 'drawer.open': 'The drawer slides out.',
    'cover.open': 'An engraved plate was hidden underneath.', 'cover.stuck': 'This cover is locked.',
    'levers.found': 'Three little levers!', 'levers.ok': 'The levers click into place.',
    'shutter.closed': 'A wooden shutter covers this keyhole.',
    'panelL.pinned': 'A brass pin holds this panel from above.', 'pin.drop': 'Clink! Something slid out as you turned the chest over.',
    'stars.flush': 'A star set flush in the wood. It won\'t move yet.', 'stars.wrong': 'Clack. The stars pop back out.', 'stars.ok': 'The stars lock in. Something unlocked at the front.',
    'h.flip': ['The other side panel won\'t move.', 'Look at the top of that panel: a brass pin holds it.', 'Turn the whole chest upside down, then back.'],
    'h.stars': ['Four stars on the back.', 'A card in the hidden compartment shows the back of the chest.', 'Press the stars in the order of the numbers on that card. A mistake starts over.'],
    'rings.centre': 'The centre won\'t lift. The rings must be lined up first.', 'rings.held': 'The rings line up… but something below still holds them.', 'rings.open': 'The rings lift away! Something lies beneath.',
    'h.strip': ['The chest isn\'t as solid as it looks.', 'One of the strips on the front sits in a groove.', 'Slide the blue strip on the front to the right.'],
    'h.cover': ['Clockmakers sign the underside of their work.', 'Turn the chest upside down.', 'Slide the blue cover under the chest.'],
    'h.dial.code': ['You uncovered a dial with symbols.', 'The plate under the chest shows a symbol.', 'Tap the dial until its pointer shows the symbol from the plate underneath.'],
    'h.dial': ['You uncovered something under the strip.', 'A symbol is burnt next to the dial.', 'Tap the dial until its pointer shows the symbol burnt next to it.'],
    'h.panelR': ['Gears turned inside. Look around the chest.', 'Check the sides of the chest.', 'Slide the side panel that moves toward the back.'],
    'h.gearA': ['Something is resting on the felt.', 'That gear looks useful.', 'Drag the gear off the screen to keep it.'],
    'h.latch': ['The other side has a panel too.', 'Something small holds it shut.', 'Tap the little latch on that panel.'],
    'h.panelL': ['It is free now.', 'This panel slides like the first one.', 'Slide that side panel toward the back.'],
    'h.peg1': ['A gear train with a gap.', 'You carry something round.', 'Drag the gear from your bag onto the empty peg.'],
    'h.levers': ['Three levers at the back.', 'A little plate in the hidden compartment shows arrows.', 'Set each lever up or down like the arrows on that plate.'],
    'h.crank': ['The gear train is complete.', 'Every train needs a driver.', 'Tap the crank handle.'],
    'h.drawer': ['Something unlocked at the front.', 'Look low on the front.', 'Pull the drawer out.'],
    'h.key': ['Something lies in the drawer.', 'That key looks useful.', 'Drag the key off the screen to keep it.'],
    'h.insert': ['Where does a key go?', 'The front has a keyhole.', 'Drag the key from your bag onto the keyhole.'],
    'h.turn': ['Almost there.', 'A key needs to turn.', 'Tap the key.'],
  },
  fr: {
    'title.sub': 'Énigme 01 — Le coffre de l\'horloger',
    'how.turn': '<b>Glisse ou deux doigts</b> pour tourner le coffre · pince pour zoomer',
    'how.face': '<b>Triple tap</b> pour voir un côté de face · encore pour revenir',
    'how.slide': '<b>Un doigt</b> fait glisser une pièce dans sa rainure',
    'how.tap': '<b>Tape</b> pour appuyer, tourner ou basculer',
    'how.keep': '<b>Fais glisser un objet hors de l\'écran</b> pour le garder',
    'mode.apprentice': 'Apprenti', 'mode.craftsman': 'Artisan', 'mode.master': 'Maître',
    'blurb.apprentice': '12 étapes · indices illimités', 'blurb.craftsman': '17 étapes · 5 indices', 'blurb.master': '24 étapes · aucun indice · un piège',
    'best': 'Record {t}',
    'load.0': 'On ouvre l\'atelier', 'load.1': 'On ponce le contreplaqué', 'load.2': 'On taille la clé', 'load.3': 'On huile les charnières', 'load.4': 'On fait briller le laiton',
    'load.ready': 'Prêt', 'load.failed': 'Impossible de charger le coffre. Vérifie ta connexion et recharge.',
    'level': '01 · {mode}', 'steps': '{n}/{total}',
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
    'dial.found': 'Il y a un petit cadran dessous.', 'compartment': 'Un compartiment secret !',
    'bag.added': 'Clé ajoutée à ton sac.', 'bag.howto': 'Fais-la glisser hors de l\'écran pour la garder.', 'wrong.place': 'Ça ne va pas là.',
    'hint.none': 'Plus d\'indices. Fais confiance à tes mains.',
    'gear.found': 'Un engrenage en bois. Fais-le glisser hors de l\'écran pour le garder.',
    'bag.key': 'Clé ajoutée à ton sac.', 'bag.gear': 'Engrenage ajouté à ton sac.',
    'latch.open': 'Le petit loquet pivote.', 'panelL.stuck': 'Un petit loquet retient ce panneau.',
    'train.found': 'Un train d\'engrenages… il en manque un.', 'train.found2': 'Un train d\'engrenages… il en manque deux.',
    'peg.empty': 'Un axe vide. Quelque chose de rond irait bien ici.', 'peg.fit': 'L\'engrenage se pose sur l\'axe.',
    'crank.jam': 'La manivelle tourne un peu, puis bloque. Il manque un engrenage.', 'crank.held': 'Les engrenages ne bougent pas. Quelque chose les retient à l\'arrière.',
    'crank.front': 'Clic ! Quelque chose s\'est déverrouillé devant.', 'crank.back': 'Clic ! Quelque chose s\'est déverrouillé derrière.', 'crank.lid': 'Clic ! Quelque chose s\'est déverrouillé sur le couvercle.',
    'drawer.stuck': 'Un petit tiroir. Il est verrouillé de l\'intérieur.', 'drawer.moves': 'Le tiroir bouge maintenant.', 'drawer.open': 'Le tiroir s\'ouvre.',
    'cover.open': 'Une plaque gravée était cachée dessous.', 'cover.stuck': 'Ce cache est verrouillé.',
    'levers.found': 'Trois petits leviers !', 'levers.ok': 'Les leviers s\'enclenchent.',
    'shutter.closed': 'Un volet en bois couvre cette serrure.',
    'panelL.pinned': 'Une goupille en laiton retient ce panneau par le haut.', 'pin.drop': 'Cling ! Quelque chose a glissé quand tu as retourné le coffre.',
    'stars.flush': 'Une étoile encastrée dans le bois. Elle ne bouge pas encore.', 'stars.wrong': 'Clac. Les étoiles ressortent.', 'stars.ok': 'Les étoiles s\'enclenchent. Quelque chose s\'est déverrouillé devant.',
    'h.flip': ['L\'autre panneau latéral ne bouge pas.', 'Regarde le haut de ce panneau : une goupille en laiton le retient.', 'Retourne tout le coffre la tête en bas, puis remets-le.'],
    'h.stars': ['Quatre étoiles au dos.', 'Une carte dans le compartiment secret montre le dos du coffre.', 'Appuie sur les étoiles dans l\'ordre des numéros de cette carte. Une erreur fait tout recommencer.'],
    'rings.centre': 'Le centre ne se soulève pas. Il faut d\'abord aligner les anneaux.', 'rings.held': 'Les anneaux sont alignés… mais quelque chose les retient dessous.', 'rings.open': 'Les anneaux se soulèvent ! Il y a quelque chose dessous.',
    'h.strip': ['Le coffre n\'est pas aussi solide qu\'il en a l\'air.', 'Une des réglettes de la face avant est dans une rainure.', 'Fais glisser la réglette bleue de la face avant vers la droite.'],
    'h.cover': ['Les horlogers signent le dessous de leurs œuvres.', 'Retourne le coffre.', 'Fais glisser le cache bleu sous le coffre.'],
    'h.dial.code': ['Tu as découvert un cadran à symboles.', 'La plaque sous le coffre montre un symbole.', 'Tape sur le cadran jusqu\'à ce que l\'aiguille montre le symbole de la plaque du dessous.'],
    'h.dial': ['Tu as découvert quelque chose sous la réglette.', 'Un symbole est gravé à côté du cadran.', 'Tape sur le cadran jusqu\'à ce que l\'aiguille montre le symbole gravé à côté.'],
    'h.panelR': ['Des engrenages ont tourné. Regarde autour du coffre.', 'Regarde les côtés du coffre.', 'Fais glisser vers l\'arrière le panneau latéral qui bouge.'],
    'h.gearA': ['Quelque chose repose sur le feutre.', 'Cet engrenage a l\'air utile.', 'Fais glisser l\'engrenage hors de l\'écran pour le garder.'],
    'h.latch': ['L\'autre côté a aussi un panneau.', 'Quelque chose de petit le retient.', 'Tape sur le petit loquet de ce panneau.'],
    'h.panelL': ['Il est libre maintenant.', 'Ce panneau glisse comme le premier.', 'Fais glisser ce panneau vers l\'arrière.'],
    'h.peg1': ['Un train d\'engrenages avec un trou.', 'Tu as quelque chose de rond dans ton sac.', 'Fais glisser l\'engrenage de ton sac sur l\'axe vide.'],
    'h.levers': ['Trois leviers à l\'arrière.', 'Une petite plaque dans le compartiment secret montre des flèches.', 'Mets chaque levier en haut ou en bas comme les flèches de cette plaque.'],
    'h.crank': ['Le train d\'engrenages est complet.', 'Il faut bien le faire tourner.', 'Tape sur la manivelle.'],
    'h.drawer': ['Quelque chose s\'est déverrouillé devant.', 'Regarde en bas de la face avant.', 'Tire le tiroir.'],
    'h.key': ['Il y a quelque chose dans le tiroir.', 'Cette clé a l\'air utile.', 'Fais glisser la clé hors de l\'écran pour la garder.'],
    'h.insert': ['Où va une clé ?', 'La face avant a une serrure.', 'Fais glisser la clé de ton sac sur la serrure.'],
    'h.turn': ['Presque fini.', 'Une clé, ça se tourne.', 'Tape sur la clé.'],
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
