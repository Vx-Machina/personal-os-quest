/* Pandoria: the backdrop turns from day to night as you scroll, plus the zone map. */
(function () {
  'use strict';
  function smooth(a, b, x) { var t = PX.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  new PX.Backdrop(document.getElementById('scene'), {
    scenes: [PX.dayScene(7), PX.twilightScene(11)],
    mix: function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      return smooth(0.12, 0.7, max > 0 ? window.scrollY / max : 0);
    },
    /* a warm sunset wash halfway through the journey */
    tint: function (g, W, H, m) {
      var a = Math.sin(Math.PI * m) * 0.18;
      if (a < 0.01) return;
      g.globalAlpha = a; g.fillStyle = '#ff7a4a'; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    }
  });
  PX.forms();

  /* ---- zone map ---- */
  var cv = document.getElementById('zone-map');
  if (!cv) return;
  var W = 160, H = 100;
  cv.width = W; cv.height = H;
  var g = cv.getContext('2d');
  /* zone positions as fractions; they match the .pin.z* rules in site.css */
  var Z = [[.50, .52], [.27, .33], [.73, .32], [.50, .24], [.21, .61], [.79, .62], [.36, .79], [.65, .80]];
  var water = PX.pal(['#0b1d44', '#12306a', '#1d4a8c', '#2f6cb0']);
  var sand = PX.pal(['#b89a5e', '#e2c98c', '#f4e4b0']);
  var grass = PX.pal(['#2a7d2c', '#3f9e34', '#55c13a', '#7fdc52']);
  var hill = PX.pal(['#3c3d80', '#5558a8', '#7478c6', '#a2a6e6']);
  var forest = PX.pal(['#174a20', '#226a2a', '#2f8a32']);
  function elev(x, y) {
    var nx = (x - W / 2) / (W * 0.5), ny = (y - H / 2) / (H * 0.5), d = Math.sqrt(nx * nx + ny * ny);
    var n = PX.vnoise(x / 16, y / 16, 3) * 0.65 + PX.vnoise(x / 6, y / 6, 4) * 0.35;
    var e = 1.12 - d + (n - 0.5) * 0.6;
    for (var i = 0; i < Z.length; i++) {
      var zd = Math.hypot(x - Z[i][0] * W, (y - Z[i][1] * H) * 1.3);
      if (zd < 12) e = Math.max(e, 0.35 - zd * 0.01);
    }
    return e;
  }
  g.drawImage(PX.paint(W, H, function (x, y) {
    var e = elev(x, y);
    if (e < 0.12) {
      var c = PX.ramp(water, 0.2 + e * 2.5, x, y, 2);
      if (y % 4 === 0 && PX.hash(x >> 2, y, 1) < 0.3 && e < 0.05) c = water[3];
      return c;
    }
    if (e < 0.19) return PX.ramp(sand, (e - 0.12) / 0.07 + 0.2, x, y, 2);
    var m = PX.vnoise(x / 8, y / 8, 8);
    if (y < H * 0.36 && e > 0.38 && m > 0.45) return m > 0.74 && e > 0.6 ? [244, 246, 255] : PX.ramp(hill, (m - 0.45) * 4, x, y, 2);
    if (PX.vnoise(x / 5, y / 5, 9) > 0.66) return PX.ramp(forest, PX.hash(x, y, 2) * 0.8 + 0.2, x, y, 2);
    return PX.ramp(grass, 0.45 + (PX.vnoise(x / 4, y / 4, 5) - 0.5) * 0.9, x, y, 2);
  }), 0, 0);

  /* dotted paths from the Hearth to every zone */
  var hx = Z[0][0] * W, hy = Z[0][1] * H;
  for (var i = 1; i < Z.length; i++) {
    var tx = Z[i][0] * W, ty = Z[i][1] * H, len = Math.hypot(tx - hx, ty - hy);
    for (var s = 0; s < len; s += 1) {
      if (Math.floor(s) % 3 === 2) continue;
      var t = s / len, bend = Math.sin(t * Math.PI) * 4 * (i % 2 ? 1 : -1);
      var px = hx + (tx - hx) * t + bend * (ty - hy) / len, py = hy + (ty - hy) * t - bend * (tx - hx) / len;
      g.fillStyle = '#5a3a1a'; g.fillRect(Math.round(px), Math.round(py) + 1, 1, 1);
      g.fillStyle = '#f4e0a8'; g.fillRect(Math.round(px), Math.round(py), 1, 1);
    }
  }

  /* 9x9 zone icons */
  var C = { k: '#1a1626', w: '#e8dcc0', r: '#c8402a', o: '#ff9a3a', y: '#ffe066', b: '#4a7ad8', c: '#7fe9ff', p: '#ff6ab0', g: '#2f8a32', G: '#7fdc52', t: '#6a3a24', s: '#c3c8d2', d: '#4a4a5a', m: '#f0c040', v: '#8a5ae0' };
  var icons = [
    ['....k....', '...krk...', '..krrrk..', '.krrrrrk.', 'kkkkkkkkk', '.kwwwwwk.', '.kwokwwk.', '.kwykwwk.', '.kkkkkkk.'],
    ['....k....', '..kkmkk..', '.kmmmmmk.', 'kkkkkkkkk', '.kwkwkwk.', '.kwkwkwk.', '.kwkwkwk.', 'kkkkkkkkk', 'kwwwwwwwk'],
    ['.p.....c.', '.k..k..k.', '.kk.k.kk.', '.kpkkkck.', '.kkkckkk.', '.kckkkpk.', '.kkkpkkk.', '.kpkkkck.', 'kkkkkkkkk'],
    ['......k..', '..kkkkc..', '.ksssskk.', 'kssssssk.', 'kssssssk.', 'kkkkkkkkk', '.kdddddk.', '.kdbbddk.', '.kkkkkkk.'],
    ['....o....', '...oyo...', '...oyo...', '..kkkkk..', 'kddddddk.', '.kkdddkk.', '...kdk...', '..kdddk..', '.kkkkkkk.'],
    ['....k....', '...kpk...', '..kpwpk..', '.kpwpwpk.', 'kpwpwpwpk', 'kkkkkkkkk', '.k.mym.k.', '.k.yom.k.', 'kkkkkkkkk'],
    ['..gGGGg..', '.gGGgGGg.', 'gGgGGGgGg', 'gGGGgGGGg', '.gGgGGgg.', '...ktk...', '...ktk...', '..kttk...', '.kt.ttk..'],
    ['kkkkkkkkk', 'ksssssssk', 'ksdddddsk', 'ksdmmmdsk', 'ksdmkmdsk', 'ksdmmmdsk', 'ksdddddsk', 'ksssssssk', 'kkkkkkkkk']
  ];
  icons.forEach(function (rows, i) {
    var ox = Math.round(Z[i][0] * W) - 4, oy = Math.round(Z[i][1] * H) - 5;
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(ox + 1, oy + 9, 8, 1);
    rows.forEach(function (row, y) {
      for (var x = 0; x < row.length; x++) { var c = C[row[x]]; if (c) { g.fillStyle = c; g.fillRect(ox + x, oy + y, 1, 1); } }
    });
  });
})();
