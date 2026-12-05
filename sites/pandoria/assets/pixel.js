/*
 * pixel.js: a tiny procedural pixel-art scene engine.
 * Every scene is drawn in code at low resolution and scaled up with
 * image-rendering: pixelated. No images, no dependencies.
 * This file is an identical copy in every site folder so that each
 * folder can be deployed on its own. Edit one, then copy it to the others.
 */
(function () {
  'use strict';

  /* ---------- helpers ---------- */
  var B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function bay(x, y) { return (B4[((y & 3) << 2) | (x & 3)] + 0.5) / 16; }
  function hex(h) { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function pal(a) { return a.map(hex); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(x, y, s) {
    var n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  function mk(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
    var g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    return [c, g];
  }
  function rect(g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  /* paint a canvas pixel by pixel: fn(x,y) returns [r,g,b(,a)] or null */
  function paint(w, h, fn) {
    var p = mk(w, h), c = p[0], g = p[1];
    var im = g.createImageData(c.width, c.height), d = im.data;
    for (var y = 0; y < c.height; y++) {
      for (var x = 0; x < c.width; x++) {
        var col = fn(x, y);
        if (col) {
          var i = (y * c.width + x) * 4;
          d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = col[3] === undefined ? 255 : col[3];
        }
      }
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  /* pick from a colour ramp with ordered (Bayer) dithering between steps */
  function ramp(C, f, x, y, sharp) {
    var n = C.length - 1;
    f = clamp(f, 0, 1) * n;
    var i = Math.min(n - 1, Math.floor(f));
    var fr = clamp((f - i - 0.5) * (sharp || 2.5) + 0.5, 0, 1);
    return fr > bay(x, y) ? C[i + 1] : C[i];
  }
  /* smooth 1D ridge noise in -1..1, scaled to screen height so scenes look alike at any aspect */
  function ridgeFn(r, H, freqs, amps) {
    var ph = freqs.map(function () { return r() * Math.PI * 2; });
    var norm = amps.reduce(function (a, b) { return a + b; }, 0);
    return function (x) {
      var v = 0;
      for (var k = 0; k < freqs.length; k++) v += amps[k] * Math.sin((x / H) * freqs[k] * Math.PI * 2 + ph[k]);
      return v / norm;
    };
  }
  /* 2D value noise */
  function vnoise(x, y, s) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  /* A cluster of shaded "balls": clouds, canopies, bushes.
     blobs: [{x,y,r,ry}], P: palette dark->light, L: direction towards the light. */
  function blobSprite(blobs, P, L, opt) {
    opt = opt || {};
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    blobs.forEach(function (b) {
      var ry = b.ry || b.r;
      x0 = Math.min(x0, b.x - b.r); x1 = Math.max(x1, b.x + b.r);
      y0 = Math.min(y0, b.y - ry); y1 = Math.max(y1, b.y + ry);
    });
    x0 = Math.floor(x0) - 1; y0 = Math.floor(y0) - 1;
    var w = Math.ceil(x1 - x0) + 2, h = Math.ceil(y1 - y0) + 2;
    var ll = Math.hypot(L[0], L[1]) || 1, lx = L[0] / ll, ly = L[1] / ll;
    var cut = opt.cut === undefined ? Infinity : opt.cut;
    function inside(X, Y) {
      if (Y > cut) return false;
      for (var i = 0; i < blobs.length; i++) {
        var b = blobs[i], dx = (X - b.x) / b.r, dy = (Y - b.y) / (b.ry || b.r);
        if (dx * dx + dy * dy < 1) return true;
      }
      return false;
    }
    var c = paint(w, h, function (px, py) {
      var X = px + x0 + 0.5, Y = py + y0 + 0.5;
      if (Y > cut) return null;
      var best = -1, nx = 0, ny = 0;
      for (var i = 0; i < blobs.length; i++) {
        var b = blobs[i], dx = (X - b.x) / b.r, dy = (Y - b.y) / (b.ry || b.r), dd = dx * dx + dy * dy;
        if (dd < 1 && 1 - dd > best) { best = 1 - dd; nx = dx; ny = dy; }
      }
      if (best < 0) return null;
      if (opt.outline && (!inside(X + 1, Y) || !inside(X - 1, Y) || !inside(X, Y + 1) || !inside(X, Y - 1))) return P[0];
      var s = clamp((nx * lx + ny * ly) * 0.55 + 0.5 + (opt.lift || 0), 0, 1);
      if (opt.speck && hash(px, py, 7) < opt.speck) s = clamp(s + (hash(px, py, 9) < 0.5 ? -0.2 : 0.2), 0, 1);
      return ramp(P, s, px, py, opt.sharp || 3);
    });
    return { c: c, x: x0, y: y0 };
  }

  /* ---------- layers ---------- */
  function stat(c, f, x, y) {
    return { f: f, draw: function (g, t, dy) { g.drawImage(c, x || 0, (y || 0) + dy); } };
  }

  function cloudLayer(r, W, H, o) {
    var sprites = [];
    var n = Math.max(2, Math.round(o.n * Math.max(1, W / H)));
    for (var i = 0; i < n; i++) {
      var k = 3 + Math.floor(r() * 4);
      var R = H * o.size * (0.7 + r() * 0.6);
      var blobs = [];
      for (var j = 0; j < k; j++) {
        var m = Math.sin(((j + 0.5) / k) * Math.PI);
        var br = R * (0.55 + 0.5 * m) * (0.85 + r() * 0.3);
        blobs.push({ x: j * R * (o.spread || 0.85) + r() * R * 0.3, y: -m * R * (o.rise === undefined ? 0.6 : o.rise) + r() * R * 0.15, r: br, ry: br * (o.flat || 1) });
      }
      var sp = blobSprite(blobs, o.P, o.L, { cut: R * (o.cutAt === undefined ? 0.3 : o.cutAt), sharp: 3 });
      sprites.push({ c: sp.c, w: sp.c.width, x: r() * (W + sp.c.width), y: H * (o.y0 + r() * (o.y1 - o.y0)), v: o.speed * (0.6 + r() * 0.8) });
    }
    return {
      f: o.f,
      draw: function (g, t, dy) {
        for (var i = 0; i < sprites.length; i++) {
          var s = sprites[i], span = W + s.w;
          var x = (((s.x + t * s.v) % span) + span) % span - s.w;
          g.drawImage(s.c, Math.round(x), Math.round(s.y + dy));
        }
      }
    };
  }

  /* mountain range: P = [shade, base, lit, crest], snow optional */
  function range(r, W, H, o) {
    var rf = ridgeFn(r, H, [0.9, 2.3, 5.1, 11.7], [1, 0.55, 0.22, 0.08]);
    var tops = [];
    for (var x = -3; x < W + 3; x++) tops[x + 3] = Math.round(H * o.base - (rf(x + o.shift * H) * 0.5 + 0.5) * H * o.amp);
    var P = pal(o.P), Hz = hex(o.haze), Sn = o.snow ? pal(o.snow) : null;
    var minTop = Math.min.apply(null, tops);
    return paint(W, H, function (x, y) {
      var top = tops[x + 3];
      if (y < top) return null;
      var lit = tops[x + 1] > tops[x + 5];
      var depth = y - top;
      var col = depth < 1 ? (lit ? P[3] : P[1]) : (lit ? P[2] : P[1]);
      if (!lit && depth > 1 && hash(x, y, 3) < 0.06) col = P[0];
      if (lit && hash(x, y, 5) < 0.05) col = P[1];
      if (Sn && top < H * o.snowLine && depth < 2 + (H * o.snowLine - top) * 0.5 * hash(x, 0, 11) + 2) col = lit ? Sn[1] : Sn[0];
      var f = (y - minTop) / (H - minTop);
      var q = Math.floor(clamp(f * (o.hazeAmt || 0.7), 0, 1) * 4 + bay(x, y)) / 4;
      return q > 0 ? [col[0] + (Hz[0] - col[0]) * q * 0.8, col[1] + (Hz[1] - col[1]) * q * 0.8, col[2] + (Hz[2] - col[2]) * q * 0.8] : col;
    });
  }

  /* ---------- SCENE: bright day meadow ---------- */
  function dayScene(seed, opt) {
    opt = opt || {};
    return function (W, H) {
      var r = rng(seed), L = [], land = W > H;
      var sky = pal(['#2a58c4', '#3470d6', '#4588e2', '#5ea1ec', '#7bb9f2', '#9fd0f7', '#c4e6fb', '#e2f4fd']);
      L.push(stat(paint(W, H, function (x, y) { return ramp(sky, y / (H * 0.74), x, y, 2.6); }), 0));
      L.push(cloudLayer(r, W, H, { n: 2, size: 0.05, y0: 0.05, y1: 0.24, speed: 0.9, f: 0.03, flat: 0.8,
        P: pal(['#8fa7d6', '#bcd0ee', '#e3eefc', '#ffffff']), L: [-0.5, -1] }));
      L.push(stat(range(r, W, H, { base: 0.56, amp: 0.2, shift: 3, P: ['#5a5aa6', '#6c6fb9', '#8589cf', '#a9adec'], haze: '#a8c6f0', hazeAmt: 0.55, snow: ['#c9cdf2', '#f4f6ff'], snowLine: 0.42 }), 0.06));
      L.push(stat(range(r, W, H, { base: 0.66, amp: 0.16, shift: 7, P: ['#3c3c84', '#4a4b96', '#5d60ad', '#7c80cc'], haze: '#8eaee6', hazeAmt: 0.4 }), 0.1));
      L.push(cloudLayer(r, W, H, { n: 1.2, size: 0.085, y0: 0.18, y1: 0.36, speed: 1.6, f: 0.12,
        P: pal(['#8fa7d6', '#bcd0ee', '#e8f1ff', '#ffffff']), L: [-0.5, -1] }));
      /* the tall peak in front, with bright green grassy slopes */
      var cx = Math.round(W * (land ? 0.64 : 0.58)), peakTop = H * (opt.peakTop || 0.14);
      var rn = ridgeFn(r, H, [3.1, 7.7, 15], [1, 0.5, 0.25]);
      var gn = ridgeFn(r, H, [4.3, 9.1], [1, 0.6]);
      var tops = [];
      for (var x = -3; x < W + 3; x++) {
        var dx = Math.abs(x - cx);
        tops[x + 3] = Math.round(peakTop + H * 0.6 * (1 - Math.exp(-dx / (Math.min(H, W * 0.7) * 0.3))) + rn(x) * H * 0.018 * Math.min(1, dx / 6));
      }
      var rock = pal(['#33357a', '#4a4c98', '#6366b6', '#8286d4']), snow = pal(['#bfc4ef', '#ffffff']);
      var grass = pal(['#2a7d2c', '#38a134', '#4fbf38', '#72d84a', '#9cee6a']);
      L.push(stat(paint(W, H, function (x, y) {
        var top = tops[x + 3];
        if (y < top) return null;
        var lit = tops[x + 1] > tops[x + 5] || (x < cx && tops[x + 2] >= tops[x + 4]);
        var gl = H * 0.4 + gn(x) * H * 0.035 + Math.abs(x - cx) * 0.08;
        var depth = y - top;
        if (top < peakTop + H * 0.07 && depth < 3 + hash(x, 1, 2) * 3) return lit ? snow[1] : snow[0];
        if (y < gl) {
          var c = lit ? (depth < 1 ? rock[3] : rock[2]) : rock[1];
          if (hash(x, y, 4) < 0.07) c = lit ? rock[1] : rock[0];
          return c;
        }
        var s = lit ? 0.62 : 0.3;
        if (depth < 1) s += 0.25;
        s += (hash(x, y, 6) - 0.5) * 0.18;
        s -= clamp((y - gl) / (H * 0.5), 0, 1) * 0.15;
        return ramp(grass, s, x, y, 2);
      }), 0.16));
      /* flat bright green meadow */
      var y0 = Math.round(H * 0.8), mg = pal(['#46ad32', '#55c13a', '#63cf42', '#7fdc52', '#9be86a']);
      var flowers = pal(['#ffffff', '#ffe066', '#ff8fc8', '#bfe3ff']);
      L.push(stat(paint(W, H, function (x, y) {
        var tuft = hash(x, 0, 21) < 0.18 ? 1 + (hash(x, 0, 22) < 0.4 ? 1 : 0) : 0;
        if (y < y0 - tuft) return null;
        if (y < y0) return mg[3];
        if (y === y0) return mg[4];
        var f = 1 - (y - y0) / (H - y0);
        var band = ((Math.floor((x + (y - y0) * 1.3) / 7)) & 1) ? 0.06 : 0;
        var c = ramp(mg, 0.25 + f * 0.6 + band, x, y, 2);
        var h = hash(x, y, 23);
        if (h < 0.05) c = mg[0];
        else if (h > 0.986) c = flowers[Math.floor(hash(x, y, 24) * 4)];
        return c;
      }), 0.26));
      return L;
    };
  }

  /* ---------- SCENE: twilight spire city (classic or neon) ---------- */
  var TWILIGHT = {
    sky: ['#05071c', '#0a0e2e', '#121848', '#1f1f5c', '#36286a', '#5a3274', '#8e4278', '#d0647a', '#f39a6c', '#ffc27a'],
    moon: ['#c9bd72', '#e3d690', '#f4ecb0', '#fffbe2'], glow: '#f6efb0',
    cloud: ['#4a2050', '#8a3a66', '#d0607a', '#f49a7a', '#ffd09a'],
    city: ['#0f0c1f', '#1c1838', '#2c2756', '#4a4386'], win: ['#ffd27a', '#7fe9ff', '#ff7ab8', '#fff3c4'],
    cliff: ['#140d1f', '#22182f', '#33243f', '#4b3556'],
    fol: ['#2a0610', '#5a0e1e', '#8a1830', '#b82638', '#e2484a', '#ff7a6a'],
    trunk: ['#1a0810', '#3e1220'], ground: '#12060e', far: '#2e2350', stars: ['#ffffff', '#cfe0ff', '#fff1c4']
  };
  var NEON = {
    sky: ['#05060c', '#0a0b16', '#121424', '#1b1d33', '#272448', '#382a66', '#4f2f88', '#6a3fb0', '#3f8fc0', '#7fe4f0'],
    moon: ['#8b92a0', '#b9bfca', '#dde1e8', '#f6f8fb'], glow: '#dfe3ea',
    cloud: ['#191430', '#35285f', '#5c3aa0', '#8a64dc', '#9fe9f4'],
    city: ['#0b0c14', '#161824', '#262a3a', '#454b66'], win: ['#7fe9ff', '#c08bff', '#ff5fd2', '#e8f6ff'],
    cliff: ['#08090e', '#12141c', '#1c1f2a', '#2c3042'],
    fol: ['#120822', '#24104a', '#3c1c72', '#5a2ca4', '#7f4fd8', '#b996ff'],
    trunk: ['#0a0812', '#241a3a'], ground: '#06060a', far: '#1e2238', stars: ['#ffffff', '#bff4ff', '#e2d2ff'],
    neon: ['#22d3ee', '#a78bfa', '#ff5fd2']
  };

  function twilightScene(seed, opt) {
    opt = opt || {};
    var T = opt.neon ? NEON : TWILIGHT;
    return function (W, H) {
      var r = rng(seed), L = [], land = W > H;
      var sky = pal(T.sky);
      L.push(stat(paint(W, H, function (x, y) { return ramp(sky, y / (H * 0.72), x, y, 2.4); }), 0));
      /* stars */
      var stars = [], ns = Math.round(W * H / 70);
      for (var i = 0; i < ns; i++) {
        var sy = Math.pow(r(), 1.6) * H * 0.55;
        stars.push({ x: Math.floor(r() * W), y: Math.floor(sy), b: 0.35 + r() * 0.65 * (1 - sy / (H * 0.6)), sp: 0.6 + r() * 2.2, ph: r() * 7, c: T.stars[Math.floor(r() * 3)], big: r() < 0.05 });
      }
      L.push({ f: 0, draw: function (g, t) {
        for (var i = 0; i < stars.length; i++) {
          var s = stars[i], a = clamp(s.b * (0.55 + 0.45 * Math.sin(t * s.sp + s.ph)), 0, 1);
          g.globalAlpha = a; g.fillStyle = s.c; g.fillRect(s.x, s.y, 1, 1);
          if (s.big) { g.globalAlpha = a * 0.45; g.fillRect(s.x - 1, s.y, 3, 1); g.fillRect(s.x, s.y - 1, 1, 3); }
        }
        g.globalAlpha = 1;
      } });
      /* huge pale moon with a dithered halo */
      var mr = Math.round(H * (opt.moonR || 0.13)), mcx = Math.round(W * (land ? 0.27 : 0.34)), mcy = Math.round(H * 0.25);
      var craters = [];
      for (var c = 0; c < 7; c++) { var a = r() * 6.28, d = r() * 0.7; craters.push({ x: Math.cos(a) * d * mr, y: Math.sin(a) * d * mr, r: mr * (0.08 + r() * 0.14) }); }
      var M = pal(T.moon), G = hex(T.glow), box = mr * 3;
      var moon = paint(box * 2, box * 2, function (x, y) {
        var X = x - box + 0.5, Y = y - box + 0.5, dist = Math.hypot(X, Y);
        if (dist >= mr) {
          var f = (dist - mr) / mr;
          if (f < 0.12) return [G[0], G[1], G[2], 64];
          if (f < 0.3) return [G[0], G[1], G[2], 34];
          if (f < 0.6) return [G[0], G[1], G[2], 16];
          if (f < 0.75 && bay(x, y) < 0.5) return [G[0], G[1], G[2], 12];
          return null;
        }
        var nx = X / mr, ny = Y / mr;
        var s = 0.62 - (nx + ny) * 0.3;
        for (var k = 0; k < craters.length; k++) {
          var cr = craters[k], cd = Math.hypot(X - cr.x, Y - cr.y);
          if (cd < cr.r) { s -= 0.22; if ((X - cr.x) + (Y - cr.y) > cr.r * 0.6) s += 0.3; }
        }
        if (dist > mr - 1.2) s -= 0.15;
        return ramp(M, s, x, y, 2);
      });
      L.push(stat(moon, 0.03, mcx - box, mcy - box));
      /* pink-orange (or violet-cyan) streaky sunset clouds, lit from below */
      L.push(cloudLayer(r, W, H, { n: 2.2, size: 0.04, y0: 0.42, y1: 0.6, speed: 0.7, f: 0.05, flat: 0.42, spread: 1.3, rise: 0.25, cutAt: 0.5,
        P: pal(T.cloud), L: [0.35, 1] }));
      /* far skyline */
      var farC = T.far, fy = Math.round(H * 0.66);
      var far = mk(W, H), fg = far[1];
      for (var fx = 0; fx < W;) {
        var bw = 2 + Math.floor(r() * 5), bh = Math.round(H * (0.02 + r() * 0.1));
        rect(fg, fx, fy - bh, bw, H - fy + bh, farC);
        if (r() < 0.25) rect(fg, fx + Math.floor(bw / 2), fy - bh - Math.round(H * 0.05 * r()) - 2, 1, Math.round(H * 0.05) + 2, farC);
        for (var wy = fy - bh + 2; wy < fy; wy += 3) for (var wx = fx; wx < fx + bw; wx += 2) if (r() < 0.12) { fg.globalAlpha = 0.5; rect(fg, wx, wy, 1, 1, T.win[Math.floor(r() * 2)]); fg.globalAlpha = 1; }
        fx += bw + (r() < 0.3 ? 1 : 0);
      }
      L.push(stat(far[0], 0.08));
      /* rocky cliffs and the spire city */
      var cn = ridgeFn(r, H, [1.7, 4.9, 12.3, 31], [1, 0.45, 0.25, 0.15]);
      var ct = [];
      for (var x = 0; x < W; x++) ct[x] = Math.round(H * 0.7 + cn(x + 11 * H) * H * 0.045 - Math.max(0, Math.sin(x / W * Math.PI)) * H * 0.04);
      var CL = pal(T.cliff);
      var cliff = paint(W, H, function (x, y) {
        var top = ct[x];
        if (y < top) return null;
        var d = y - top;
        if (d < 1) return CL[3];
        if (d < 3) return bay(x, y) < 0.5 ? CL[2] : CL[1];
        var strata = (y + Math.floor(hash(x >> 2, 0, 31) * 4)) % 6 === 0;
        if (strata) return CL[0];
        if (hash(x, 0, 35) < 0.07 && hash(x, y >> 2, 36) < 0.8) return CL[0];
        if (hash(x - 1, 0, 35) < 0.07 && d > 3) return CL[2];
        var h = hash(x, y, 33);
        if (h < 0.06) return CL[0];
        if (h > 0.95) return CL[2];
        if (x > 0 && ct[x - 1] - top > 1 && d < 10) return CL[2];
        return CL[1];
      });
      var cg = cliff.getContext('2d');
      var wins = [], strips = [], boards = [];
      var C = T.city;
      function spire(sx, h, w) {
        var base = ct[clamp(sx, 0, W - 1)] + 2, top = base - h;
        var segs = [[0, 0.58, 0], [0.58, 0.84, 1], [0.84, 1, 2]];
        segs.forEach(function (sg) {
          var sw = Math.max(1, w - sg[2] * 2), sx0 = sx + sg[2];
          var ya = Math.round(base - h * sg[1]), yb = Math.round(base - h * sg[0]);
          rect(cg, sx0, ya, sw, yb - ya, C[1]);
          if (sw > 2) { rect(cg, sx0, ya, 1, yb - ya, C[3]); rect(cg, sx0 + sw - 1, ya, 1, yb - ya, C[0]); }
          rect(cg, sx0, ya, sw, 1, C[2]);
        });
        for (var ry = base - 7; ry > top + 4; ry -= 7 + Math.floor(r() * 4)) rect(cg, sx, ry, w, 1, C[2]);
        if (w >= 5 && r() < 0.5) { var py = Math.round(base - h * (0.45 + r() * 0.25)); rect(cg, sx - 2, py, w + 4, 1, C[3]); rect(cg, sx - 1, py + 1, w + 2, 1, C[0]); }
        var ant = 3 + Math.floor(r() * h * 0.12);
        rect(cg, sx + Math.floor(w / 2), top - ant, 1, ant, C[2]);
        wins.push({ x: sx + Math.floor(w / 2), y: top - ant - 1, c: '#ff4a5a', k: 2, p: r() * 4 });
        for (var wy = top + 3; wy < base - 2; wy += 3) {
          var segInset = wy < base - h * 0.84 ? 2 : wy < base - h * 0.58 ? 1 : 0;
          for (var wx = sx + 1 + segInset; wx < sx + w - 1 - segInset; wx += 2) {
            if (r() < 0.34) wins.push({ x: wx, y: wy, c: T.win[Math.floor(r() * T.win.length)], k: r() < 0.1 ? 1 : 0, p: r() * 9, s: 0.5 + r() * 2 });
          }
        }
        if (T.neon) {
          if (w >= 4 && r() < 0.7) strips.push({ x: sx + (r() < 0.5 ? 1 : w - 2), y0: Math.round(base - h * 0.55), y1: base - 2, c: T.neon[Math.floor(r() * 3)], p: r() * 9 });
          if (w >= 6 && r() < 0.6) boards.push({ x: sx - 1, y: Math.round(base - h * (0.3 + r() * 0.3)), w: Math.min(7, w + 2), h: 3, c: T.neon[Math.floor(r() * 3)], p: r() * 9 });
        }
      }
      var hero = Math.round(W * (land ? 0.62 : 0.66));
      var nsp = Math.max(5, Math.round(W / 8));
      var xs = [];
      for (var k2 = 0; k2 < nsp; k2++) xs.push(Math.floor(r() * W));
      xs.sort(function (a, b) { return Math.abs(b - hero) - Math.abs(a - hero); });
      xs.forEach(function (sx) {
        var near = 1 - Math.min(1, Math.abs(sx - hero) / (W * 0.6));
        spire(sx, Math.round(H * (0.12 + r() * 0.2 + near * 0.18)), 3 + Math.floor(r() * 5));
      });
      spire(hero - 4, Math.round(H * 0.6), 9);
      L.push({ f: 0.14, draw: function (g, t, dy) {
        g.drawImage(cliff, 0, dy);
        for (var i = 0; i < wins.length; i++) {
          var w = wins[i];
          if (w.k === 2) { if (((t * 0.9 + w.p) % 2) > 1) continue; }
          else if (w.k === 1 && Math.sin(t * w.s + w.p) < -0.2) continue;
          g.fillStyle = w.c; g.fillRect(w.x, w.y + dy, 1, 1);
        }
        for (var j = 0; j < strips.length; j++) {
          var s = strips[j];
          if (Math.floor(t * 6 + s.p * 11) % 37 === 0) continue;
          g.globalAlpha = 0.25; g.fillStyle = s.c; g.fillRect(s.x - 1, s.y0 + dy, 3, s.y1 - s.y0);
          g.globalAlpha = 0.75 + 0.25 * Math.sin(t * 2 + s.p); g.fillRect(s.x, s.y0 + dy, 1, s.y1 - s.y0);
        }
        for (var b = 0; b < boards.length; b++) {
          var bo = boards[b];
          g.globalAlpha = 0.22; g.fillStyle = bo.c; g.fillRect(bo.x - 1, bo.y - 1 + dy, bo.w + 2, bo.h + 2);
          g.globalAlpha = 0.95; g.fillRect(bo.x, bo.y + dy, bo.w, bo.h);
          g.globalAlpha = 0.6; g.fillStyle = '#0b0c14'; g.fillRect(bo.x + Math.floor(t * 3 + bo.p) % bo.w, bo.y + 1 + dy, 1, 1);
        }
        g.globalAlpha = 1;
      } });
      /* foreground foliage and trees */
      var FP = pal(T.fol), Ltw = [-0.6, -0.8];
      var fol = mk(W, H), fl = fol[1];
      fl.fillStyle = T.ground; fl.fillRect(0, Math.round(H * 0.95), W, H);
      function tree(tx, ty, size) {
        var tw = Math.max(2, Math.round(H * 0.025 * size));
        rect(fl, tx - tw / 2, ty, tw, H - ty, T.trunk[0]);
        rect(fl, tx - tw / 2, ty, 1, H - ty, T.trunk[1]);
        rect(fl, tx - tw / 2 - 2, ty + H * 0.08 * size, tw + 4, 1, T.trunk[0]);
        var bl = [], R = H * 0.11 * size;
        for (var i = 0; i < 11; i++) { var a = r() * 6.28, d = Math.sqrt(r()) * R; bl.push({ x: tx + Math.cos(a) * d * 1.2, y: ty + Math.sin(a) * d * 0.8, r: R * (0.35 + r() * 0.3) }); }
        var sp = blobSprite(bl, FP, Ltw, { outline: true, speck: 0.06 });
        fl.drawImage(sp.c, sp.x, sp.y);
      }
      tree(Math.round(W * (land ? 0.06 : -0.02)), Math.round(H * 0.52), land ? 1.2 : 1);
      tree(Math.round(W * (land ? 0.95 : 1.02)), Math.round(H * 0.56), land ? 1.1 : 0.9);
      if (land) tree(Math.round(W * 0.84), Math.round(H * 0.7), 0.6);
      var bb = [];
      for (var bx = -4; bx < W + 8; bx += 3 + r() * 5) bb.push({ x: bx, y: H * (0.92 + r() * 0.04), r: H * (0.035 + r() * 0.04) });
      var bs = blobSprite(bb, FP, Ltw, { outline: true, speck: 0.08, lift: -0.05 });
      fl.drawImage(bs.c, bs.x, bs.y);
      L.push(stat(fol[0], 0.24));
      return L;
    };
  }

  /* ---------- SCENE: autumn forest with a glowing path ---------- */
  function forestScene(seed) {
    return function (W, H) {
      var r = rng(seed), L = [];
      var cx = W / 2, hz = Math.round(H * 0.56);
      var back = pal(['#fff2c4', '#ffd47c', '#f2a24a', '#cc662a', '#8e3620', '#5c1f1a', '#38131a', '#200b12', '#150810']);
      L.push(stat(paint(W, H, function (x, y) {
        var d = Math.hypot((x - cx) / (H * 0.85), (y - hz) / (H * 0.5));
        return ramp(back, d, x, y, 2.2);
      }), 0));
      var U = Math.min(W, H * 1.2) * 0.5;
      function pathHalf(t) { return 1 + t * Math.min(W * 0.3, H * 0.6); }
      function pathC(t) { return cx + Math.sin(t * 2.4) * W * 0.03 * (1 - t); }
      /* trees placed in perspective from far to near */
      var trees = [];
      var nt = Math.round(26 + W / 5);
      for (var i = 0; i < nt; i++) {
        var d = 0.04 + Math.pow(r(), 0.8) * 0.96, side = r() < 0.5 ? -1 : 1;
        var off = pathHalf(d) + (0.15 + r() * 2.2) * d * U + 2;
        trees.push({ d: d, x: pathC(d) + side * off, side: side });
      }
      trees.sort(function (a, b) { return a.d - b.d; });
      var cols = [
        ['#9a4a28', '#b8642e'], ['#6e2e20', '#a8552a'], ['#45191a', '#9a4a26'], ['#26100f', '#8a3e22'], ['#150a0b', '#7a3420']
      ];
      function drawTrees(g, lo, hi) {
        trees.forEach(function (tr) {
          if (tr.d < lo || tr.d >= hi) return;
          var gy = hz + (H - hz) * tr.d, w = Math.max(1, Math.round(tr.d * U * 0.14));
          var cc = cols[Math.min(4, Math.floor(tr.d * 5))];
          rect(g, tr.x - w / 2, 0, w, gy, cc[0]);
          if (w >= 2) rect(g, tr.side < 0 ? tr.x + w / 2 - 1 : tr.x - w / 2, 0, 1, gy, cc[1]);
          if (w >= 4) for (var by = 4; by < gy; by += 3) if (hash(Math.round(tr.x), by, 41) < 0.3) rect(g, tr.x - w / 2 + 1 + Math.floor(hash(by, 3, 42) * (w - 2)), by, 1, 2, '#0b0507');
          if (w >= 3 && hash(Math.round(tr.x), 0, 43) < 0.6) { var sy = Math.round(gy * (0.3 + hash(Math.round(tr.x), 1, 44) * 0.3)); rect(g, tr.side < 0 ? tr.x - w / 2 - 2 : tr.x + w / 2, sy, 2, 1, cc[0]); }
          rect(g, tr.x - w / 2 - 1, gy - 1, w + 2, 2, cc[0]);
        });
      }
      var far = mk(W, H); drawTrees(far[1], 0, 0.3);
      var farCan = pal(['#3e1416', '#6a2018', '#94361e', '#b8542a']);
      var fb = [];
      for (var fx = -6; fx < W + 6; fx += 4 + r() * 6) fb.push({ x: fx, y: H * (0.12 + r() * 0.2), r: H * (0.05 + r() * 0.05) });
      var fcs = blobSprite(fb, farCan, [0, 1], { speck: 0.1 });
      far[1].globalAlpha = 0.85; far[1].drawImage(fcs.c, fcs.x, fcs.y); far[1].globalAlpha = 1;
      L.push(stat(far[0], 0.03));
      /* ground and the glowing path */
      var PG = pal(['#c8682e', '#f2a24a', '#ffd88a', '#fff3cc']), GR = pal(['#1a0a0c', '#2a1012', '#3e1614']);
      var litter = pal(['#7a2a18', '#b8481e', '#e07a2a', '#f6b04a']);
      L.push(stat(paint(W, H, function (x, y) {
        if (y < hz) return null;
        var t = (y - hz) / (H - hz), hw = pathHalf(t), pc = pathC(t), dx = Math.abs(x - pc) / hw;
        if (dx < 1) {
          var s = (1 - dx) * 0.75 + (1 - t) * 0.35;
          var c = ramp(PG, s, x, y, 2);
          if (hash(x, y, 51) < 0.05) c = PG[0];
          return c;
        }
        var near = clamp(1 - (dx - 1) * 0.9, 0, 1);
        var col = ramp(GR, 0.3 + near * 0.6 + t * 0.2, x, y, 2);
        var h = hash(x, y, 52);
        if (h < 0.08 + near * 0.18) col = litter[Math.min(3, Math.floor(hash(x, y, 53) * (2 + near * 2)))];
        return col;
      }), 0.06));
      /* god rays */
      var rays = mk(W, H), rg = rays[1];
      rg.fillStyle = '#ffd890';
      for (var k = 0; k < 5; k++) {
        var ax = cx + (r() - 0.5) * W * 0.9, aw = 2 + r() * W * 0.06;
        rg.globalAlpha = 0.05 + r() * 0.05;
        rg.beginPath(); rg.moveTo(ax, 0); rg.lineTo(ax + aw, 0); rg.lineTo(cx + aw * 0.5, hz + 4); rg.lineTo(cx - aw * 0.5, hz + 4); rg.closePath(); rg.fill();
      }
      L.push(stat(rays[0], 0.03));
      var mid = mk(W, H); drawTrees(mid[1], 0.3, 0.62); L.push(stat(mid[0], 0.08));
      /* motes rising over the path */
      var motes = [];
      for (var m = 0; m < Math.round(W / 6) + 6; m++) motes.push({ t: r(), u: (r() - 0.5) * 1.6, v: 1.5 + r() * 3, p: r() * 6 });
      L.push({ f: 0.06, draw: function (g, t, dy) {
        g.fillStyle = '#fff3cc';
        for (var i = 0; i < motes.length; i++) {
          var mo = motes[i], span = H - hz, y = H - (((mo.t * span + t * mo.v) % span + span) % span);
          var tt = (y - hz) / span, x = pathC(tt) + mo.u * pathHalf(tt);
          g.globalAlpha = clamp(0.35 + 0.5 * Math.sin(t * 2 + mo.p), 0, 1) * (0.4 + tt * 0.6);
          g.fillRect(Math.round(x), Math.round(y + dy), 1, 1);
        }
        g.globalAlpha = 1;
      } });
      var near = mk(W, H); drawTrees(near[1], 0.62, 1.01); L.push(stat(near[0], 0.14));
      /* red / orange canopy */
      var CP = pal(['#2a0a0c', '#5c1414', '#8e2418', '#b8321e', '#e0602a', '#f6a04a']);
      var cb = [];
      for (var cx2 = -8; cx2 < W + 10; cx2 += 3 + r() * 6) {
        var edge = Math.abs(cx2 - cx) / (W / 2);
        cb.push({ x: cx2, y: H * (-0.04 + r() * 0.12 + edge * 0.08), r: H * (0.06 + r() * 0.07) });
        if (r() < 0.6) cb.push({ x: cx2 + r() * 4, y: H * (0.1 + r() * 0.08 + edge * 0.14), r: H * (0.03 + r() * 0.04) });
      }
      var can = blobSprite(cb, CP, [0, 1], { outline: true, speck: 0.12, lift: 0.05 });
      L.push(stat(can.c, 0, can.x, can.y));
      /* falling leaves */
      var leaves = [], LC = ['#e0602a', '#f6a04a', '#b8321e', '#ffcf6a'];
      for (var lf = 0; lf < Math.round(10 + W / 8); lf++) leaves.push({ x: r() * W, y: r() * H, v: 4 + r() * 7, a: 2 + r() * 5, w: 0.6 + r() * 1.4, p: r() * 6, c: LC[Math.floor(r() * 4)] });
      L.push({ f: 0, draw: function (g, t) {
        for (var i = 0; i < leaves.length; i++) {
          var l = leaves[i], y = ((l.y + t * l.v) % (H + 8)) - 4;
          var x = (((l.x + Math.sin(t * l.w + l.p) * l.a + t * 1.2) % (W + 6)) + W + 6) % (W + 6) - 3;
          g.fillStyle = l.c;
          if (Math.cos(t * l.w * 2 + l.p) > 0) g.fillRect(Math.round(x), Math.round(y), 2, 1);
          else g.fillRect(Math.round(x), Math.round(y), 1, 2);
        }
      } });
      return L;
    };
  }

  /* ---------- backdrop runner ---------- */
  function Backdrop(canvas, opts) {
    var g = canvas.getContext('2d');
    var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    var reduced = mq.matches, W = 0, H = 0, S = 4, scenes = [], buf = null, raf = 0, last = 0;
    var builders = opts.scenes;
    function resize() {
      var vw = window.innerWidth, vh = window.innerHeight;
      S = clamp(Math.round(vh / (opts.rows || 180)), 3, 7);
      var nW = Math.ceil(vw / S), nH = Math.ceil(vh / S);
      if (nW === W && nH === H) return;
      W = nW; H = nH;
      canvas.width = W; canvas.height = H;
      canvas.style.width = W * S + 'px'; canvas.style.height = H * S + 'px';
      g.imageSmoothingEnabled = false;
      scenes = builders.map(function (b) { return b(W, H); });
      buf = scenes.length > 1 ? mk(W, H) : null;
      draw(performance.now());
    }
    function drawScene(ctx, layers, t, s) {
      for (var i = 0; i < layers.length; i++) layers[i].draw(ctx, t, Math.round(s * layers[i].f));
    }
    function draw(now) {
      var t = reduced ? 0 : now / 1000;
      var s = reduced ? 0 : Math.min(window.scrollY / S, H * 0.6);
      var m = opts.mix ? opts.mix() : 0;
      if (scenes.length < 2 || m < 0.999) drawScene(g, scenes[0], t, s);
      if (scenes.length > 1 && m > 0.001) {
        var bg = buf[1];
        bg.clearRect(0, 0, W, H);
        drawScene(bg, scenes[1], t, s);
        g.globalAlpha = m; g.drawImage(buf[0], 0, 0); g.globalAlpha = 1;
      }
      if (opts.tint) opts.tint(g, W, H, m);
    }
    function tick(now) {
      raf = requestAnimationFrame(tick);
      if (now - last < 33) return;
      last = now; draw(now);
    }
    function start() {
      cancelAnimationFrame(raf);
      if (reduced) draw(0); else raf = requestAnimationFrame(tick);
    }
    var rt = 0;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 150); });
    window.addEventListener('scroll', function () { if (reduced) requestAnimationFrame(function () { draw(0); }); }, { passive: true });
    (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(function (e) { reduced = e.matches; start(); });
    resize();
    start();
  }

  /* ---------- small UI helpers shared by the sites ---------- */
  /* draw a sprite from rows of characters into a canvas */
  function sprite(canvas, rows, colors) {
    var w = Math.max.apply(null, rows.map(function (r) { return r.length; })), h = rows.length;
    canvas.width = w; canvas.height = h;
    var g = canvas.getContext('2d');
    rows.forEach(function (row, y) {
      for (var x = 0; x < row.length; x++) { var c = colors[row[x]]; if (c) { g.fillStyle = c; g.fillRect(x, y, 1, 1); } }
    });
  }
  /* forms have no backend yet: never send anything, say so clearly */
  function forms() {
    document.querySelectorAll('form[data-todo]').forEach(function (f) {
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!f.reportValidity()) return;
        var out = f.querySelector('[data-form-status]');
        if (out) out.textContent = 'Thanks! This form isn’t connected yet, so nothing was sent. It’s coming soon.';
      });
    });
  }

  window.PX = {
    Backdrop: Backdrop, dayScene: dayScene, twilightScene: twilightScene, forestScene: forestScene,
    sprite: sprite, forms: forms, paint: paint, pal: pal, hex: hex, ramp: ramp, vnoise: vnoise, hash: hash, rng: rng, bay: bay, clamp: clamp
  };
})();
