/* =========================================================
   Interactive globe
   - Dotted land (rasterised from world-atlas), orthographic, drawn on canvas
   - "You → me":  arc from the visitor's time-zone city to Amherst
   - "My path":   guided tour, born in Columbia SC → Weymouth → schools
   - "Travels":   every place I've been, coloured by continent
   - "Want to go": my top 10 next places, numbered (edit WISH below)
   - Drag to spin; hover/tap pins for details
   To add a place: add a line to PATH or TRAVELS below.
   ========================================================= */
(() => {
  const canvas = document.getElementById('globe');
  if (!canvas || !window.d3 || !window.topojson) return;
  const ctx = canvas.getContext('2d');
  const tip = document.getElementById('globeTip');
  const stepsEl = document.getElementById('geoSteps');
  const noteEl = document.querySelector('.geo-note');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const RAD = Math.PI / 180;

  const HOME = { name: 'Harvard, MA', lat: 42.5001, lon: -71.5829 }; // where I'm based

  // My path, in order. side = which side of the pin its label sits on; k = zoom for that stop
  const PATH = [
    { name: 'Columbia, SC', short: 'Born', lat: 34.0007, lon: -81.0348, tag: 'Born here', years: 'The beginning', note: 'Where it all started, in South Carolina.', color: '#f39bd0', side: 'r', k: 9 },
    { name: 'Weymouth, MA', short: 'Weymouth', lat: 42.2181, lon: -70.9410, tag: 'Grew up', years: 'Most of my life', note: 'Grew up on the South Shore. Weymouth High School (2021–23): varsity soccer and tennis.', color: '#cde9d6', side: 'r', k: 22 },
    { name: 'Harvard, MA', short: 'Harvard', lat: 42.5001, lon: -71.5829, tag: 'Hometown', years: 'Now · Bromfield ’25', note: 'Where I live now. The Bromfield School (2023–25): varsity tennis captain, NHS, BPA state winner, Blanchard Scholarship.', color: '#f4d23a', side: 't', k: 22 },
    { name: 'Storrs, CT', short: 'UConn', lat: 41.8077, lon: -72.2540, tag: 'UConn', years: '2025 – 26', note: 'B.S. Data Science & Engineering · Dean’s List · DECA ICDC qualifier', color: '#f55706', side: 'b', k: 22 },
    { name: 'Amherst, MA', short: 'UMass', lat: 42.3868, lon: -72.5301, tag: 'UMass Amherst', years: '2026 –', note: 'B.S. Statistics & Data Science · Commonwealth Honors College', color: '#c288f7', side: 'l', k: 22, home: true },
  ];

  // Places I've traveled to. c = continent
  const CONT = { as: ['Asia', '#f55706'], eu: ['Europe', '#f4d23a'], na: ['North America', '#7ee0a8'] };
  const TRAVELS = [
    ['Coimbatore', 'India', 11.0168, 76.9558, 'as'], ['Chennai', 'India', 13.0827, 80.2707, 'as'],
    ['Dubai', 'UAE', 25.2048, 55.2708, 'as'], ['Doha', 'Qatar', 25.2854, 51.531, 'as'],
    ['Kuala Lumpur', 'Malaysia', 3.139, 101.6869, 'as'],
    ['Frankfurt', 'Germany', 50.1109, 8.6821, 'eu'], ['London', 'United Kingdom', 51.5072, -0.1276, 'eu'],
    ['Los Angeles', 'California', 34.0522, -118.2437, 'na'], ['San Francisco', 'California', 37.7749, -122.4194, 'na'],
    ['Sacramento', 'California', 38.5816, -121.4944, 'na'], ['Santa Barbara', 'California', 34.4208, -119.6982, 'na'],
    ['Portland', 'Oregon', 45.5152, -122.6784, 'na'], ['Seattle', 'Washington', 47.6062, -122.3321, 'na'],
    ['Dallas', 'Texas', 32.7767, -96.797, 'na'], ['Austin', 'Texas', 30.2672, -97.7431, 'na'], ['Houston', 'Texas', 29.7604, -95.3698, 'na'],
    ['Orlando', 'Florida', 28.5384, -81.3789, 'na'], ['Charlotte', 'North Carolina', 35.2271, -80.8431, 'na'],
    ['New York City', 'New York', 40.7128, -74.006, 'na'], ['Boston', 'Massachusetts', 42.3601, -71.0589, 'na'],
    ['Washington, DC', 'District of Columbia', 38.9072, -77.0369, 'na'], ['Philadelphia', 'Pennsylvania', 39.9526, -75.1652, 'na'],
    ['Louisville', 'Kentucky', 38.2527, -85.7585, 'na'], ['Stowe', 'Vermont', 44.4654, -72.6874, 'na'],
    ['Bar Harbor', 'Maine', 44.3876, -68.2039, 'na'], ['Niagara Falls', 'New York / Ontario', 43.0962, -79.0377, 'na'],
    ['Toronto', 'Canada', 43.6532, -79.3832, 'na'], ['Montreal', 'Canada', 45.5019, -73.5674, 'na'],
  ].map(([name, region, lat, lon, c]) => ({ name, lat, lon, tag: CONT[c][0], years: region, note: '', color: CONT[c][1], small: true, intl: c !== 'na' }));
  const COUNTRIES = 8; // India, UAE, Qatar, Malaysia, Germany, UK, USA, Canada
  const CONTINENTS = 3;
  const GOAL = 197; // every country

  // Want to go: my current top 10, in order
  const WISH = [
    ['Beijing', 'China', 39.9042, 116.4074], ['Cape Town', 'South Africa', -33.9249, 18.4241],
    ['Honolulu', 'Hawaiʻi', 21.3069, -157.8583], ['Curaçao', 'Caribbean', 12.1091, -68.9316],
    ['Singapore', 'Singapore', 1.3521, 103.8198], ['Lima', 'Peru', -12.0464, -77.0428],
    ['Athens', 'Greece', 37.9838, 23.7275], ['Riyadh', 'Saudi Arabia', 24.7136, 46.6753],
    ['Dar es Salaam', 'Tanzania', -6.7924, 39.2083], ['Bern', 'Switzerland', 46.948, 7.4474],
  ].map(([name, region, lat, lon], i) => ({ name, lat, lon, rank: i + 1, tag: 'Want to go · #' + (i + 1), years: region, note: '', color: '#f39bd0' }));
  const HOMETOWN = PATH[2]; // Harvard, MA

  /* ---------- visitor: rough location from time zone (no geolocation) ---------- */
  const TZ = {
    'America/New_York': [40.71, -74.01], 'America/Detroit': [42.33, -83.05], 'America/Toronto': [43.65, -79.38], 'America/Chicago': [41.88, -87.63],
    'America/Indiana/Indianapolis': [39.77, -86.16], 'America/Denver': [39.74, -104.99], 'America/Phoenix': [33.45, -112.07], 'America/Los_Angeles': [34.05, -118.24],
    'America/Vancouver': [49.28, -123.12], 'America/Anchorage': [61.22, -149.9], 'Pacific/Honolulu': [21.31, -157.86], 'America/Halifax': [44.65, -63.57],
    'America/Mexico_City': [19.43, -99.13], 'America/Bogota': [4.71, -74.07], 'America/Lima': [-12.05, -77.04], 'America/Santiago': [-33.45, -70.67],
    'America/Sao_Paulo': [-23.55, -46.63], 'America/Argentina/Buenos_Aires': [-34.6, -58.38], 'America/Puerto_Rico': [18.47, -66.11],
    'Europe/London': [51.51, -0.13], 'Europe/Dublin': [53.35, -6.26], 'Europe/Lisbon': [38.72, -9.14], 'Europe/Madrid': [40.42, -3.7], 'Europe/Paris': [48.86, 2.35],
    'Europe/Brussels': [50.85, 4.35], 'Europe/Amsterdam': [52.37, 4.9], 'Europe/Berlin': [52.52, 13.4], 'Europe/Zurich': [47.37, 8.54], 'Europe/Rome': [41.9, 12.5],
    'Europe/Stockholm': [59.33, 18.07], 'Europe/Oslo': [59.91, 10.75], 'Europe/Copenhagen': [55.68, 12.57], 'Europe/Warsaw': [52.23, 21.01], 'Europe/Athens': [37.98, 23.73],
    'Europe/Istanbul': [41.01, 28.98], 'Europe/Kyiv': [50.45, 30.52], 'Europe/Kiev': [50.45, 30.52], 'Europe/Moscow': [55.76, 37.62],
    'Africa/Casablanca': [33.57, -7.59], 'Africa/Lagos': [6.52, 3.38], 'Africa/Cairo': [30.04, 31.24], 'Africa/Nairobi': [-1.29, 36.82], 'Africa/Johannesburg': [-26.2, 28.05],
    'Asia/Jerusalem': [31.77, 35.21], 'Asia/Riyadh': [24.71, 46.68], 'Asia/Tehran': [35.69, 51.39], 'Asia/Dubai': [25.2, 55.27], 'Asia/Karachi': [24.86, 67.0],
    'Asia/Kolkata': [22.57, 88.36], 'Asia/Calcutta': [22.57, 88.36], 'Asia/Colombo': [6.93, 79.86], 'Asia/Kathmandu': [27.72, 85.32], 'Asia/Dhaka': [23.81, 90.41],
    'Asia/Bangkok': [13.76, 100.5], 'Asia/Ho_Chi_Minh': [10.82, 106.63], 'Asia/Kuala_Lumpur': [3.14, 101.69], 'Asia/Singapore': [1.35, 103.82], 'Asia/Jakarta': [-6.2, 106.85],
    'Asia/Manila': [14.6, 120.98], 'Asia/Hong_Kong': [22.32, 114.17], 'Asia/Shanghai': [31.23, 121.47], 'Asia/Taipei': [25.03, 121.57], 'Asia/Seoul': [37.57, 126.98],
    'Asia/Tokyo': [35.68, 139.69], 'Australia/Perth': [-31.95, 115.86], 'Australia/Adelaide': [-34.93, 138.6], 'Australia/Brisbane': [-27.47, 153.03],
    'Australia/Sydney': [-33.87, 151.21], 'Australia/Melbourne': [-37.81, 144.96], 'Pacific/Auckland': [-36.85, 174.76],
  };
  const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } })();
  const offsetMin = (zone) => {
    const d = new Date();
    const loc = new Date(d.toLocaleString('en-US', { timeZone: zone }));
    const utc = new Date(d.toLocaleString('en-US', { timeZone: 'UTC' }));
    return Math.round((loc - utc) / 60000);
  };
  let vOff = 0; try { vOff = offsetMin(tz); } catch (e) { vOff = -new Date().getTimezoneOffset(); }
  const homeOff = offsetMin('America/New_York');
  const vCoords = TZ[tz] || [tz.startsWith('America') ? 38 : 30, Math.max(-179, Math.min(179, vOff / 4))];
  const VISITOR = { lat: vCoords[0], lon: vCoords[1] };
  const zoneName = (tz.split('/').pop() || tz).replace(/_/g, ' ');

  const distKm = d3.geoDistance([VISITOR.lon, VISITOR.lat], [HOME.lon, HOME.lat]) * 6371;
  const useMiles = tz.startsWith('America') || tz === 'Pacific/Honolulu';
  const fmtN = (n) => Math.round(n).toLocaleString('en-US');
  const dh = (vOff - homeOff) / 60;
  const hrs = (h) => { const a = Math.abs(h); return (Number.isInteger(a) ? a : a.toFixed(1)) + 'h'; };

  /* ---------- readout tiles change per view ---------- */
  const READ = {
    you: [
      ['You → me', distKm < 120 ? 'Neighbors 👋' : (useMiles ? fmtN(distKm * 0.621371) + ' mi' : fmtN(distKm) + ' km')],
      ['Time difference', dh === 0 ? 'Same time' : (dh > 0 ? hrs(dh) + ' ahead' : hrs(dh) + ' behind')],
      ['Your time zone', zoneName],
    ],
    path: [['Born', 'Columbia, SC'], ['Grew up', 'Weymouth, MA'], ['Hometown', 'Harvard, MA']],
    travel: [['Places visited', String(TRAVELS.length)], ['Countries', String(COUNTRIES)], ['Continents', String(CONTINENTS)]],
    wish: [['The goal', 'Every country'], ['Countries so far', COUNTRIES + ' / ' + GOAL], ['Top 10 next', 'Beijing → Bern']],
  };
  const reads = [...document.querySelectorAll('.geo-read .read')];
  function setReadouts(m) {
    reads.forEach((el, i) => {
      el.classList.add('flip');
      setTimeout(() => {
        el.querySelector('small').textContent = READ[m][i][0];
        el.querySelector('b').textContent = READ[m][i][1];
        el.classList.remove('flip');
      }, 160);
    });
  }

  /* ---------- view state ---------- */
  const mid = d3.geoInterpolate([VISITOR.lon, VISITOR.lat], [HOME.lon, HOME.lat])(0.5);
  const cur = { lon: HOME.lon + 60, lat: 10, k: 0.8 };
  const VIEWS = {
    you: () => ({ lon: mid[0], lat: Math.max(-35, Math.min(45, mid[1])), k: distKm > 9000 ? 0.95 : distKm < 1500 ? 1.1 : 1 }),
    path: () => ({ lon: PATH[0].lon, lat: PATH[0].lat, k: PATH[0].k }),
    travel: () => ({ lon: -40, lat: 28, k: 0.95 }),
    wish: () => ({ lon: 20, lat: 8, k: 0.9 }),
    spin: () => ({ lon: cur.lon, lat: cur.lat, k: cur.k }),
  };
  let mode = 'you', tgt = VIEWS.you();
  let dragging = false, last = null, velLon = 0;

  /* ---------- path tour ---------- */
  let stepIdx = 0, stepTimer = null, hopTimer = null, hovering = false;
  stepsEl.innerHTML = PATH.map((p, i) =>
    `<button class="step" data-i="${i}" style="--c:${p.color}"><i>${i + 1}</i>${p.short}</button>`).join('<span class="step-line"></span>');
  const stepBtns = [...stepsEl.querySelectorAll('.step')];
  function goStep(i, auto) {
    stepIdx = i; mode = 'path';
    stepBtns.forEach((b, j) => { b.classList.toggle('on', j === i); b.classList.toggle('done', j < i); });
    const sb = stepBtns[i]; // keep the active step visible when the row scrolls (phones)
    stepsEl.scrollTo({ left: sb.offsetLeft - (stepsEl.clientWidth - sb.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
    const p = PATH[i];
    const far = d3.geoDistance([cur.lon, cur.lat], [p.lon, p.lat]) / RAD > 3;
    clearTimeout(hopTimer);
    if (far && cur.k > 4) {
      // zoom out, travel, zoom back in
      tgt = { lon: (cur.lon + p.lon) / 2, lat: (cur.lat + p.lat) / 2, k: 3.2 };
      hopTimer = setTimeout(() => { tgt = { lon: p.lon, lat: p.lat, k: p.k }; }, 900);
    } else tgt = { lon: p.lon, lat: p.lat, k: p.k };
    clearTimeout(stepTimer);
    if (auto && !reduce && i < PATH.length - 1) stepTimer = setTimeout(() => mode === 'path' && goStep(i + 1, true), far ? 3800 : 3000);
  }
  stepBtns.forEach(b => b.addEventListener('click', () => goStep(+b.dataset.i, false)));

  /* ---------- sizing ---------- */
  let W = 0, H = 0, dpr = 1, R = 0;
  function size() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.round(r.width * dpr); H = Math.round(r.height * dpr);
    canvas.width = W; canvas.height = H;
    R = Math.min(W, H) * 0.44;
    gl && gl.size(W, H);
  }

  /* ---------- data ---------- */
  let landGeo = null, states = null, nation = null, statesLoading = false;
  const CDN = 'https://cdn.jsdelivr.net/npm/';
  fetch(CDN + 'world-atlas@2.0.2/land-110m.json').then(r => r.json()).then(topo => {
    landGeo = topojson.feature(topo, topo.objects.land);
    // rasterise land into an equirectangular mask texture for the GPU globe
    const mw = 4096, mh = 2048, m = document.createElement('canvas'); m.width = mw; m.height = mh;
    const mc = m.getContext('2d');
    const eq = d3.geoEquirectangular().scale(mw / (2 * Math.PI)).translate([mw / 2, mh / 2]);
    mc.fillStyle = '#000'; mc.fillRect(0, 0, mw, mh);
    mc.fillStyle = '#fff'; mc.beginPath(); d3.geoPath(eq, mc)(landGeo); mc.fill();
    gl && gl.setLand(m);
  }).catch(() => {});
  function loadStates() {
    if (states || statesLoading) return; statesLoading = true;
    fetch(CDN + 'us-atlas@3.0.1/states-10m.json').then(r => r.json()).then(us => {
      states = topojson.mesh(us, us.objects.states, (a, b) => a !== b);
      nation = topojson.feature(us, us.objects.nation);
    }).catch(() => { statesLoading = false; });
  }


  /* ---------- GPU globe: text-band ocean + solid blue continents (inspired by the BFCM globe) ---------- */
  function makeOceanTexture() {
    const TW = 2048, TH = 1024, c = document.createElement('canvas'); c.width = TW; c.height = TH;
    const g = c.getContext('2d');
    const font = (w, px) => `${w} ${px}px Inter, system-ui, sans-serif`;
    g.fillStyle = '#f7f7f5'; g.fillRect(0, 0, TW, TH);
    const band = (y, h, bg, fg, text, size, weight = 900, pills) => {
      g.fillStyle = bg; g.fillRect(0, y, TW, h);
      g.font = font(weight, size); g.textBaseline = 'middle';
      const w = g.measureText(text).width; let x = 0, n = 0;
      while (x < TW) {
        g.fillStyle = fg; g.fillText(text, x, y + h / 2 + size * 0.04); x += w;
        if (pills) {
          const [label, color] = pills[n++ % pills.length];
          g.font = font(800, size * 0.42);
          const pw = g.measureText(label).width + size * 0.5, ph = size * 0.62, py = y + h / 2 - ph / 2;
          g.fillStyle = color; g.beginPath(); g.roundRect ? g.roundRect(x, py, pw, ph, 8) : g.rect(x, py, pw, ph); g.fill();
          g.fillStyle = '#161616'; g.fillText(label, x + size * 0.25, y + h / 2 + size * 0.02);
          x += pw + size * 0.4; g.font = font(weight, size);
        }
      }
    };
    band(0, 110, '#161616', '#161616', ' ', 40);
    band(110, 74, '#161616', '#f7f7f5', '  STATISTICS · DATA SCIENCE · ', 42, 800, [['3.914 GPA', '#c288f7'], ['UMASS', '#f6e8a6'], ['HONORS', '#fcd5c0']]);
    band(184, 236, '#f7f7f5', '#161616', 'BALA ', 250);
    band(420, 78, '#161616', '#f7f7f5', '  SPORTS ANALYTICS · MACHINE LEARNING · ', 44, 800, [['~65%', '#f55706'], ['3,376 GAMES', '#c288f7'], ['150+', '#cde9d6']]);
    band(498, 250, '#f7f7f5', '#161616', 'RAMKUMAR ', 260);
    band(748, 72, '#161616', '#f7f7f5', '  COURTCOACH · NEARBY · NFL LAB · ', 40, 800, [['BUILDING', '#c288f7'], ['2026', '#f6e8a6']]);
    band(820, 204, '#f7f7f5', '#161616', 'DATA ', 200);
    return c;
  }

  const SHELL = 1.055; // continents float this far above the ocean sphere
  const gl = (() => {
    const c = document.createElement('canvas');
    c.className = 'globe-gl'; c.setAttribute('aria-hidden', 'true');
    canvas.parentNode.insertBefore(c, canvas);
    const g = c.getContext('webgl', { premultipliedAlpha: false, antialias: true });
    if (!g) { c.remove(); return null; }
    const vs = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';
    const fs = `precision highp float;
      uniform vec2 uRes; uniform float uR; uniform vec2 uRot; uniform float uDetail; uniform float uLens; uniform float uHasLand;
      uniform float uShell; uniform float uTime;
      uniform sampler2D uOcean; uniform sampler2D uLand;
      const float PI = 3.14159265;
      vec2 toUV(vec3 n) {
        float cl = cos(uRot.y), sl = sin(uRot.y);
        float lat = asin(clamp(n.y * cl + n.z * sl, -1.0, 1.0));
        float lon = uRot.x + atan(n.x, n.z * cl - n.y * sl);
        return vec2(fract(lon / (2.0 * PI) + 0.5), 0.5 - lat / PI);
      }
      // each text band scrolls around the globe at its own speed/direction (cycles per second)
      float bandSpeed(float v) {
        if (v < 0.107) return 0.0;
        if (v < 0.180) return 0.020;
        if (v < 0.410) return -0.007;
        if (v < 0.486) return 0.016;
        if (v < 0.730) return -0.005;
        if (v < 0.801) return 0.022;
        return -0.009;
      }
      float landAt(vec2 uv) { return texture2D(uLand, uv).r * uHasLand; }
      void main(){
        vec2 c = gl_FragCoord.xy - uRes * 0.5;
        if (uLens > 0.0 && length(c) > uLens) discard;
        vec2 p = c / uR * uShell;               // units of the ocean sphere's radius
        float d2 = dot(p, p), s2 = uShell * uShell;
        if (d2 > s2) discard;
        vec3 L = normalize(vec3(-0.45, 0.55, 0.7));
        float px = uShell / uR;                  // one pixel, in sphere units

        // floating land shell
        vec3 no = vec3(p, sqrt(s2 - d2)) / uShell;
        float mo = landAt(toUV(no));
        float landA = smoothstep(0.35, 0.65, mo) * clamp((uShell - sqrt(d2)) / px, 0.0, 1.0);
        float edge = 1.0 - abs(mo - 0.5) * 2.0;
        vec3 landCol = mix(vec3(0.29, 0.38, 0.97), vec3(0.40, 0.49, 1.0), smoothstep(0.7, 1.0, mo));
        landCol *= 1.0 - 0.5 * smoothstep(0.2, 1.0, edge) * (1.0 - uDetail);
        float ld = 0.7 + 0.38 * max(dot(no, L), 0.0) - 0.22 * pow(1.0 - no.z, 3.0);
        landCol = landCol * ld + pow(max(dot(reflect(-L, no), vec3(0.0, 0.0, 1.0)), 0.0), 18.0) * 0.22;

        // ocean sphere with moving text bands + land shadow
        vec3 oceanCol = vec3(0.0); float oceanA = 0.0;
        if (d2 < 1.0) {
          vec3 n = vec3(p, sqrt(1.0 - d2));
          vec2 uv = toUV(n);
          vec2 tuv = vec2(fract(uv.x + uTime * bandSpeed(uv.y)), uv.y);
          vec3 ocean = mix(texture2D(uOcean, tuv).rgb, vec3(0.075), uDetail);
          vec3 sdir = normalize(n + L * (uShell - 1.0) * 2.2);
          float sh = smoothstep(0.3, 0.7, landAt(toUV(sdir)));
          ocean *= 1.0 - 0.42 * sh * (1.0 - uDetail);
          float od = 0.66 + 0.4 * max(dot(n, L), 0.0) - 0.3 * pow(1.0 - n.z, 3.0);
          oceanCol = ocean * od;
          oceanA = clamp((1.0 - sqrt(d2)) / px, 0.0, 1.0);
        }
        float a = landA + oceanA * (1.0 - landA);
        if (a <= 0.0) discard;
        vec3 col = (landCol * landA + oceanCol * oceanA * (1.0 - landA)) / a;
        gl_FragColor = vec4(col, a);
      }`;
    const sh = (type, src) => { const o = g.createShader(type); g.shaderSource(o, src); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o)); return o; };
    let prog;
    try { prog = g.createProgram(); g.attachShader(prog, sh(g.VERTEX_SHADER, vs)); g.attachShader(prog, sh(g.FRAGMENT_SHADER, fs)); g.linkProgram(prog); }
    catch (e) { c.remove(); return null; }
    g.useProgram(prog);
    const buf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, buf);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
    const loc = g.getAttribLocation(prog, 'p'); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
    const U = {}; ['uRes', 'uR', 'uRot', 'uDetail', 'uLens', 'uHasLand', 'uShell', 'uTime', 'uOcean', 'uLand'].forEach(k => U[k] = g.getUniformLocation(prog, k));
    const tex = (unit, src) => {
      const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, t);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.REPEAT); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
      if (src) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src);
      else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      return t;
    };
    tex(1, null); g.uniform1i(U.uLand, 1); g.uniform1f(U.uHasLand, 0);
    tex(0, null); g.uniform1i(U.uOcean, 0);
    g.enable(g.BLEND); g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
    const fontsReady = document.fonts ? document.fonts.load('900 100px Inter').then(() => document.fonts.load('800 40px Inter')).catch(() => {}) : Promise.resolve();
    fontsReady.then(() => { g.useProgram(prog); tex(0, makeOceanTexture()); });
    return {
      el: c,
      size(w, h) { c.width = w; c.height = h; g.viewport(0, 0, w, h); },
      setLand(m) { tex(1, m); g.uniform1f(U.uHasLand, 1); },
      render(w, h, r, lonR, latR, detail, lensR, time) {
        g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
        g.uniform1f(U.uShell, SHELL); g.uniform1f(U.uTime, time);
        g.uniform2f(U.uRes, w, h); g.uniform1f(U.uR, r); g.uniform2f(U.uRot, lonR, latR);
        g.uniform1f(U.uDetail, detail); g.uniform1f(U.uLens, lensR);
        g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
      },
    };
  })();

  /* ---------- projection helpers ---------- */
  let sp, cp;
  function setRot() { const p = cur.lat * RAD; sp = Math.sin(p); cp = Math.cos(p); }
  // [screenX, screenY, z, unitX, unitY] for lon/lat in radians, with optional radial lift
  function proj(lonR, latR, lift = 1) {
    const dl = lonR - cur.lon * RAD, cphi = Math.cos(latR), sphi = Math.sin(latR);
    const x = cphi * Math.sin(dl);
    const y = cp * sphi - sp * cphi * Math.cos(dl);
    const z = sp * sphi + cp * cphi * Math.cos(dl);
    const s = R * cur.k * lift;
    return [W / 2 + x * s, H / 2 - y * s, z, x * lift, y * lift];
  }
  const d3proj = d3.geoOrthographic().clipAngle(90).precision(0.4);

  /* ---------- drawing ---------- */
  const COL = { ocean: '#121212', you: '#cde9d6' };
  const t0 = performance.now();

  function arc(a, b, h, color, width, flow, t, dash) {
    const interp = d3.geoInterpolate([a.lon, a.lat], [b.lon, b.lat]);
    const n = 64; ctx.beginPath(); let pen = false;
    for (let i = 0; i <= n; i++) {
      const u = i / n, p = interp(u), lift = 1 + h * Math.sin(Math.PI * u);
      const q = proj(p[0] * RAD, p[1] * RAD, lift);
      const vis = q[2] > 0 || (q[3] * q[3] + q[4] * q[4]) > 1;
      if (vis) { pen ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); pen = true; } else pen = false;
    }
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (dash) { // outlined line: readable on both the black and white bands, and on land
      ctx.strokeStyle = '#161616'; ctx.lineWidth = width + 3 * dpr; ctx.stroke();
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
      return;
    }
    ctx.strokeStyle = color; ctx.lineWidth = width;
    if (flow) { ctx.setLineDash([2 * dpr, 7 * dpr]); ctx.lineDashOffset = -t * 0.03; }
    ctx.stroke(); ctx.setLineDash([]);
    if (flow) { // comet head
      const u = ((t / 2600) % 1), p = interp(u), q = proj(p[0] * RAD, p[1] * RAD, 1 + h * Math.sin(Math.PI * u));
      if (q[2] > 0 || (q[3] * q[3] + q[4] * q[4]) > 1) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q[0], q[1], 3.2 * dpr, 0, 7); ctx.fill(); }
    }
  }

  function pin(p, t, label, pulse = true) {
    const q = proj(p.lon * RAD, p.lat * RAD);
    if (q[2] <= 0.02) return null;
    const r = (p.small ? 3.6 : p.home ? 6 : 5) * dpr;
    if (pulse && !reduce) {
      const ph = ((t / 1600) + Math.abs(p.lat % 1)) % 1;
      ctx.strokeStyle = p.color; ctx.globalAlpha = 1 - ph; ctx.lineWidth = 2 * dpr;
      ctx.beginPath(); ctx.arc(q[0], q[1], r + ph * (p.small ? 9 : 14) * dpr, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
    }
    ctx.fillStyle = p.color; ctx.strokeStyle = '#121212'; ctx.lineWidth = (p.small ? 1.5 : 2.5) * dpr;
    ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, 7); ctx.fill(); ctx.stroke();
    if (label) {
      ctx.font = `800 ${11 * dpr}px Inter, system-ui, sans-serif`;
      const txt = label.toUpperCase(), tw = ctx.measureText(txt).width, pad = 6 * dpr, bh = 18 * dpr;
      const bw = tw + pad * 2, side = p.side || 'r';
      const lx = side === 'l' ? q[0] - 12 * dpr - bw : (side === 'b' || side === 't') ? q[0] - bw / 2 : q[0] + 12 * dpr;
      const ly = side === 'b' ? q[1] + 12 * dpr : side === 't' ? q[1] - 12 * dpr - bh : q[1] - bh / 2;
      ctx.fillStyle = p.color; ctx.beginPath(); (ctx.roundRect ? ctx.roundRect(lx, ly, bw, bh, 3 * dpr) : ctx.rect(lx, ly, bw, bh)); ctx.fill();
      ctx.fillStyle = '#161616'; ctx.textBaseline = 'middle'; ctx.fillText(txt, lx + pad, ly + bh / 2 + dpr);
    }
    return { x: q[0] / dpr, y: q[1] / dpr, p };
  }

  // hollow pink ring with its rank inside: places I haven't been yet
  function wishPin(p, t) {
    const q = proj(p.lon * RAD, p.lat * RAD);
    if (q[2] <= 0.02) return null;
    const r = 8 * dpr;
    if (!reduce) {
      const ph = ((t / 2200) + p.rank * 0.1) % 1;
      ctx.strokeStyle = p.color; ctx.globalAlpha = (1 - ph) * 0.8; ctx.lineWidth = 1.5 * dpr;
      ctx.setLineDash([3 * dpr, 3 * dpr]); ctx.beginPath(); ctx.arc(q[0], q[1], r + ph * 12 * dpr, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    }
    ctx.fillStyle = '#161616'; ctx.strokeStyle = p.color; ctx.lineWidth = 2.5 * dpr;
    ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = p.color; ctx.font = `900 ${9.5 * dpr}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(p.rank), q[0], q[1] + 0.5 * dpr); ctx.textAlign = 'start';
    return { x: q[0] / dpr, y: q[1] / dpr, p };
  }

  let hits = [];
  function draw(t) {
    setRot();
    ctx.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2, rr = R * cur.k;
    // zoomed in: show the globe through a round "lens" instead of a cropped rectangle
    const lensR = Math.min(W, H) * 0.49;
    const lens = rr > lensR;
    const detail = Math.max(0, Math.min(1, (cur.k - 2.2) / 3));
    if (gl) gl.render(W, H, rr, cur.lon * RAD, cur.lat * RAD, detail, lens ? lensR : 0, reduce ? 0 : t / 1000);
    ctx.save();
    if (lens) { ctx.beginPath(); ctx.arc(cx, cy, lensR, 0, 7); ctx.clip(); }

    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 7); ctx.clip();
    d3proj.rotate([-cur.lon, -cur.lat]).scale(rr).translate([cx, cy]);
    const path = d3.geoPath(d3proj, ctx);
    if (!gl) { // fallback without WebGL: flat dark ocean + blue land
      ctx.fillStyle = COL.ocean; ctx.fillRect(0, 0, W, H);
      if (landGeo) { ctx.fillStyle = '#4a61f7'; ctx.beginPath(); path(landGeo); ctx.fill(); }
    }
    // zoomed in: crisp vector coastline + state borders over the GPU globe
    if (detail > 0) {
      ctx.globalAlpha = detail;
      ctx.fillStyle = '#4a61f7'; ctx.beginPath(); path(landGeo); ctx.fill();
      if (nation) { ctx.beginPath(); path(nation); ctx.fill(); }
      if (states) { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.2 * dpr; ctx.setLineDash([4 * dpr, 4 * dpr]); ctx.beginPath(); path(states); ctx.stroke(); ctx.setLineDash([]); }
      ctx.strokeStyle = '#1d2a8c'; ctx.lineWidth = 1.5 * dpr; ctx.beginPath(); path(nation || landGeo); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    hits = [];
    if (mode === 'travel' || (mode === 'spin' && lastMode === 'travel')) {
      TRAVELS.forEach(p => { const h = pin(p, t, null, false); h && hits.push(h); });
      const h = pin({ ...HOMETOWN, color: '#ffffff' }, t, cur.k < 1.4 ? 'Home' : null); h && hits.push(h);
    } else if (mode === 'wish' || (mode === 'spin' && lastMode === 'wish')) {
      // been there: faint dots for context; want to go: numbered rings
      ctx.globalAlpha = 0.45;
      TRAVELS.forEach(p => pin({ ...p, color: '#9a9a9a' }, t, null, false));
      ctx.globalAlpha = 1;
      WISH.forEach(p => { const h = wishPin(p, t); h && hits.push(h); });
    } else if (mode === 'path' || (mode === 'spin' && lastMode === 'path')) {
      for (let i = 0; i < PATH.length - 1; i++) arc(PATH[i], PATH[i + 1], i === 0 ? 0.04 : 0.004, '#ffffff', 2 * dpr, false, t, true);
      PATH.forEach((p, i) => {
        const showLabel = detail > 0.4 || i === stepIdx;
        const h = pin(p, t, showLabel ? p.tag : null); h && hits.push(h);
      });
    } else {
      if (distKm >= 120) {
        const lift = Math.min(0.35, (distKm / 6371) * 0.28);
        arc(VISITOR, HOME, lift / Math.max(1, cur.k * 0.6), '#c288f7', 2.5 * dpr, false, t, true);
        const v = pin({ ...VISITOR, color: COL.you, name: 'You (roughly)', tag: 'Your time zone', years: zoneName, note: 'Estimated from your time zone only.', side: 'r' }, t, cur.k < 1.7 ? 'You' : null);
        v && hits.push(v);
      }
      const h = pin({ ...PATH[2], tag: 'Me · Harvard', side: 'l' }, t, 'Me'); h && hits.push(h);
    }

    ctx.restore();
    if (lens) { ctx.strokeStyle = 'rgba(194,136,247,.8)'; ctx.lineWidth = 3 * dpr; ctx.beginPath(); ctx.arc(cx, cy, lensR - 1.5 * dpr, 0, 7); ctx.stroke(); }

    // path tour: keep the current stop's card pinned next to it once the camera has arrived
    if (mode === 'path' && !hovering) {
      const arrived = Math.abs(cur.k - tgt.k) / tgt.k < 0.08 && d3.geoDistance([cur.lon, cur.lat], [tgt.lon, tgt.lat]) < 0.01;
      const h = hits.find(x => x.p === PATH[stepIdx]);
      if (arrived && h) showTip(h); else tip.hidden = true;
    }
  }

  let lastNow = 0;
  function step(now) {
    const t = now - t0;
    const fr = Math.min(10, (now - (lastNow || now)) / 16.7 || 1); lastNow = now; // frame-rate independent easing
    const ease = (a) => 1 - Math.pow(1 - a, fr);
    if (!dragging) {
      if (mode === 'spin' || mode === 'travel' || mode === 'wish') { tgt.lon = cur.lon + ((reduce ? 0 : (mode !== 'spin' ? 0.12 : 0.18)) + velLon) * fr; velLon *= Math.pow(0.95, fr); }
      const dl = ((tgt.lon - cur.lon + 540) % 360) - 180;
      cur.lon += dl * ease(0.07); cur.lat += (tgt.lat - cur.lat) * ease(0.07);
      cur.k = Math.exp(Math.log(cur.k) + (Math.log(tgt.k) - Math.log(cur.k)) * ease(0.06));
      if (mode === 'you' && !reduce) cur.lon += Math.sin(t / 3000) * 0.03 * fr; // idle sway
    }
    draw(t);
  }

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(canvas);
  function loop(now) { if (visible) step(now); requestAnimationFrame(loop); }

  /* ---------- interaction ---------- */
  const btns = [...document.querySelectorAll('.geo-btns [data-view]')];
  let lastMode = 'you';
  function setMode(m) {
    if (m !== 'spin') { lastMode = m; setReadouts(m); }
    mode = m; tgt = VIEWS[m]();
    clearTimeout(stepTimer); clearTimeout(hopTimer);
    if (m === 'path') { loadStates(); stepsEl.hidden = false; goStep(0, true); }
    else if (m !== 'spin') stepsEl.hidden = true;
    noteEl.style.visibility = (m === 'you' || (m === 'spin' && lastMode === 'you')) ? 'visible' : 'hidden';
    btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === (m === 'spin' ? lastMode : m))));
    tip.hidden = true;
  }
  btns.forEach(b => b.addEventListener('click', () => setMode(b.dataset.view)));
  // links elsewhere on the page (e.g. the Geography tile) can open a globe view
  document.querySelectorAll('[data-globe]').forEach(a => a.addEventListener('click', () => setMode(a.dataset.globe)));

  let down = null, moved = false;
  canvas.addEventListener('pointerdown', e => { dragging = true; moved = false; last = down = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (dragging) {
      if (!moved) {
        if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 4) return;
        moved = true; tip.hidden = true;
        if (mode !== 'spin') { clearTimeout(stepTimer); clearTimeout(hopTimer); mode = 'spin'; }
      }
      const dx = e.clientX - last[0], dy = e.clientY - last[1]; last = [e.clientX, e.clientY];
      const f = 1 / (R / dpr * cur.k) / RAD;
      cur.lon -= dx * f; cur.lat = Math.max(-80, Math.min(80, cur.lat + dy * f));
      tgt = { lon: cur.lon, lat: cur.lat, k: cur.k }; velLon = -dx * f * 0.3;
      return;
    }
    hover(e);
  });
  const end = () => { dragging = false; };
  canvas.addEventListener('pointerup', e => { const tap = !moved; end(); if (tap) hover(e, true); });
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', () => { hovering = false; if (!dragging && mode !== 'path') tip.hidden = true; });

  function showTip(h) {
    const p = h.p, r = canvas.getBoundingClientRect();
    const html = `<span class="pill" style="background:${p.color};color:#161616">${p.tag}</span><b>${p.name}</b><span class="tip-yr">${p.years}</span>${p.note ? `<p>${p.note}</p>` : ''}`;
    if (tip.dataset.key !== p.name) { tip.innerHTML = html; tip.dataset.key = p.name; }
    tip.hidden = false;
    if (r.width < 480) { // phones: dock the card at the bottom of the globe so it never covers the pins
      tip.style.left = Math.max(0, (r.width - tip.offsetWidth) / 2) + 'px';
      tip.style.top = (r.height - tip.offsetHeight - 4) + 'px';
      return;
    }
    const left = h.x + 14 + 220 > r.width ? h.x - 14 - 220 : h.x + 14;
    tip.style.left = Math.max(0, left) + 'px';
    tip.style.top = Math.min(r.height - tip.offsetHeight, Math.max(0, h.y - 20)) + 'px';
  }
  function hover(e, tap) {
    const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best = null, bd = tap ? 26 : 14;
    hits.forEach(h => { const d = Math.hypot(h.x - x, h.y - y); if (d < bd) { bd = d; best = h; } });
    canvas.style.cursor = best ? 'pointer' : 'grab';
    hovering = !!best;
    if (!best) { if (!tap && mode !== 'path') tip.hidden = true; return; }
    showTip(best);
  }

  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(size, 120); });
  size(); setMode('you');
  requestAnimationFrame(loop);
})();
