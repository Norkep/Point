{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
// Les deux pages, / et /fr/, partagent ce fichier. Chacune a ses images et ses films, dans « medias/en » et « medias/fr ».
const medias = new URL(`medias/${document.documentElement.lang}/`, document.currentScript.src).href;
const words = {
  fr: { note: 'La note seule', file: 'Le fichier seul', both: n => `La note sur ${n} %, le fichier sur le reste`, own: 'la vôtre', style: (c, p, f) => `Couleur : ${c}. Police : ${p}. Fond : ${f}.`, play: 'Lire la vidéo', pause: 'Mettre la vidéo en pause' },
  en: { note: 'The note only', file: 'The file only', both: n => `The note on ${n}%, the file on the rest`, own: 'yours', style: (c, p, f) => `Color: ${c}. Font: ${p}. Paper: ${f}.`, play: 'Play the video', pause: 'Pause the video' },
}[document.documentElement.lang];
const calm = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width: 680px)'), dark = matchMedia('(prefers-color-scheme: dark)');
// De nuit, chaque film a sa version, filmée dans Point en mode sombre.
const film = name => `${medias}${name}${dark.matches ? '-sombre' : ''}`;

// La langue choisie est retenue : l’adresse principale ne renvoie plus vers l’autre. L’endroit de la page est gardé.
const tongue = $('.lang');
if (location.protocol === 'file:') tongue.href += 'index.html'; // page ouverte depuis le Finder
tongue.onclick = () => { try { localStorage.setItem('langue', tongue.hreflang); } catch {} tongue.hash = location.hash; };

// La note et le fichier : l’élastique se tire à la souris, au doigt ou au clavier.
const duo = $('.duo'), elastic = $('.elastic'), sides = $$('.seg [data-x]');
let x = 50;
function pull(to, glide) {
  x = Math.max(0, Math.min(100, to));
  duo.classList.toggle('glide', !!glide);
  duo.style.setProperty('--x', x);
  elastic.setAttribute('aria-valuenow', Math.round(x));
  elastic.setAttribute('aria-valuetext', x > 95 ? words.note : x < 5 ? words.file : words.both(Math.round(x)));
  sides.forEach(b => b.setAttribute('aria-pressed', Math.abs(b.dataset.x - x) < 3));
  // Ce qui est caché ne prend pas le clavier.
  $('.pane.note').inert = x < 5; $('.pane.file').inert = x > 95;
}
sides.forEach(b => b.onclick = () => pull(+b.dataset.x, true));
elastic.onpointerdown = e => elastic.setPointerCapture(e.pointerId);
elastic.onpointermove = e => { if (!elastic.hasPointerCapture(e.pointerId)) return; const r = duo.getBoundingClientRect(); pull((e.clientX - r.left) / r.width * 100); };
elastic.onkeydown = e => {
  const step = { ArrowLeft: x - 5, ArrowDown: x - 5, ArrowRight: x + 5, ArrowUp: x + 5, Home: 0, End: 100 }[e.key];
  if (step !== undefined) { e.preventDefault(); pull(step); }
};
const fit = () => pull(narrow.matches ? 100 : 50);
narrow.addEventListener('change', fit); fit();
// Une case cochée dans la note change le caractère du fichier.
$$('.note [role=checkbox]').forEach((box, line) => box.onclick = () => {
  const on = box.getAttribute('aria-checked') !== 'true';
  box.setAttribute('aria-checked', on);
  box.classList.toggle('turned'); // montre la même ligne, filmée dans l’autre état
  $$('.file em')[line].textContent = on ? '[x]' : '[ ]';
});

// La mémoire de chaque app, pour un, trois ou cinq onglets.
const counts = $$('.versus [data-tabs]');
counts.forEach(b => b.onclick = () => {
  counts.forEach(one => one.setAttribute('aria-pressed', one === b));
  $$('.versus [data-mo]').forEach(n => { n.textContent = n.dataset.mo.split(' ')[b.dataset.tabs]; n.closest('div').style.setProperty('--v', n.textContent); });
});

// Un titre repliable se comporte comme dans Point : la flèche ou ⌘↩ l’ouvre et le ferme, Retour sur le titre l’ouvre et l’on écrit dedans.
$$('.fold-item').forEach(item => {
  const arrow = $('button', item), inside = $('.inside > div', item);
  const open = on => arrow.setAttribute('aria-expanded', on);
  arrow.onclick = () => open(arrow.getAttribute('aria-expanded') !== 'true');
  item.onkeydown = e => {
    if (e.key !== 'Enter' || e.isComposing || e.target === arrow) return;
    if (e.metaKey || e.ctrlKey) { e.preventDefault(); arrow.click(); }
    else if (e.target !== inside) { e.preventDefault(); open(true); inside.focus(); }
  };
  // Le texte collé prend l’allure de la note.
  inside.onpaste = e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); };
});

// Le style : la couleur teinte un calque ; la police et le fond changent la capture.
const look = $('.look'), tune = $('.tune'), own = $('.own-hue'), free = $('input', own);
const views = [['mac', $('.look .mac')], ['iphone', $('.look .phone')]];
const picked = name => $(`[name=${name}]:checked`, tune);
const says = input => input.parentElement.lastElementChild.textContent.toLowerCase();
let shown = 'systeme-blanc', turn = 0, chosen = false;
function tint() {
  const hue = picked('couleur');
  own.classList.toggle('on', !hue); own.style.setProperty('--c', free.value);
  look.style.setProperty('--c', hue ? getComputedStyle(hue).getPropertyValue('--c') : free.value);
}
async function dress(style) {
  const mine = ++turn; if (style === shown) return;
  const kind = $('img', look).currentSrc.endsWith('.jpg') ? 'jpg' : 'avif';
  const files = views.map(([device]) => [`${medias}style-${device}-${style}.${kind}`, `${medias}style-${device}-${style}-teinte.png`]);
  // L’ancienne image reste en place tant que la nouvelle n’est pas prête.
  try { await Promise.all(files.flat().map(src => Object.assign(new Image(), { src }).decode())); } catch { return; }
  if (mine !== turn) return;
  shown = style;
  views.forEach(([, view], n) => {
    const layer = $('.layer:not(.gone)', view);
    if (!calm.matches) {
      const gone = layer.cloneNode(true); gone.classList.add('gone');
      // Deux masques ne peuvent pas porter le même nom.
      const cut = $('mask', gone); cut.id += `-${mine}`; $('rect', gone).setAttribute('mask', `url(#${cut.id})`);
      gone.setAttribute('aria-hidden', true); layer.after(gone);
      gone.animate({ opacity: [1, 0] }, { duration: 280, easing: 'ease-out', fill: 'forwards' }).onfinish = () => gone.remove();
    }
    $('source', layer).srcset = $('img', layer).src = files[n][0];
    $('image', layer).setAttribute('href', files[n][1]);
  });
}
function restyle() {
  tint(); dress(`${picked('police').value}-${picked('fond').value}`);
  const hue = picked('couleur');
  $('#style-dit').textContent = words.style(hue ? says(hue) : words.own, says(picked('police')), says(picked('fond')));
}
tune.onchange = e => { if (e.target.name === 'fond') chosen = true; if (e.target !== free) restyle(); };
free.oninput = free.onclick = () => { const hue = picked('couleur'); if (hue) hue.checked = false; restyle(); };
tint();
// De nuit, le fond de départ est Nuit, tant que personne n’en a choisi un autre.
function evening() {
  const paper = dark.matches ? 'nuit' : 'blanc';
  if (chosen || picked('fond').value === paper) return;
  $(`[name=fond][value=${paper}]`, tune).checked = true;
  shown = `${picked('police').value}-${paper}`; turn++;
  views.forEach(([device, view]) => {
    const layer = $('.layer:not(.gone)', view), file = `${medias}style-${device}-${shown}`;
    $('source', layer).srcset = `${file}.avif`; $('img', layer).src = `${file}.jpg`; $('image', layer).setAttribute('href', `${file}-teinte.png`);
  });
}
dark.addEventListener('change', evening); evening();

// Un film : lu seulement quand il est à l’écran, arrêté et relancé par son bouton.
function player(box) {
  const video = $('video', box), pause = $('.pause', box);
  let seen = false, stopped = calm.matches;
  const play = () => { if (seen && !stopped) video.play().catch(() => {}); };
  pause.onclick = () => { stopped = !video.paused; stopped ? video.pause() : (seen = true, play()); };
  video.onplay = () => { box.classList.add('on'); pause.setAttribute('aria-label', words.pause); };
  video.onpause = () => { box.classList.remove('on'); pause.setAttribute('aria-label', words.play); };
  // Un défilement rapide regroupe plusieurs passages : le dernier dit où l’on est.
  new IntersectionObserver(all => { seen = all.at(-1).isIntersecting; seen ? play() : video.pause(); }, { threshold: .2 }).observe(box);
  return { video, play };
}
// Le grand écran : un seul lecteur pour tous les onglets.
const screen = $('.screen'), { video, play } = player(screen), tabs = $$('[role=tab]');
const legend = document.createElement('p'); legend.className = 'legend'; screen.after(legend);
// Avant la lecture : la première image, pour que rien ne saute. Sans animation : la dernière, qui montre le résultat.
const still = name => `${film(name)}${calm.matches ? '' : '-debut'}.jpg`;
function show(tab, focus) {
  tabs.forEach(t => { t.setAttribute('aria-selected', t === tab); t.tabIndex = t === tab ? 0 : -1; });
  legend.innerHTML = $('span', tab).innerHTML;
  if (focus) { tab.focus(); }
  if (narrow.matches || innerWidth <= 960) { const row = tab.parentElement; row.scrollTo({ left: tab.offsetLeft - row.clientWidth / 2 + tab.offsetWidth / 2, behavior: calm.matches ? 'auto' : 'smooth' }); }
  if (video.dataset.film === tab.dataset.film) return;
  video.dataset.film = tab.dataset.film;
  video.poster = still(tab.dataset.film); video.src = `${film(tab.dataset.film)}.mp4`;
  video.setAttribute('aria-label', tab.dataset.alt);
  screen.setAttribute('aria-labelledby', tab.id);
  play();
}
video.dataset.film = 'ecrire';
tabs.forEach((t, i) => {
  t.onclick = () => show(t);
  t.onkeydown = e => {
    const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); show(tabs[(to + tabs.length) % tabs.length], true); }
  };
});
legend.innerHTML = $('span', tabs[0]).innerHTML;
// Les films de la bonne heure, au départ et quand l’appareil change de mode.
const films = [{ video, play }, ...$$('.clip').map(player)];
const screening = () => films.forEach(({ video, play }) => {
  const src = `${film(video.dataset.film)}.mp4`;
  video.poster = still(video.dataset.film);
  if (video.src !== src) { video.src = src; play(); }
});
dark.addEventListener('change', screening); screening();

// Les boutons de téléchargement s’activent dès que leur adresse est remplie dans les deux index.html.
$$('[data-lien]').forEach(a => { if (a.dataset.lien) { a.href = a.dataset.lien; a.textContent = a.dataset.nom; } });
}
