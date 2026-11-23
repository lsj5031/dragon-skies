import { MAP_BOUNDS } from '../world/map.js';
import { PICKUP_RADIUS, PICKUP_HEIGHT } from '../world/eggs.js';

/**
 * The explorer's HUD: a painted minimap of the island, discoveries, and the egg
 * count. The island is rasterised once from the same height field the dragon
 * flies over, so the map is never a separate drawing that can drift out of sync.
 */

const BIOME_COLOUR = {
  sea: [126, 186, 190],
  beach: [240, 227, 192],
  grass: [169, 196, 122],
  sand: [231, 211, 161],
  rainforest: [92, 142, 86],
  mud: [166, 138, 94],
  rock: [153, 143, 134],
  snow: [247, 244, 241],
  ice: [232, 244, 250],
};

const PAD = 190;

// The atlas is rasterised once, lazily, on its first open. 560 px over a 1.76 km
// map is ~3 m per pixel: sharp enough to read the coast and place the landmarks,
// and an order of magnitude cheaper to build than the 760 the panel is styled at.
const ATLAS = 560;
const ATLAS_PAD = 34;
const ATLAS_SX = (ATLAS - ATLAS_PAD * 2) / MAP_BOUNDS.w;
const ATLAS_SZ = (ATLAS - ATLAS_PAD * 2) / MAP_BOUNDS.h;
const ATLAS_NOTE = 'Choose a landmark to travel there instantly';

export function createHud({ map, regions, places, eggs, onTravel = null, onAtlasOpen = null }) {
  const style = document.createElement('style');
  style.textContent = `
    #mapwrap { position: fixed; top: 14px; right: 14px; z-index: 5; width: ${PAD}px;
      pointer-events: none; user-select: none;
      font: 11px/1.35 ui-monospace, SFMono-Regular, Menlo, monospace; color: #fff8ec; }
    #minimap { display: block; width: ${PAD}px; height: ${PAD}px; border-radius: 12px;
      background: rgba(46, 38, 58, .35); box-shadow: 0 6px 18px rgba(50, 20, 40, .25);
      border: 1px solid rgba(255, 248, 236, .35); }
    #counts { display: flex; justify-content: space-between; margin-top: 5px;
      padding: 0 2px; text-shadow: 0 1px 3px rgba(60, 20, 40, .65); }
    #counts b { font-weight: 600; }
    #open-atlas { pointer-events: auto; width: 100%; margin-top: 7px; }
    #open-atlas, #atlas button { border: 1px solid #fff8ec55; border-radius: 6px;
      min-height: 44px; padding: 9px 10px; color: #fff8ec; background: #513b52e6;
      cursor: pointer; font: inherit; text-align: left; }
    #open-atlas:hover, #atlas button:hover { background: #755064; }
    #open-atlas:focus-visible, #atlas button:focus-visible { outline: 2px solid #ffd98a; outline-offset: 2px; }
    #egg-hint:not(:empty) { margin-top: 5px; padding: 6px 9px; border-radius: 6px;
      background: #362837de; color: #ffe0a0; width: fit-content; }
    #toast { position: fixed; top: 22px; left: 50%; transform: translate(-50%, -8px);
      z-index: 6; padding: 8px 16px; border-radius: 999px;
      background: rgba(46, 38, 58, .55); color: #fff8ec;
      font: 600 12px/1.2 ui-monospace, Menlo, monospace; letter-spacing: .06em;
      text-transform: uppercase; opacity: 0; transition: opacity .35s ease, transform .35s ease;
      pointer-events: none; white-space: nowrap; }
    #toast.show { opacity: 1; transform: translate(-50%, 0); }
    #atlas { position: fixed; inset: 0; z-index: 7; display: grid; place-items: center;
      background: rgba(38, 28, 45, .60); backdrop-filter: blur(6px);
      -webkit-backdrop-filter: blur(6px); opacity: 0; pointer-events: none;
      transition: opacity .18s ease; }
    #atlas.open { opacity: 1; pointer-events: auto; }
    #atlas .sheet { max-width: 94vw; max-height: 92vh; max-height: 92dvh;
      overflow: auto; padding: 13px 16px 9px;
      border-radius: 16px; background: rgba(44, 35, 54, .88);
      border: 1px solid rgba(255, 248, 236, .30);
      box-shadow: 0 24px 70px rgba(25, 10, 30, .50);
      font: 11px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; color: #fff8ec; }
    #atlas .head { display: flex; align-items: baseline; justify-content: space-between;
      gap: 20px; margin-bottom: 9px; }
    #atlas .head b { font-weight: 600; letter-spacing: .16em; }
    #atlas .head span { opacity: .7; font-size: 10px; letter-spacing: .04em; }
    #atlas .body { display: grid; grid-template-columns: minmax(0, 1fr) 270px; gap: 16px; }
    #atlas-destinations { display: grid; gap: 5px; align-content: start; }
    #atlas-destinations button.visited { border-color: #ffd98a; }
    #atlasmap { display: block; width: min(52vmin, 430px); max-width: 100%; height: auto;
      border-radius: 10px; cursor: pointer; }
    #atlas .foot { display: flex; justify-content: space-between; gap: 20px;
      margin-top: 8px; font-size: 10px; }
    #atlas .foot .keys { opacity: .7; white-space: nowrap; }
    #atlasnote { color: #ffe0a0; }
    #atlasnote.warn { color: #ff9d7a; }
    @media (max-width: 650px) {
      #atlas .body { grid-template-columns: minmax(0, 1fr); gap: 10px; }
      #atlasmap { width: min(52vw, 220px); margin: auto; }
      #atlas-destinations { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      #atlas-destinations button { min-height: 44px; overflow-wrap: anywhere; }
      #atlas .head { flex-wrap: wrap; gap: 7px; }
      #atlas .foot { flex-wrap: wrap; gap: 5px; }
      #mapwrap { width: 132px; }
      #minimap { width: 132px; height: 132px; }
      #hud { font-size: 10px; }
      #toast { max-width: 94vw; white-space: normal; text-align: center; }
    }
  `;
  document.head.append(style);

  const wrap = document.createElement('div');
  wrap.id = 'mapwrap';
  wrap.innerHTML = `
    <canvas id="minimap" width="${PAD}" height="${PAD}"></canvas>
    <div id="counts"><span id="eggcount"><b>Eggs</b> 0/7</span><span id="placecount"><b>Places</b> 0/10</span></div>
    <button id="open-atlas" type="button">Fast travel · M</button>
  `;
  document.body.append(wrap);
  const toastEl = document.createElement('div');
  toastEl.id = 'toast';
  // Discoveries and arrivals are announced once, politely: the toast is how a
  // player learns what they just found, and it was silent to assistive tech.
  toastEl.setAttribute('role', 'status');
  toastEl.setAttribute('aria-live', 'polite');
  document.body.append(toastEl);

  // ---- the atlas: a paused, full-screen chart of the same height field
  const atlasEl = document.createElement('div');
  atlasEl.id = 'atlas';
  atlasEl.setAttribute('aria-hidden', 'true');
  atlasEl.setAttribute('role', 'dialog');
  atlasEl.setAttribute('aria-modal', 'true');
  atlasEl.setAttribute('aria-labelledby', 'atlas-title');
  atlasEl.inert = true;
  atlasEl.innerHTML = `
    <div class="sheet">
      <div class="head"><b id="atlas-title">FAST TRAVEL</b><span id="atlas-counts"></span><button id="close-atlas" type="button">Close</button></div>
      <div class="body">
        <canvas id="atlasmap" width="${ATLAS}" height="${ATLAS}" aria-label="Landmark map; destination buttons follow"></canvas>
        <div id="atlas-destinations" aria-label="Landmark destinations"></div>
      </div>
      <div class="foot"><span id="atlasnote">${ATLAS_NOTE}</span><span class="keys">M / esc to close</span></div>
    </div>`;
  document.body.append(atlasEl);
  const atlasCanvas = atlasEl.querySelector('#atlasmap');
  const atlasCtx = atlasCanvas.getContext('2d');
  const atlasNoteEl = atlasEl.querySelector('#atlasnote');
  const atlasCountsEl = atlasEl.querySelector('#atlas-counts');
  const destinations = atlasEl.querySelector('#atlas-destinations');
  for (const place of places) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.place = place.id;
    button.textContent = `${place.name}${place.area ? ` · ${place.area}` : ''}`;
    button.addEventListener('click', () => choose(place));
    destinations.append(button);
  }
  document.querySelector('#open-atlas').addEventListener('click', () => setAtlas(true));
  atlasEl.querySelector('#close-atlas').addEventListener('click', () => setAtlas(false));
  const eggHint = document.querySelector('#egg-hint');
  document.querySelector('#egg-help').textContent =
    `G grab egg: within ${PICKUP_RADIUS}m, height ±${PICKUP_HEIGHT}m · carrying stone? G drops it first`;

  const canvas = wrap.querySelector('#minimap');
  const ctx = canvas.getContext('2d');
  const eggEl = wrap.querySelector('#eggcount');
  const placeEl = wrap.querySelector('#placecount');
  let lastEggHint = eggHint.textContent;

  // ---- rasterise the island once
  const base = document.createElement('canvas');
  base.width = PAD;
  base.height = PAD;
  const bctx = base.getContext('2d');
  const img = bctx.createImageData(PAD, PAD);
  const pad = 18;
  const sx = (PAD - pad * 2) / MAP_BOUNDS.w;
  const sz = (PAD - pad * 2) / MAP_BOUNDS.h;
  for (let py = 0; py < PAD; py++) {
    for (let px = 0; px < PAD; px++) {
      const x = MAP_BOUNDS.x0 + ((px - pad) / sx);
      const z = MAP_BOUNDS.z0 + ((py - pad) / sz);
      const h = map.heightAt(x, z);
      const o = (py * PAD + px) * 4;
      if (h < 0.4) {
        // deep water is left transparent so the styled panel shows through
        img.data[o + 3] = 0;
        continue;
      }
      const b = BIOME_COLOUR[map.biomeAt(x, z)] ?? BIOME_COLOUR.grass;
      const shade = 0.86 + Math.min(0.22, h / 600);
      img.data[o] = Math.min(255, b[0] * shade);
      img.data[o + 1] = Math.min(255, b[1] * shade);
      img.data[o + 2] = Math.min(255, b[2] * shade);
      img.data[o + 3] = 255;
    }
  }
  // soften the coastline into the panel
  bctx.putImageData(img, 0, 0);

  const toPx = (x, z) => [pad + (x - MAP_BOUNDS.x0) * sx, pad + (z - MAP_BOUNDS.z0) * sz];

  const seen = new Set();
  let showToastT = 0;
  const toastQueue = [];
  let wasEggs = 0;
  const counts = { places: 0 };

  function toast(text, { immediate = false } = {}) {
    if (!immediate && showToastT > 0) {
      if (text !== (toastQueue.at(-1) ?? toastEl.textContent)) toastQueue.push(text);
      return;
    }
    toastEl.textContent = text;
    toastEl.classList.add('show');
    showToastT = 1.35;
  }

  function setEggs(n) {
    wasEggs = n;
    eggEl.innerHTML = `<b>Eggs</b> ${n}/${eggs.total}`;
  }

  // place discovery is checked by the caller
  function discover(list, pos) {
    let found = null;
    for (const s of list) {
      if (seen.has(s.id)) continue;
      const dx = pos.x - s.x, dz = pos.z - s.z;
      if (dx * dx + dz * dz < s.r * s.r) {
        seen.add(s.id);
        found = s;
        if (list === places) {
          counts.places++;
          placeEl.innerHTML = `<b>Places</b> ${counts.places}/${places.length}`;
        }
        break;
      }
    }
    return found;
  }

  // ---------------------------------------------------------------- atlas
  let atlasBase = null;
  let atlasOpen = false;
  let atlasNoteT = 0;
  let lastPos = null;
  let lastHeading = 0;

  const atlasPx = (x, z) => [
    ATLAS_PAD + (x - MAP_BOUNDS.x0) * ATLAS_SX,
    ATLAS_PAD + (z - MAP_BOUNDS.z0) * ATLAS_SZ,
  ];

  function atlasNote(text, warn = false) {
    atlasNoteEl.textContent = text;
    atlasNoteEl.classList.toggle('warn', warn);
    clearTimeout(atlasNoteT);
    if (text !== ATLAS_NOTE) {
      atlasNoteT = setTimeout(() => {
        atlasNoteEl.textContent = ATLAS_NOTE;
        atlasNoteEl.classList.remove('warn');
      }, 2800);
    }
  }

  function buildAtlasBase() {
    if (atlasBase) return;
    const c = document.createElement('canvas');
    c.width = ATLAS;
    c.height = ATLAS;
    const g = c.getContext('2d');
    const sea = g.createRadialGradient(ATLAS * 0.46, ATLAS * 0.40, 30, ATLAS * 0.5, ATLAS * 0.5, ATLAS * 0.74);
    sea.addColorStop(0, '#8bb9ba');
    sea.addColorStop(0.55, '#6d9ba3');
    sea.addColorStop(1, '#3f6a78');
    g.fillStyle = sea;
    g.fillRect(0, 0, ATLAS, ATLAS);

    // The island goes into its own buffer so the sea can stay a gradient and
    // the coast can cast a soft shadow without darkening the whole panel.
    const land = document.createElement('canvas');
    land.width = ATLAS;
    land.height = ATLAS;
    const lg = land.getContext('2d');
    const img = lg.createImageData(ATLAS, ATLAS);
    for (let py = 0; py < ATLAS; py++) {
      for (let px = 0; px < ATLAS; px++) {
        const x = MAP_BOUNDS.x0 + (px - ATLAS_PAD) / ATLAS_SX;
        const z = MAP_BOUNDS.z0 + (py - ATLAS_PAD) / ATLAS_SZ;
        const h = map.heightAt(x, z);
        if (h < 0.4) continue;
        const o = (py * ATLAS + px) * 4;
        const b = BIOME_COLOUR[map.biomeAt(x, z)] ?? BIOME_COLOUR.grass;
        const shade = 0.86 + Math.min(0.22, h / 600);
        img.data[o] = Math.min(255, b[0] * shade);
        img.data[o + 1] = Math.min(255, b[1] * shade);
        img.data[o + 2] = Math.min(255, b[2] * shade);
        img.data[o + 3] = 255;
      }
    }
    lg.putImageData(img, 0, 0);
    g.save();
    g.shadowColor = 'rgba(18, 38, 44, .55)';
    g.shadowBlur = 10;
    g.shadowOffsetY = 3;
    g.drawImage(land, 0, 0);
    g.restore();
    atlasBase = c;
  }

  function drawAtlas() {
    if (!atlasBase) return;
    const g = atlasCtx;
    g.clearRect(0, 0, ATLAS, ATLAS);
    g.drawImage(atlasBase, 0, 0);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = 'rgba(25, 14, 26, .9)';
    g.shadowBlur = 4;

    // eggs first, so a landmark dot is never buried under an egg ring
    for (const e of eggs.eggs) {
      const [px, py] = atlasPx(e.x, e.z);
      g.beginPath();
      g.arc(px, py, 5.2, 0, Math.PI * 2);
      g.strokeStyle = e.collected ? 'rgba(255, 248, 236, .25)' : 'rgba(255, 245, 200, .95)';
      g.lineWidth = 1.4;
      g.stroke();
      if (!e.collected) {
        g.beginPath();
        g.arc(px, py, 1.8, 0, Math.PI * 2);
        g.fillStyle = 'rgba(255, 245, 200, .95)';
        g.fill();
      }
    }

    // Every destination is available; gold distinguishes actual visits.
    g.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    for (const s of places) {
      const [px, py] = atlasPx(s.x, s.z);
      g.beginPath();
      g.arc(px, py, 4.2, 0, Math.PI * 2);
      g.fillStyle = seen.has(s.id) ? '#ffd98a' : '#fff8ec';
      g.fill();
      g.beginPath();
      g.arc(px, py, 7.4, 0, Math.PI * 2);
      g.strokeStyle = 'rgba(255, 217, 138, .45)';
      g.lineWidth = 1;
      g.stroke();
      g.fillStyle = '#fff8ec';
      g.fillText(s.name, px, py - 12);
    }

    // kingdoms we have flown through
    g.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
    g.fillStyle = 'rgba(255, 248, 236, .78)';
    for (const r of regions) {
      if (!seen.has(r.id)) continue;
      const [px, py] = atlasPx(r.x, r.z);
      g.fillText(r.name.toUpperCase(), px, py + 2);
    }

    // where the animal actually is
    if (lastPos) {
      const [px, py] = atlasPx(lastPos.x, lastPos.z);
      const fx = Math.sin(lastHeading), fz = Math.cos(lastHeading);
      const nx = -fz, nz = fx;
      g.beginPath();
      g.moveTo(px + fx * 13, py + fz * 13);
      g.lineTo(px - fx * 7 + nx * 7, py - fz * 7 + nz * 7);
      g.lineTo(px - fx * 7 - nx * 7, py - fz * 7 - nz * 7);
      g.closePath();
      g.fillStyle = '#ff7a3d';
      g.strokeStyle = 'rgba(60, 20, 30, .85)';
      g.lineWidth = 1.2;
      g.fill();
      g.stroke();
    }
    g.shadowBlur = 0;

    atlasCountsEl.textContent =
      `Places ${counts.places}/${places.length} · Eggs ${wasEggs}/${eggs.total}`;
    for (const button of destinations.children) {
      const visited = seen.has(button.dataset.place);
      button.classList.toggle('visited', visited);
      button.title = visited ? 'Visited · travel here' : 'Not visited · travel here';
    }
  }

  let opener = null;
  function setAtlas(open) {
    open = !!open;
    if (open === atlasOpen) return;
    atlasOpen = open;
    atlasEl.classList.toggle('open', open);
    atlasEl.setAttribute('aria-hidden', open ? 'false' : 'true');
    atlasEl.inert = !open;
    clearTimeout(atlasNoteT);
    if (!open) {
      atlasNote(ATLAS_NOTE);
      (opener?.isConnected ? opener : document.querySelector('#scene')).focus({ preventScroll: true });
      return;
    }
    opener = document.activeElement?.closest('button') ?? document.querySelector('#scene');
    onAtlasOpen?.();
    atlasEl.querySelector('#close-atlas').focus({ preventScroll: true });
    if (atlasBase) { drawAtlas(); atlasNote(ATLAS_NOTE); return; }
    atlasNote('Surveying the continent…');
    // one paint of the panel before the one-off raster blocks the thread
    requestAnimationFrame(() => {
      if (!atlasOpen) return;
      buildAtlasBase();
      drawAtlas();
      atlasNote(ATLAS_NOTE);
    });
  }

  function choose(place) {
    if (!atlasOpen) return;
    if (!onTravel?.(place.id)) { atlasNote('No safe arrival found.', true); return; }
    setAtlas(false);
  }

  atlasEl.addEventListener('keydown', ev => {
    if (ev.key !== 'Tab') return;
    const buttons = [...atlasEl.querySelectorAll('button')];
    const first = buttons[0], last = buttons.at(-1);
    if (ev.shiftKey && document.activeElement === first) { ev.preventDefault(); last.focus(); }
    else if (!ev.shiftKey && document.activeElement === last) { ev.preventDefault(); first.focus(); }
  });

  atlasCanvas.addEventListener('click', (ev) => {
    if (!atlasOpen) return;
    const rect = atlasCanvas.getBoundingClientRect();
    const px = (ev.clientX - rect.left) * (ATLAS / rect.width);
    const py = (ev.clientY - rect.top) * (ATLAS / rect.height);
    let best = null, bestD = Infinity;
    for (const s of places) {
      const [qx, qy] = atlasPx(s.x, s.z);
      const reach = Math.min(44, Math.max(20, s.r * ATLAS_SX + 8));
      const d = Math.hypot(px - qx, py - qy);
      if (d <= reach && d < bestD) { best = s; bestD = d; }
    }
    if (!best) { atlasNote('Pick one of the landmark dots.'); return; }
    choose(best);
  });

  atlasEl.addEventListener('click', (ev) => {
    if (ev.target === atlasEl) setAtlas(false);
  });

  let acc = 0;
  return {
    canvas,
    toast,
    setEggs,
    get atlasOpen() { return atlasOpen; },
    get atlasReady() { return !!atlasBase; },
    setAtlas,
    toggleAtlas() { setAtlas(!atlasOpen); },
    /** canvas-space position of a point of the atlas, used by the click test */
    atlasPoint: atlasPx,
    /** discovery + toast; call once per simulation step */
    checkDiscovery(pos, discoveredEggs) {
      // landmarks first so a palace names itself rather than its kingdom
      const p = discover(places, pos);
      if (p) {
        // mark the containing kingdom found too, without overwriting the toast
        let near = null, best = 1e9;
        for (const r of regions) {
          const d = (r.x - p.x) ** 2 + (r.z - p.z) ** 2;
          if (d < best) { best = d; near = r; }
        }
        if (near) seen.add(near.id);
        toast(p.name);
      }
      const r = p ? null : discover(regions, pos);
      if (r) toast(r.name);
      if (discoveredEggs !== wasEggs) {
        setEggs(discoveredEggs);
        toast(discoveredEggs === eggs.total ? 'All seven eggs found!' : `Egg found — ${discoveredEggs} / ${eggs.total}`);
      }
      return p;
    },
    update(dt, pos, heading) {
      if (pos) lastPos = { x: pos.x, y: pos.y, z: pos.z };
      lastHeading = heading ?? 0;
      if (showToastT > 0) {
        showToastT -= dt;
        if (showToastT <= 0) {
          toastEl.classList.remove('show');
          if (toastQueue.length) toast(toastQueue.shift());
        }
      }
      acc += dt;
      if (acc < 1 / 15) return;
      acc = 0;
      const nearby = pos ? eggs.nearby(pos) : null;
      let hint = '';
      if (nearby) {
        const excess = Math.ceil(Math.max(0, Math.abs(nearby.heightDelta) - PICKUP_HEIGHT));
        hint = `Egg ${Math.ceil(nearby.distance)}m away · ${excess
          ? `${nearby.heightDelta > 0 ? 'descend' : 'climb'} ${excess}m`
          : nearby.distance <= PICKUP_RADIUS ? 'G to grab' : 'height ready · move closer'}`;
      }
      // The hint is a live region; assigning an identical string still replaces
      // its text node. Only touch it when the visible guidance changes.
      if (hint !== lastEggHint) {
        eggHint.textContent = hint;
        lastEggHint = hint;
      }

      ctx.clearRect(0, 0, PAD, PAD);
      // sea
      ctx.fillStyle = 'rgba(108, 168, 172, 0.55)';
      ctx.fillRect(0, 0, PAD, PAD);
      ctx.drawImage(base, 0, 0);

      // place dots
      for (const s of places) {
        const [px, py] = toPx(s.x, s.z);
        ctx.beginPath();
        ctx.arc(px, py, 2.1, 0, Math.PI * 2);
        ctx.fillStyle = seen.has(s.id) ? 'rgba(255, 226, 160, .95)' : 'rgba(255, 248, 236, .55)';
        ctx.fill();
      }

      // eggs
      for (const e of eggs.eggs) {
        const [px, py] = toPx(e.x, e.z);
        ctx.beginPath();
        ctx.arc(px, py, 2.8, 0, Math.PI * 2);
        ctx.strokeStyle = e.collected ? 'rgba(255, 248, 236, .25)' : 'rgba(255, 245, 200, .95)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        if (!e.collected) {
          ctx.beginPath();
          ctx.arc(px, py, 1.1, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 245, 200, .95)';
          ctx.fill();
        }
      }

      // region labels, only once found
      ctx.font = '8px ui-monospace, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(250, 244, 232, .9)';
      for (const r of regions) {
        if (!seen.has(r.id)) continue;
        const [px, py] = toPx(r.x, r.z);
        ctx.fillText(r.name, px, py - 5);
      }

      // the dragon
      if (pos) {
        const [px, py] = toPx(pos.x, pos.z);
        const fx = Math.sin(heading ?? 0), fz = Math.cos(heading ?? 0);
        const nx = -fz, nz = fx;
        ctx.beginPath();
        ctx.moveTo(px + fx * 7.5, py + fz * 7.5);
        ctx.lineTo(px - fx * 4 + nx * 4.2, py - fz * 4 + nz * 4.2);
        ctx.lineTo(px - fx * 4 - nx * 4.2, py - fz * 4 - nz * 4.2);
        ctx.closePath();
        ctx.fillStyle = '#ff7a3d';
        ctx.strokeStyle = 'rgba(60, 20, 30, .8)';
        ctx.lineWidth = 1;
        ctx.fill();
        ctx.stroke();
      }
    },
    setEggs,
  };
}
