/* =========================================================
   Song of the day + quote of the day
   Each list is picked by today's date, so it changes on its own every day
   and every visitor sees the same pick that day. To add more, add a line.
   ========================================================= */
(() => {
  // songs come from songs.js (built from the Spotify playlists by tools/update_songs.py)
  const SONGS = (window.SONGS && window.SONGS.length) ? window.SONGS : [['Champion', 'Kanye West']];

  const QUOTES = [
    ['Make each day your masterpiece.', 'John Wooden'],
    ['Champions keep playing until they get it right.', 'Billie Jean King'],
    ['You miss 100% of the shots you don’t take.', 'Wayne Gretzky'],
    ['Hard work beats talent when talent doesn’t work hard.', 'Tim Notke'],
    ['Talent wins games, but teamwork and intelligence win championships.', 'Michael Jordan'],
    ['Keep pounding.', 'Sam Mills'],
    ['Well done is better than well said.', 'Benjamin Franklin'],
    ['The best way to predict the future is to invent it.', 'Alan Kay'],
    ['Be so good they can’t ignore you.', 'Steve Martin'],
    ['Do the best you can until you know better. Then when you know better, do better.', 'Maya Angelou'],
    ['Don’t let what you cannot do interfere with what you can do.', 'John Wooden'],
    ['It’s not whether you get knocked down, it’s whether you get up.', 'Vince Lombardi'],
    ['The journey of a thousand miles begins with one step.', 'Lao Tzu'],
    ['Not all those who wander are lost.', 'J.R.R. Tolkien'],
    ['If you want to go fast, go alone. If you want to go far, go together.', 'Proverb'],
    ['Small daily improvements over time lead to stunning results.', 'Robin Sharma'],
  ];

  // day number for the visitor's local date
  const now = new Date();
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
  const pick = (list, salt) => list[(day + salt) % list.length];

  // build "<small>label</small><tag>text</tag>…" with textContent so list text is never parsed as HTML
  function fill(el, label, parts) {
    if (!el) return;
    const s = document.createElement('small'); s.textContent = label; el.appendChild(s);
    parts.forEach(([tag, text]) => { const n = document.createElement(tag); n.textContent = text; el.appendChild(n); });
  }

  // scatter the song pick so consecutive days jump between playlists instead of walking one in order
  const [rawTitle, artist, list, id] = SONGS[(Math.imul(day, 2654435761) >>> 0) % SONGS.length];
  // drop "(feat. …)" and "[…]" tags so long titles stay short on the card
  const title = rawTitle.replace(/\s*[([](feat|ft|with)\.?\s[^)\]]*[)\]]/gi, '').replace(/\s*\[[^\]]*\]/g, '').trim() || rawTitle;
  const songEl = document.getElementById('songOfDay');
  fill(songEl, list ? `Song of the day · ${list}` : 'Song of the day', [['b', ''], ['span', artist]]);
  if (songEl) {
    const b = songEl.querySelector('b');
    if (id) {
      const a = document.createElement('a');
      a.href = `https://open.spotify.com/track/${encodeURIComponent(id)}`;
      a.target = '_blank'; a.rel = 'noopener'; a.textContent = title;
      b.appendChild(a);
    } else b.textContent = title;
  }

  const [quote, who] = pick(QUOTES, 3);
  fill(document.getElementById('quoteOfDay'), 'Quote of the day', [['q', quote], ['cite', who]]);
})();
