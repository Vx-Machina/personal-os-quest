/* Pandoria — walkable hub prototype. Plain canvas, no dependencies. */
(() => {
  'use strict';
  const T = 16;                       // tile size (px)
  const W = 32, H = 24;               // map size (tiles)
  const C = { bg: '#0A0A0A', g1: '#1A1B1F', g2: '#2B2D33', g3: '#3A3D45', violet: '#7A4BFF', vdark: '#4A2BA8',
              cyan: '#3FE6F2', cdark: '#1A93B5', silver: '#C9CED6', sdark: '#8A909A' };

  // ---------------------------------------------------------------- zones
  // x,y = top-left of a 5x4 building; door is bottom-middle (top row zones) or top-middle (bottom row zones).
  const ZONES = [
    { id: 'tavern',      name: 'The Tavern',      role: 'Dashboard',            x: 2,  y: 2,  roof: C.violet, items: ['Level 3 · 240 / 300 XP', 'HP 42 / 50 · Gold 18', "Today: 3 of 5 dailies done"] },
    { id: 'academy',     name: 'The Academy',     role: 'Habits',               x: 10, y: 2,  roof: C.cyan,   items: ['Morning walk · streak 4', 'Read 10 pages · streak 1', 'No phone after 22:00'] },
    { id: 'neon',        name: 'Neon District',   role: 'Bands · games · films', x: 18, y: 2,  roof: '#FF4BD8', items: ['Band: Example Synth Collective', 'Game: Example Roguelike', 'Film: Example Sci-Fi Classic'] },
    { id: 'observatory', name: 'The Observatory', role: 'Calendar',             x: 26, y: 2,  roof: C.silver, items: ['Mon · Deep work block', 'Wed · Gym 18:00', 'Sat · Example meetup'] },
    { id: 'forge',       name: 'The Forge',       role: 'Projects',             x: 2,  y: 17, roof: '#FF8A3D', items: ['Project Alpha · 60%', 'Project Beta · planning', 'Side quest · prototype'] },
    { id: 'market',      name: 'Eternal Market',  role: 'Cosmetics shop',       x: 10, y: 17, roof: '#FFD23D', items: ['Neon visor · 25 gold', 'Violet cloak · 40 gold', 'Pixel pet drone · 60 gold'] },
    { id: 'tree',        name: 'The World Tree',  role: 'Achievements',         x: 18, y: 17, roof: '#4BE07A', items: ['First Steps · unlocked', '7-day streak · locked', 'Wheel balanced · locked'] },
    { id: 'vault',       name: 'The Vault',       role: 'Journal',              x: 26, y: 17, roof: C.vdark,  items: ['Entry · "Example reflection"', 'Entry · "Example win of the week"', '+ New entry (coming soon)'] },
  ];
  ZONES.forEach(z => { z.dx = z.x + 2; z.dy = z.y < 12 ? z.y + 3 : z.y; });

  // ---------------------------------------------------------------- map
  // 0 ground, 1 wall, 2 path, 3 plaza, 4 building, 5 door, 6 water, 7 pylon (solid), 8 lamp (solid)
  const map = Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) =>
    x === 0 || y === 0 || x === W - 1 || y === H - 1 ? 1 : 0));
  const set = (x, y, v) => { if (x > 0 && y > 0 && x < W - 1 && y < H - 1) map[y][x] = v; };
  const rect = (x, y, w, h, v) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, v); };
  rect(1, 7, W - 2, 2, 2); rect(1, 15, W - 2, 2, 2);          // two avenues
  ZONES.forEach(z => { if (z.y < 12) set(z.dx, z.dy + 1, 2); }); // door spurs to the north avenue
  rect(11, 9, 10, 6, 3);                                        // plaza
  rect(15, 11, 2, 2, 6);                                        // fountain
  ZONES.forEach(z => { rect(z.x, z.y, 5, 4, 4); set(z.dx, z.dy, 5); });
  [[8, 3], [16, 3], [24, 3], [8, 20], [16, 20], [24, 20], [4, 11], [27, 11], [6, 13], [25, 13]].forEach(([x, y]) => set(x, y, 7));
  [[11, 9], [20, 9], [11, 14], [20, 14]].forEach(([x, y]) => set(x, y, 8));
  const solid = (tx, ty) => { const v = map[ty] && map[ty][tx]; return v === undefined || v === 1 || v === 4 || v === 6 || v === 7 || v === 8; };

  // ---------------------------------------------------------------- tiles drawn in code
  const hash = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const tile = (fn) => { const c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d'); fn((x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); }); return c; };
  const groundTiles = [0, 1, 2, 3].map(s => tile(p => { p(0, 0, T, T, C.bg); for (let i = 0; i < 6; i++) p((hash(i, s, 1) * T) | 0, (hash(i, s, 2) * T) | 0, 1, 1, i % 3 ? C.g1 : C.g2); if (s === 3) p(7, 7, 1, 1, C.vdark); }));
  const TILES = {
    1: tile(p => { p(0, 0, T, T, C.g1); p(0, 0, T, 2, C.g3); p(0, 14, T, 2, C.bg); for (let i = 2; i < T; i += 4) p(i, 6, 2, 2, C.vdark); }),
    2: tile(p => { p(0, 0, T, T, C.g2); p(0, 0, T, 1, C.g3); p(0, 8, T, 1, C.g1); p(7, 3, 2, 1, C.cdark); p(3, 11, 2, 1, C.cdark); p(12, 12, 1, 1, C.g3); }),
    3: tile(p => { p(0, 0, T, T, C.g2); p(0, 0, T, 1, C.g1); p(0, 0, 1, T, C.g1); p(1, 1, 14, 14, C.g3); p(2, 2, 12, 12, C.g2); p(7, 7, 2, 2, C.vdark); }),
    6: tile(p => { p(0, 0, T, T, C.cdark); p(2, 3, 5, 1, C.cyan); p(9, 9, 5, 1, C.cyan); p(4, 12, 3, 1, C.silver); }),
    7: tile(p => { p(0, 0, T, T, C.bg); p(5, 14, 6, 2, C.g2); p(7, 3, 2, 11, C.g3); p(6, 1, 4, 3, C.violet); p(7, 2, 2, 1, C.silver); p(6, 6, 4, 1, C.cyan); p(6, 9, 4, 1, C.violet); }),
    8: tile(p => { p(0, 0, T, T, C.g3); p(1, 1, 14, 14, C.g2); p(7, 4, 2, 10, C.sdark); p(5, 2, 6, 2, C.cyan); p(6, 1, 4, 1, C.silver); }),
  };

  // buildings: one canvas each (5x4 tiles), roof colour + glowing windows + door
  const buildingArt = ZONES.map((z, n) => {
    const c = document.createElement('canvas'); c.width = 5 * T; c.height = 4 * T; const g = c.getContext('2d');
    const p = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const top = z.y < 12, bw = 5 * T, bh = 4 * T;
    p(0, 0, bw, bh, C.bg);
    p(2, 18, bw - 4, bh - 18, C.g2);                    // walls
    for (let y = 22; y < bh; y += 6) p(2, y, bw - 4, 1, C.g1);
    p(0, 6, bw, 14, z.roof); p(4, 2, bw - 8, 6, z.roof); // roof
    p(0, 18, bw, 2, C.bg); p(4, 2, bw - 8, 1, C.silver); p(0, 6, bw, 1, 'rgba(255,255,255,0.35)');
    for (let i = 0; i < bw; i += 8) p(i, 12, 4, 1, 'rgba(10,10,10,0.35)');
    [[8, 26], [bw - 20, 26], [8, 42], [bw - 20, 42]].forEach(([x, y], k) => { p(x, y, 12, 8, C.bg); p(x + 1, y + 1, 10, 6, (k + n) % 3 ? C.cyan : C.violet); p(x + 1, y + 1, 4, 2, C.silver); });
    const dx = 2 * T + 3, dw = T - 6;                   // door (drawn on the door edge)
    if (top) { p(dx, bh - 14, dw, 14, C.bg); p(dx + 1, bh - 13, dw - 2, 13, C.vdark); p(dx + 1, bh - 13, dw - 2, 2, C.cyan); }
    else { p(dx, 18, dw, 12, C.bg); p(dx + 1, 19, dw - 2, 11, C.vdark); p(dx + 1, 28, dw - 2, 2, C.cyan); }
    drawEmblem(p, z.id, bw / 2, 10);
    return c;
  });
  function drawEmblem(p, id, cx, cy) {             // tiny 7x5 glyph per zone on the roof
    const glyphs = {
      tavern: ['.XXXXX.', 'XX...XX', 'X.....X', 'XX...XX', '.XXXXX.'],
      academy: ['...X...', '.XXXXX.', 'XXXXXXX', '.X.X.X.', 'XXXXXXX'],
      neon: ['X.....X', 'XX....X', 'X.X...X', 'X..X..X', 'X...XXX'],
      observatory: ['..XXX..', '.X...X.', 'X..X..X', '.X...X.', '..XXX..'],
      forge: ['XXXXXXX', '.XXXXX.', '...X...', '..XXX..', '.XXXXX.'],
      market: ['..XXX..', '.X...X.', 'XXXXXXX', 'X.XXX.X', 'XXXXXXX'],
      tree: ['.XXXXX.', 'XXXXXXX', '.XXXXX.', '...X...', '..XXX..'],
      vault: ['XXXXXXX', 'X..X..X', 'X.XXX.X', 'X..X..X', 'XXXXXXX'],
    };
    const gl = glyphs[id]; const x0 = cx - 7, y0 = cy - 4;
    p(x0 - 2, y0 - 2, 18, 14, C.bg);
    gl.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'X') p(x0 + i * 2, y0 + j * 2, 2, 2, C.cyan); }));
  }

  // ---------------------------------------------------------------- hero (from packages/sprites/src/art.ts "body", recoloured)
  const HERO_PAL = { H: '#C9CED6', h: '#8A909A', S: '#F6C49A', s: '#D9946C', K: '#0A0A0A', I: '#FF8FB3', B: '#7A4BFF', b: '#4A2BA8',
                     n: '#2B2D33', Y: '#3FE6F2', L: '#5A5F6A', l: '#C9CED6' };
  const BODY = ['......HHHH......', '....HHHHHHHH....', '...HHHhHHHHHH...', '...HHSSSSSSHH...', '...HSSSSSSSSH...', '...SSKSSSSKSS...',
                '...SSKSSSSKSS...', '...SISSSSSSIS...', '....sSSSSSSs....', '....bBBBBBBb....', '...BBBBBBBBBB...', '...SnnnYYnnnS...',
                '....LLLLLLLL....', '....lll..lll....'];
  const STEP = ['....LLL.LLLL....', '....lll...lll...'];
  function spriteFrame(rows, flip) {
    const grid = Array.from({ length: T }, () => '.'.repeat(T).split(''));
    rows.forEach((r, j) => [...r].forEach((ch, i) => { grid[j + 2][flip ? T - 1 - i : i] = ch; }));
    const c = document.createElement('canvas'); c.width = c.height = T; const g = c.getContext('2d');
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {      // generated 1px outline, like raster.ts
      const ch = grid[y][x];
      if (ch !== '.') { g.fillStyle = HERO_PAL[ch] || '#fff'; g.fillRect(x, y, 1, 1); continue; }
      const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => grid[y + b] && grid[y + b][x + a] && grid[y + b][x + a] !== '.');
      if (n) { g.fillStyle = C.bg; g.fillRect(x, y, 1, 1); }
    }
    return c;
  }
  const walkRows = BODY.slice(0, 12).concat(STEP);
  const HERO = { R: [spriteFrame(BODY, false), spriteFrame(walkRows, false)], L: [spriteFrame(BODY, true), spriteFrame(walkRows, true)] };

  // ---------------------------------------------------------------- state
  const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
  const hero = { x: 15.5 * T, y: 9.5 * T, dir: 'R', anim: 0, moving: false, path: [] };
  const keys = new Set();
  let scale = 2, vw = 0, vh = 0, cam = { x: 0, y: 0 }, open = null, lastDoor = null, t0 = performance.now(), clock = 0;
  const panel = document.getElementById('panel'), locEl = document.getElementById('loc');

  function resize() {
    const dpr = window.devicePixelRatio || 1, cw = window.innerWidth, ch = window.innerHeight;
    canvas.width = Math.floor(cw * dpr); canvas.height = Math.floor(ch * dpr);
    scale = Math.max(2, Math.floor(Math.min(canvas.width / (14 * T), canvas.height / (14 * T)))); // >= ~14 tiles on short side
    vw = canvas.width / scale; vh = canvas.height / scale;
  }
  window.addEventListener('resize', resize); resize();

  // ---------------------------------------------------------------- input
  const KEYMAP = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
  window.addEventListener('keydown', e => {
    if (e.code === 'Escape' || (open && (e.code === 'Enter' || e.code === 'Space'))) { closePanel(); e.preventDefault(); return; }
    const k = KEYMAP[e.code]; if (k) { keys.add(k); hero.path = []; e.preventDefault(); }
  });
  window.addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) keys.delete(k); });
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointerdown', e => {
    if (open) return;
    const dpr = window.devicePixelRatio || 1;
    const wx = (e.clientX * dpr) / scale + cam.x, wy = (e.clientY * dpr) / scale + cam.y;
    let tx = Math.floor(wx / T), ty = Math.floor(wy / T);
    const z = ZONES.find(z => tx >= z.x && tx < z.x + 5 && ty >= z.y && ty < z.y + 4); // tap a building → walk to its door
    if (z) { tx = z.dx; ty = z.dy; }
    hero.path = findPath(Math.floor(hero.x / T), Math.floor(hero.y / T), tx, ty);
  });
  document.getElementById('pclose').addEventListener('click', closePanel);
  panel.addEventListener('pointerdown', e => { if (e.target === panel) closePanel(); });

  function findPath(sx, sy, tx, ty) {          // BFS on the tile grid; doors are walkable
    if (tx < 0 || ty < 0 || tx >= W || ty >= H || solid(tx, ty)) return [];
    const prev = new Map(), q = [[sx, sy]], key = (x, y) => y * W + x; prev.set(key(sx, sy), null);
    while (q.length) {
      const [x, y] = q.shift();
      if (x === tx && y === ty) { const out = []; let k = key(x, y); while (k !== null && k !== key(sx, sy)) { out.unshift([k % W, (k / W) | 0]); k = prev.get(k); } return out; }
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + b, k = key(nx, ny); if (!solid(nx, ny) && !prev.has(k)) { prev.set(k, key(x, y)); q.push([nx, ny]); } }
    }
    return [];
  }

  // ---------------------------------------------------------------- panel
  function openPanel(z) {
    open = z; keys.clear(); hero.path = [];
    document.getElementById('ptitle').textContent = z.name;
    document.getElementById('psub').textContent = z.role;
    document.getElementById('plist').innerHTML = z.items.map(s => `<li>${s.replace(/</g, '&lt;')}</li>`).join('');
    panel.classList.add('open'); document.getElementById('pclose').focus();
  }
  function closePanel() { if (!open) return; open = null; panel.classList.remove('open'); }

  // ---------------------------------------------------------------- update
  const SPEED = 64, R = 5; // px/s, hero collision half-size
  const blocked = (x, y) => solid(Math.floor((x - R) / T), Math.floor((y - R) / T)) || solid(Math.floor((x + R - 1) / T), Math.floor((y - R) / T)) ||
                            solid(Math.floor((x - R) / T), Math.floor((y + R - 1) / T)) || solid(Math.floor((x + R - 1) / T), Math.floor((y + R - 1) / T));
  function update(dt) {
    if (open) { hero.moving = false; return; }
    let vx = 0, vy = 0;
    if (keys.has('l')) vx--; if (keys.has('r')) vx++; if (keys.has('u')) vy--; if (keys.has('d')) vy++;
    if (!vx && !vy && hero.path.length) {
      const [px, py] = hero.path[0], gx = px * T + T / 2, gy = py * T + T / 2, ddx = gx - hero.x, ddy = gy - hero.y;
      if (Math.abs(ddx) < 1.5 && Math.abs(ddy) < 1.5) { hero.x = gx; hero.y = gy; hero.path.shift(); }
      else { vx = Math.sign(ddx) * Math.min(1, Math.abs(ddx) / 2); vy = Math.sign(ddy) * Math.min(1, Math.abs(ddy) / 2); }
    }
    if (vx && vy && !hero.path.length) { vx *= Math.SQRT1_2; vy *= Math.SQRT1_2; }
    const nx = hero.x + vx * SPEED * dt, ny = hero.y + vy * SPEED * dt;
    if (!blocked(nx, hero.y)) hero.x = nx;
    if (!blocked(hero.x, ny)) hero.y = ny;
    if (vx) hero.dir = vx < 0 ? 'L' : 'R';
    hero.moving = !!(vx || vy); if (hero.moving) hero.anim += dt;

    const tx = Math.floor(hero.x / T), ty = Math.floor(hero.y / T);
    const door = ZONES.find(z => z.dx === tx && z.dy === ty) || null;
    if (door && door !== lastDoor) openPanel(door);
    lastDoor = door;
    const near = door || ZONES.find(z => Math.abs(z.dx - tx) <= 3 && Math.abs(z.dy - ty) <= 3);
    const label = near ? near.name : map[ty][tx] === 3 ? 'Central Plaza' : 'Pandoria streets';
    if (locEl.textContent !== label) locEl.textContent = label;
  }

  // ---------------------------------------------------------------- render
  function render() {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, canvas.width, canvas.height);
    const mw = W * T, mh = H * T;
    cam.x = mw <= vw ? (mw - vw) / 2 : Math.max(0, Math.min(mw - vw, hero.x - vw / 2));
    cam.y = mh <= vh ? (mh - vh) / 2 : Math.max(0, Math.min(mh - vh, hero.y - vh / 2));
    cam.x = Math.round(cam.x); cam.y = Math.round(cam.y);
    ctx.setTransform(scale, 0, 0, scale, -cam.x * scale, -cam.y * scale);

    const x0 = Math.max(0, Math.floor(cam.x / T)), y0 = Math.max(0, Math.floor(cam.y / T));
    const x1 = Math.min(W, Math.ceil((cam.x + vw) / T)), y1 = Math.min(H, Math.ceil((cam.y + vh) / T));
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const v = map[y][x];
      if (v === 4 || v === 5) continue;
      ctx.drawImage(v === 0 ? groundTiles[(hash(x, y) * 4) | 0] : TILES[v], x * T, y * T);
    }
    // fountain shimmer + neon pulse
    const pulse = 0.5 + 0.5 * Math.sin(clock * 3);
    ctx.fillStyle = `rgba(63,230,242,${0.15 + 0.2 * pulse})`; ctx.fillRect(15 * T, 11 * T, 2 * T, 2 * T);
    ZONES.forEach((z, i) => {
      ctx.drawImage(buildingArt[i], z.x * T, z.y * T);
      ctx.fillStyle = `rgba(122,75,255,${0.25 + 0.35 * pulse})`;             // door glow
      ctx.fillRect(z.dx * T + 2, z.dy * T + (z.y < 12 ? T - 2 : 0), T - 4, 2);
    });
    // path markers
    if (hero.path.length) { const [px, py] = hero.path[hero.path.length - 1]; ctx.fillStyle = C.cyan; ctx.globalAlpha = 0.4 + 0.4 * pulse; ctx.fillRect(px * T + 5, py * T + 5, 6, 6); ctx.globalAlpha = 1; }
    // hero
    const frame = hero.moving ? ((hero.anim * 8) | 0) % 2 : 0;
    const bob = hero.moving && frame ? -1 : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(Math.round(hero.x) - 5, Math.round(hero.y) + 6, 10, 2);
    ctx.drawImage(HERO[hero.dir][frame], Math.round(hero.x - T / 2), Math.round(hero.y - T + 8) + bob);
    // vignette
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const gr = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) * 0.3, canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) * 0.75);
    gr.addColorStop(0, 'rgba(10,10,10,0)'); gr.addColorStop(1, 'rgba(10,10,10,0.7)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, canvas.width, canvas.height);
    // zone labels at screen resolution (crisp text)
    const fs = Math.max(10, Math.round(scale * 4.5));
    ctx.font = `bold ${fs}px "Courier New", monospace`; ctx.textAlign = 'center';
    ZONES.forEach(z => {
      const sx = ((z.x + 2.5) * T - cam.x) * scale, sy = ((z.y < 12 ? z.y : z.y + 4) * T - cam.y) * scale + (z.y < 12 ? -fs * 0.4 : fs * 1.2);
      if (sx < -200 || sx > canvas.width + 200 || sy < -50 || sy > canvas.height + 50) return;
      ctx.fillStyle = C.bg; ctx.fillText(z.name.toUpperCase(), sx + 2, sy + 2);
      ctx.fillStyle = C.cyan; ctx.fillText(z.name.toUpperCase(), sx, sy);
    });
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - t0) / 1000); t0 = now; clock += dt;
    update(dt); render(); requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  window.__pandoria = { hero, ZONES, openPanel, closePanel, findPath }; // debug hook
})();
