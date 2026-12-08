/* ---------------------------------------------------------
   Ambience player: a Spotify embed in a bottom-right popup.
   Paste one or more playlist links below. With more than one,
   tabs appear so visitors can switch between them.
   The player only loads (and only contacts Spotify) once someone
   opens it. With no playlists listed, the button stays hidden.
   --------------------------------------------------------- */
const PLAYLISTS = [
  { name: 'Trap', url: 'https://open.spotify.com/playlist/5Y0TdRgUkamP4mryXKcBVJ' },
  { name: 'Bedroom pop', url: 'https://open.spotify.com/playlist/56fFLsb5YlQXi05t7OBtjn' },
  { name: 'Summertime', url: 'https://open.spotify.com/playlist/07s9mIKXKUbE1qV6Xt0c7o' },
  { name: 'Conscious rap', url: 'https://open.spotify.com/playlist/43VMHRwqq87fS3xccsommH' },
  { name: 'Sad songs & R&B', url: 'https://open.spotify.com/playlist/6V2C1OgBgXAOgG9UGYff1n' },
  { name: 'Old school rap', url: 'https://open.spotify.com/playlist/1t9AUvecjaqg7t8u0D1BSm' },
];

(() => {
  const box = document.getElementById('amb');
  if (!box) return;
  const lists = PLAYLISTS
    .map(p => ({ name: p.name, id: (String(p.url).match(/playlist\/([A-Za-z0-9]+)/) || [])[1] }))
    .filter(p => p.id);
  if (!lists.length) { box.remove(); return; }
  box.hidden = false;

  const btn = box.querySelector('.amb-btn');
  const panel = box.querySelector('.amb-panel');
  const frame = box.querySelector('.amb-frame');
  const tabs = box.querySelector('.amb-tabs');
  const isDark = () => (document.documentElement.dataset.theme ||
    (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
  let cur = 0, loaded = false;

  const load = (i) => {
    cur = i; loaded = true;
    frame.innerHTML = '';
    const f = document.createElement('iframe');
    f.src = `https://open.spotify.com/embed/playlist/${lists[i].id}?utm_source=generator${isDark() ? '&theme=0' : ''}`;
    f.title = `Spotify playlist: ${lists[i].name || 'ambience'}`;
    f.loading = 'lazy';
    f.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
    frame.appendChild(f);
    [...tabs.children].forEach((t, k) => t.setAttribute('aria-selected', k === i));
  };

  if (lists.length > 1) {
    lists.forEach((p, i) => {
      const t = document.createElement('button');
      t.type = 'button'; t.role = 'tab'; t.textContent = p.name || `Mix ${i + 1}`;
      t.addEventListener('click', () => load(i));
      tabs.appendChild(t);
    });
  } else tabs.remove();

  const setOpen = (open) => {
    box.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open);
    panel.setAttribute('aria-hidden', !open);
    if (open && !loaded) load(cur);
  };
  btn.addEventListener('click', () => setOpen(!box.classList.contains('open')));
  box.querySelector('.amb-close').addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
})();
