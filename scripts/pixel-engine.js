/* =========================================================
   pixel-engine.js
   Pequeño motor de arte generativo en pixeles.
   Todo depende de una semilla: misma semilla = mismo mundo.
   ========================================================= */
(function () {
    'use strict';

    // ---------- Aleatoriedad con semilla ----------
    function mulberry32(a) {
        return function () {
            a |= 0;
            a = (a + 0x6d2b79f5) | 0;
            var t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function hashStr(str) {
        var h = 2166136261;
        for (var i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return h >>> 0;
    }

    function makeRng(seed, salt) {
        var r = mulberry32((seed ^ hashStr(salt || '')) >>> 0);
        return {
            next: r,
            range: function (a, b) { return a + r() * (b - a); },
            int: function (a, b) { return Math.floor(a + r() * (b - a + 1)); },
            pick: function (arr) { return arr[Math.floor(r() * arr.length)]; },
            chance: function (p) { return r() < p; }
        };
    }

    // ---------- Color ----------
    function hexToRgb(hex) {
        hex = hex.replace('#', '').trim();
        if (hex.length === 3) hex = hex.split('').map(function (c) { return c + c; }).join('');
        var n = parseInt(hex, 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }

    function luminance(hex) {
        var c = hexToRgb(hex);
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    }

    // Matriz de Bayer 4x4 (normalizada 0..1)
    var BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(function (v) { return (v + 0.5) / 16; });
    var BAYER8 = (function () {
        var m = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
        return m.map(function (v) { return (v + 0.5) / 64; });
    })();

    function bayer4(x, y) { return BAYER4[(y & 3) * 4 + (x & 3)]; }
    function bayer8(x, y) { return BAYER8[(y & 7) * 8 + (x & 7)]; }

    // ---------- Paletas vintage ----------
    var PALETTES = [
        { name: 'atardecer', night: false, sky: ['#1d1533', '#3b1f4a', '#7a2f55', '#c4485a', '#f08a5d', '#ffcf7a'], land: ['#6a3050', '#3d2340', '#22152b'], sun: '#ffe9a8', light: '#ffd27a', star: '#ffe9a8' },
        { name: 'fósforo', night: true, sky: ['#04070a', '#071512', '#0c241f', '#13382f', '#1d5142'], land: ['#163a30', '#0e241f', '#071411'], sun: '#c9ffe2', light: '#7cf2b0', star: '#b8ffd9' },
        { name: 'pastel', night: false, sky: ['#2d3a5c', '#4b5e8a', '#8a8fb8', '#d9a7b0', '#f5d1a6'], land: ['#5d5f8c', '#3a3f66', '#22263f'], sun: '#fff1d6', light: '#ffe1a8', star: '#fff1d6' },
        { name: 'desierto', night: false, sky: ['#2b1b17', '#5a2e1f', '#a14a2a', '#e07b39', '#f6c66b'], land: ['#7a3a22', '#4a2418', '#26130e'], sun: '#fff0c2', light: '#ffc861', star: '#fff0c2' },
        { name: 'musgo', night: false, sky: ['#0f1f14', '#1e3a22', '#3c5e2f', '#7a9a46', '#c3d47a'], land: ['#2c4a26', '#1a2e19', '#0c170d'], sun: '#efffc0', light: '#d8f07a', star: '#efffc0' },
        { name: 'océano', night: true, sky: ['#060d1c', '#0b1a35', '#123060', '#1d4f86', '#3d7fae'], land: ['#183659', '#0e2240', '#071326'], sun: '#e6f4ff', light: '#ffd27a', star: '#d6ecff' },
        { name: 'neón', night: true, sky: ['#0b0618', '#1a0b33', '#3a0f55', '#6e1466', '#b8236b'], land: ['#3a1450', '#220b33', '#12061c'], sun: '#ffd1ec', light: '#5ff3ff', star: '#ffd1ec' },
        { name: 'sepia', night: false, sky: ['#2a2118', '#4a3b2a', '#7a6247', '#a88b67', '#d9c29a'], land: ['#5e4a36', '#3b2e22', '#1f1812'], sun: '#f6ead0', light: '#f2d59a', star: '#f6ead0' }
    ];

    var TERRAINS = ['montañas', 'ciudad', 'mar'];

    // Ruido de valor 1D suavizado
    function makeNoise1D(rng, length) {
        var pts = [];
        for (var i = 0; i <= length + 1; i++) pts.push(rng.next());
        return function (x) {
            var i0 = Math.floor(x), f = x - i0;
            var a = pts[((i0 % pts.length) + pts.length) % pts.length];
            var b = pts[(((i0 + 1) % pts.length) + pts.length) % pts.length];
            var t = f * f * (3 - 2 * f);
            return a + (b - a) * t;
        };
    }

    function fbm(noises, x) {
        var v = 0, amp = 1, sum = 0, freq = 1;
        for (var i = 0; i < noises.length; i++) {
            v += noises[i](x * freq) * amp;
            sum += amp;
            amp *= 0.5;
            freq *= 2;
        }
        return v / sum;
    }

    function offscreen(w, h) {
        var c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        return c;
    }

    // =========================================================
    // Paisaje
    // =========================================================
    function Landscape(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.frame = 0;
    }

    Landscape.prototype.generate = function (seed) {
        var rect = this.canvas.getBoundingClientRect();
        var aspect = rect.width && rect.height ? rect.width / rect.height : 16 / 9;
        var H = aspect < 0.8 ? 180 : 120;
        var W = Math.max(80, Math.min(400, Math.round(H * aspect)));
        this.canvas.width = W;
        this.canvas.height = H;
        this.W = W;
        this.H = H;

        var rng = makeRng(seed, 'landscape');
        var pal = rng.pick(PALETTES);
        var terrain = rng.pick(TERRAINS);
        this.pal = pal;
        this.terrain = terrain;
        this.rng = makeRng(seed, 'anim');
        var rr = makeRng(seed, 'rarity').next();
        this.rarity = rr < 0.06 ? 'legendario' : rr < 0.3 ? 'raro' : 'común';
        this.meteor = null;

        var horizon = Math.round(H * rng.range(0.6, 0.74));
        this.horizon = horizon;

        // ---- Capa trasera: cielo + sol ----
        var back = offscreen(W, H);
        var b = back.getContext('2d');
        var sky = pal.sky;
        for (var y = 0; y < H; y++) {
            var t = Math.min(1, y / horizon) * (sky.length - 1);
            var i = Math.min(sky.length - 2, Math.floor(t));
            var f = t - i;
            for (var x = 0; x < W; x++) {
                b.fillStyle = f > bayer4(x, y) ? sky[i + 1] : sky[i];
                b.fillRect(x, y, 1, 1);
            }
        }

        var sun = {
            x: Math.round(W * rng.range(0.18, 0.82)),
            y: Math.round(horizon * rng.range(0.35, 0.8)),
            r: Math.round(H * rng.range(0.1, 0.2)),
            stripes: rng.chance(0.55)
        };
        this.sun = sun;
        // Halo dither
        for (var yy = -sun.r * 2; yy <= sun.r * 2; yy++) {
            for (var xx = -sun.r * 2; xx <= sun.r * 2; xx++) {
                var d = Math.sqrt(xx * xx + yy * yy) / sun.r;
                if (d > 1 && d < 1.9) {
                    var px = sun.x + xx, py = sun.y + yy;
                    if (px < 0 || py < 0 || px >= W || py >= horizon) continue;
                    var k = 1 - (d - 1) / 0.9;
                    if (k * 0.45 > bayer4(px, py)) {
                        b.fillStyle = sky[sky.length - 1];
                        b.fillRect(px, py, 1, 1);
                    }
                }
            }
        }
        b.fillStyle = pal.sun;
        for (yy = -sun.r; yy <= sun.r; yy++) {
            if (sun.stripes && yy > 0) {
                var gap = 4, thick = Math.ceil((yy / sun.r) * 3);
                if ((yy % gap) < thick - 1) continue;
            }
            var half = Math.floor(Math.sqrt(sun.r * sun.r - yy * yy));
            b.fillRect(sun.x - half, sun.y + yy, half * 2 + 1, 1);
        }
        this.back = back;

        // ---- Estrellas ----
        this.stars = [];
        if (pal.night || this.rarity === 'legendario') {
            var n = Math.round((W * horizon) / 55);
            for (var s = 0; s < n; s++) {
                var sx = rng.int(0, W - 1), sy = rng.int(0, Math.round(horizon * 0.8));
                var dx = sx - sun.x, dy = sy - sun.y;
                if (dx * dx + dy * dy < (sun.r * 1.8) * (sun.r * 1.8)) continue;
                this.stars.push({ x: sx, y: sy, p: rng.next(), big: rng.chance(0.08) });
            }
        }

        // ---- Nubes ----
        this.clouds = [];
        var nc = rng.int(pal.night ? 1 : 2, pal.night ? 3 : 5);
        for (var c = 0; c < nc; c++) {
            var cw = rng.int(14, 34), ch = Math.round(cw * rng.range(0.22, 0.34));
            var pixels = [];
            var blobs = rng.int(3, 5);
            var circles = [];
            for (var q = 0; q < blobs; q++) {
                circles.push({ x: rng.range(0.15, 0.85) * cw, y: ch * rng.range(0.45, 0.7), r: ch * rng.range(0.45, 0.85) });
            }
            for (var cy = 0; cy < ch; cy++) {
                for (var cx = 0; cx < cw; cx++) {
                    var inside = circles.some(function (o) {
                        var ddx = cx - o.x, ddy = (cy - o.y) * 1.5;
                        return ddx * ddx + ddy * ddy < o.r * o.r;
                    });
                    if (inside || (cy >= ch - 2 && cx > cw * 0.08 && cx < cw * 0.92)) {
                        pixels.push([cx, cy, cy > ch * 0.62 ? 1 : 0]);
                    }
                }
            }
            this.clouds.push({
                x: rng.range(-cw, W),
                y: rng.int(2, Math.max(3, Math.round(horizon * 0.55))),
                w: cw,
                v: rng.range(0.04, 0.14) * (rng.chance(0.5) ? 1 : -1),
                px: pixels
            });
        }

        // ---- Capa frontal: terreno ----
        var front = offscreen(W, H);
        var fc = front.getContext('2d');
        this.windows = [];
        this.antennas = [];
        this.waves = [];
        var self = this;

        function ridge(layerIdx, base, amp, scale, color, ditherTop) {
            var noises = [makeNoise1D(rng, 64), makeNoise1D(rng, 64), makeNoise1D(rng, 64)];
            var heights = [];
            for (var x = 0; x < W; x++) {
                var h = Math.round(base - fbm(noises, x / scale) * amp);
                heights.push(h);
                fc.fillStyle = color;
                fc.fillRect(x, h, 1, H - h);
                if (ditherTop) {
                    for (var dy = 1; dy <= 2; dy++) {
                        if (bayer4(x, h - dy) < 0.5 / dy) fc.fillRect(x, h - dy, 1, 1);
                    }
                }
            }
            return heights;
        }

        var land = pal.land;

        if (terrain === 'montañas') {
            ridge(0, horizon - H * 0.02, H * 0.38, rng.range(18, 34), land[0], true);
            ridge(1, horizon + H * 0.06, H * 0.26, rng.range(12, 22), land[1], true);
            var near = ridge(2, horizon + H * 0.2, H * 0.16, rng.range(8, 16), land[2], false);
            // Pinos en la capa cercana
            var trees = rng.int(Math.round(W / 14), Math.round(W / 6));
            fc.fillStyle = land[2];
            for (var tI = 0; tI < trees; tI++) {
                var tx = rng.int(2, W - 3), th = rng.int(4, 9), ty = near[tx];
                for (var r = 0; r < th; r++) {
                    var wdt = Math.floor((r / th) * (th / 2.6));
                    fc.fillRect(tx - wdt, ty - th + r, wdt * 2 + 1, 1);
                }
            }
        } else if (terrain === 'ciudad') {
            ridge(0, horizon - H * 0.01, H * 0.22, rng.range(20, 40), land[0], true);
            // Edificios lejanos y cercanos
            [1, 2].forEach(function (layer) {
                var x = -rng.int(0, 6);
                var floorY = layer === 1 ? horizon + 2 : H - Math.round(H * 0.04);
                var maxH = layer === 1 ? H * 0.28 : H * 0.42;
                while (x < W) {
                    var bw = rng.int(layer === 1 ? 4 : 6, layer === 1 ? 10 : 16);
                    var bh = Math.round(rng.range(0.25, 1) * maxH);
                    var top = floorY - bh;
                    fc.fillStyle = land[layer];
                    fc.fillRect(x, top, bw, H - top);
                    if (rng.chance(0.25)) {
                        // Techo escalonado
                        fc.fillRect(x + 1, top - 2, bw - 2, 2);
                    }
                    if (rng.chance(0.15)) {
                        var ax = x + Math.floor(bw / 2);
                        var ah = rng.int(3, 7);
                        fc.fillRect(ax, top - ah, 1, ah);
                        self.antennas.push({ x: ax, y: top - ah - 1, p: rng.next() });
                    }
                    // Ventanas
                    var litP = rng.range(0.15, 0.55);
                    for (var wy = top + 2; wy < floorY - 1; wy += layer === 1 ? 3 : 3) {
                        for (var wx = x + 1; wx < x + bw - 1; wx += 2) {
                            if (wx < 0 || wx >= W) continue;
                            self.windows.push({ x: wx, y: wy, on: rng.chance(litP) });
                        }
                    }
                    x += bw + rng.int(0, layer === 1 ? 2 : 3);
                }
            });
            fc.fillStyle = land[2];
            fc.fillRect(0, H - Math.round(H * 0.04), W, H);
        } else {
            // Mar con islas
            ridge(0, horizon + 1, H * rng.range(0.08, 0.2), rng.range(10, 26), land[0], true);
            fc.clearRect(0, horizon + 1, W, H);
            var rev = pal.sky.slice().reverse();
            var waterH = H - horizon - 1;
            for (var wy2 = 0; wy2 < waterH; wy2++) {
                var tt = (wy2 / waterH) * (rev.length - 2);
                var ii = Math.min(rev.length - 2, Math.floor(tt));
                var ff = tt - ii;
                for (var wx2 = 0; wx2 < W; wx2++) {
                    fc.fillStyle = ff > bayer4(wx2, wy2) ? rev[ii + 1] : rev[ii];
                    fc.fillRect(wx2, horizon + 1 + wy2, 1, 1);
                }
            }
            for (var wv = 0; wv < Math.round(W / 3); wv++) {
                self.waves.push({ x: rng.range(0, W), y: rng.int(horizon + 3, H - 1), len: rng.int(2, 6), v: rng.range(0.05, 0.25), p: rng.next() });
            }
        }
        this.front = front;
        this.frame = 0;
        this.desc = pal.name + ' · ' + terrain;
        this.render();
        return { palette: pal, terrain: terrain, rarity: this.rarity };
    };

    Landscape.prototype.render = function () {
        var ctx = this.ctx, W = this.W, H = this.H, pal = this.pal, f = this.frame;
        if (!this.back) return;
        ctx.clearRect(0, 0, W, H);
        ctx.drawImage(this.back, 0, 0);

        // Estrellas titilando
        for (var i = 0; i < this.stars.length; i++) {
            var s = this.stars[i];
            var tw = Math.sin(f * 0.15 + s.p * 40);
            if (tw > -0.4) {
                ctx.fillStyle = pal.star;
                ctx.globalAlpha = tw > 0.6 ? 1 : 0.55;
                ctx.fillRect(s.x, s.y, 1, 1);
                if (s.big && tw > 0.8) {
                    ctx.fillRect(s.x - 1, s.y, 3, 1);
                    ctx.fillRect(s.x, s.y - 1, 1, 3);
                }
            }
        }
        ctx.globalAlpha = 1;

        // Aurora (solo mundos legendarios)
        if (this.rarity === 'legendario') {
            var auroraA = '#7cf2b0', auroraB = '#c58cff';
            var base = this.horizon * 0.28, band = Math.max(6, Math.round(H * 0.09));
            ctx.globalAlpha = 0.7;
            for (var ax = 0; ax < W; ax++) {
                var cy = base + Math.sin(ax * 0.045 + f * 0.04) * band * 0.7 + Math.sin(ax * 0.13 + f * 0.02) * 3;
                var glow = 0.55 + 0.45 * Math.sin(ax * 0.09 - f * 0.12);
                for (var ay = -band; ay <= band * 2; ay++) {
                    var py = Math.round(cy + ay);
                    if (py < 0 || py >= this.horizon) continue;
                    var fall = ay < 0 ? 1 + ay / band : 1 - ay / (band * 2);
                    if (fall * glow > bayer4(ax, py) + 0.15) {
                        ctx.fillStyle = ay < band * 0.4 ? auroraA : auroraB;
                        ctx.fillRect(ax, py, 1, 1);
                    }
                }
            }
            ctx.globalAlpha = 1;
        }

        // Estrellas fugaces (raros y legendarios)
        if (this.rarity !== 'común') {
            var every = this.rarity === 'legendario' ? 0.06 : 0.025;
            if (!this.meteor && f > 0 && this.rng.next() < every) {
                this.meteor = { x: this.rng.range(W * 0.2, W), y: this.rng.range(0, this.horizon * 0.4), life: 0 };
            }
            if (this.meteor) {
                var m = this.meteor;
                m.life++;
                var mx = m.x - m.life * 3, my = m.y + m.life * 1.5;
                ctx.fillStyle = pal.star;
                for (var tl = 0; tl < 7; tl++) {
                    ctx.globalAlpha = 1 - tl / 7;
                    ctx.fillRect(Math.round(mx + tl * 2), Math.round(my - tl), 1, 1);
                }
                ctx.globalAlpha = 1;
                if (m.life > 14 || my > this.horizon) this.meteor = null;
            }
        }

        // Nubes a la deriva
        var cloudLight = pal.night ? pal.sky[pal.sky.length - 1] : pal.sky[pal.sky.length - 1];
        var cloudShade = pal.sky[Math.max(0, pal.sky.length - 2)];
        for (var c = 0; c < this.clouds.length; c++) {
            var cl = this.clouds[c];
            var cx = cl.x + cl.v * f;
            var span = W + cl.w * 2;
            cx = ((cx + cl.w) % span + span) % span - cl.w;
            var ox = Math.round(cx);
            for (var p = 0; p < cl.px.length; p++) {
                var pp = cl.px[p];
                var shade = pp[2] && bayer4(pp[0] + ox, pp[1]) < 0.6;
                ctx.fillStyle = shade ? cloudShade : cloudLight;
                ctx.globalAlpha = pal.night ? 0.55 : 0.9;
                ctx.fillRect(ox + pp[0], cl.y + pp[1], 1, 1);
            }
        }
        ctx.globalAlpha = 1;

        ctx.drawImage(this.front, 0, 0);

        // Ventanas que parpadean
        if (this.windows.length) {
            var r = this.rng;
            if (f > 0) {
                for (var k = 0; k < 3; k++) {
                    var w = this.windows[Math.floor(r.next() * this.windows.length)];
                    if (r.next() < 0.5) w.on = !w.on;
                }
            }
            ctx.fillStyle = pal.light;
            for (var j = 0; j < this.windows.length; j++) {
                if (this.windows[j].on) ctx.fillRect(this.windows[j].x, this.windows[j].y, 1, 1);
            }
            for (var a = 0; a < this.antennas.length; a++) {
                var an = this.antennas[a];
                if (Math.floor(f / 6 + an.p * 6) % 2 === 0) {
                    ctx.fillStyle = '#ff4d4d';
                    ctx.fillRect(an.x, an.y, 1, 1);
                }
            }
        }

        // Olas y reflejo del sol
        if (this.waves.length) {
            var sun = this.sun;
            ctx.fillStyle = pal.sun;
            for (var row = this.horizon + 2; row < H; row += 2) {
                var depth = (row - this.horizon) / (H - this.horizon);
                var halfW = Math.round(sun.r * (0.4 + depth * 0.9) * (0.6 + 0.4 * Math.sin(f * 0.3 + row)));
                if ((row + Math.floor(f / 2)) % 4 === 0) continue;
                ctx.globalAlpha = 0.75 - depth * 0.45;
                ctx.fillRect(sun.x - halfW, row, halfW * 2, 1);
            }
            ctx.globalAlpha = 0.6;
            for (var wv = 0; wv < this.waves.length; wv++) {
                var wave = this.waves[wv];
                if (Math.sin(f * 0.2 + wave.p * 20) < 0) continue;
                var wx = ((wave.x + f * wave.v) % W + W) % W;
                ctx.fillRect(Math.round(wx), wave.y, wave.len, 1);
            }
            ctx.globalAlpha = 1;
        }
    };

    Landscape.prototype.tick = function () {
        this.frame++;
        this.render();
    };

    // =========================================================
    // Retrato con dithering
    // =========================================================
    var DITHERS = ['bayer 4×4', 'bayer 8×8', 'floyd–steinberg', 'atkinson'];

    function ditherPortrait(img, canvas, seed, palette, opts) {
        opts = opts || {};
        var rng = makeRng(seed, 'portrait' + (opts.salt || ''));
        var N = rng.pick([80, 96, 112, 128]);
        var algo = opts.algo || rng.pick(DITHERS);
        var levels = rng.pick([3, 3, 4, 4, 2]);

        // Rampa de colores ordenada por luminancia, tomada del paisaje
        var pool = [palette.land[2], palette.sky[1], palette.land[0], palette.sky[Math.floor(palette.sky.length / 2)], palette.sky[palette.sky.length - 1], palette.sun];
        pool.sort(function (a, b) { return luminance(a) - luminance(b); });
        var ramp = [];
        for (var l = 0; l < levels; l++) {
            ramp.push(pool[Math.round((l / (levels - 1)) * (pool.length - 1))]);
        }
        var rampRgb = ramp.map(hexToRgb);

        var src = offscreen(N, N);
        var sctx = src.getContext('2d', { willReadFrequently: true });
        var iw = img.naturalWidth, ih = img.naturalHeight, side = Math.min(iw, ih);
        sctx.drawImage(img, (iw - side) / 2, (ih - side) / 2 * 0.6, side, side, 0, 0, N, N);
        var data = sctx.getImageData(0, 0, N, N).data;

        // Luminancia + estiramiento de contraste
        var lum = new Float32Array(N * N), lo = 255, hi = 0;
        for (var i = 0; i < N * N; i++) {
            var v = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
            lum[i] = v;
            if (v < lo) lo = v;
            if (v > hi) hi = v;
        }
        var span = Math.max(1, hi - lo);
        for (i = 0; i < N * N; i++) lum[i] = Math.pow((lum[i] - lo) / span, 0.9);

        var out = new Uint8Array(N * N);
        var L = levels - 1;
        var x, y, idx, q, err;

        if (algo === 'floyd–steinberg' || algo === 'atkinson') {
            var buf = Float32Array.from(lum);
            for (y = 0; y < N; y++) {
                for (x = 0; x < N; x++) {
                    idx = y * N + x;
                    q = Math.max(0, Math.min(L, Math.round(buf[idx] * L)));
                    out[idx] = q;
                    err = buf[idx] - q / L;
                    if (algo === 'floyd–steinberg') {
                        if (x + 1 < N) buf[idx + 1] += err * 7 / 16;
                        if (y + 1 < N) {
                            if (x > 0) buf[idx + N - 1] += err * 3 / 16;
                            buf[idx + N] += err * 5 / 16;
                            if (x + 1 < N) buf[idx + N + 1] += err / 16;
                        }
                    } else {
                        var e = err / 8;
                        if (x + 1 < N) buf[idx + 1] += e;
                        if (x + 2 < N) buf[idx + 2] += e;
                        if (y + 1 < N) {
                            if (x > 0) buf[idx + N - 1] += e;
                            buf[idx + N] += e;
                            if (x + 1 < N) buf[idx + N + 1] += e;
                        }
                        if (y + 2 < N) buf[idx + 2 * N] += e;
                    }
                }
            }
        } else {
            var bay = algo === 'bayer 8×8' ? bayer8 : bayer4;
            for (y = 0; y < N; y++) {
                for (x = 0; x < N; x++) {
                    idx = y * N + x;
                    var vv = lum[idx] * L;
                    var base = Math.floor(vv);
                    out[idx] = Math.min(L, base + (vv - base > bay(x, y) ? 1 : 0));
                }
            }
        }

        canvas.width = N;
        canvas.height = N;
        var ctx = canvas.getContext('2d');
        var img2 = ctx.createImageData(N, N);
        var od = img2.data;

        // Orden aleatorio de aparición: el retrato se "reconstruye"
        var order = new Uint32Array(N * N);
        for (i = 0; i < order.length; i++) order[i] = i;
        for (i = order.length - 1; i > 0; i--) {
            var j = Math.floor(rng.next() * (i + 1));
            var tmp = order[i]; order[i] = order[j]; order[j] = tmp;
        }

        function paint(count) {
            for (var k = 0; k < count; k++) {
                var p = order[k], c = rampRgb[out[p]];
                od[p * 4] = c[0]; od[p * 4 + 1] = c[1]; od[p * 4 + 2] = c[2]; od[p * 4 + 3] = 255;
            }
            ctx.putImageData(img2, 0, 0);
        }

        if (opts.instant) {
            paint(order.length);
        } else {
            ctx.clearRect(0, 0, N, N);
            var shown = 0, total = order.length, step = Math.ceil(total / 45);
            var token = (canvas._ditherToken = (canvas._ditherToken || 0) + 1);
            (function frame() {
                if (canvas._ditherToken !== token) return;
                shown = Math.min(total, shown + step);
                paint(shown);
                if (shown < total) requestAnimationFrame(frame);
            })();
        }

        return { algo: algo, size: N, levels: levels };
    }

    // =========================================================
    // Sprites simétricos (uno por proyecto)
    // =========================================================
    function makeSprite(seed, key, palette) {
        var rng = makeRng(seed, 'sprite:' + key);
        var W = 9, H = 9, half = 5;
        var grid = [];
        for (var y = 0; y < H; y++) {
            grid.push([]);
            for (var x = 0; x < half; x++) {
                var edge = x === 0 ? 0.25 : 0.55;
                var vert = y === 0 || y === H - 1 ? 0.3 : 0.6;
                grid[y].push(rng.chance(edge * vert * 1.6) ? 1 : 0);
            }
        }
        // Garantizar un cuerpo central
        for (y = 2; y < H - 2; y++) grid[y][half - 1] = 1;
        var colors = [palette.light, palette.sun, palette.sky[palette.sky.length - 2]];
        var body = rng.pick(colors);
        var eyeRow = rng.int(2, 4);
        var eyeCol = rng.int(1, half - 2);
        var frames = [grid, grid.map(function (row, yy) {
            if (yy < H - 2) return row.slice();
            return row.map(function () { return rng.chance(0.5) ? 1 : 0; });
        })];
        return { w: W, h: H, half: half, frames: frames, body: body, outline: palette.land[2], eye: [eyeRow, eyeCol] };
    }

    function drawSprite(canvas, sp, frameIdx) {
        var pad = 1, W = sp.w + pad * 2, H = sp.h + pad * 2;
        canvas.width = W;
        canvas.height = H;
        var ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, W, H);
        var g = sp.frames[frameIdx % sp.frames.length];
        function filled(x, y) {
            if (y < 0 || y >= sp.h || x < 0 || x >= sp.w) return 0;
            var cx = x < sp.half ? x : sp.w - 1 - x;
            return g[y][cx];
        }
        for (var y = -1; y <= sp.h; y++) {
            for (var x = -1; x <= sp.w; x++) {
                if (filled(x, y)) {
                    ctx.fillStyle = sp.body;
                    ctx.fillRect(x + pad, y + pad, 1, 1);
                } else if (filled(x - 1, y) || filled(x + 1, y) || filled(x, y - 1) || filled(x, y + 1)) {
                    ctx.fillStyle = sp.outline;
                    ctx.fillRect(x + pad, y + pad, 1, 1);
                }
            }
        }
        // Ojos
        ctx.fillStyle = sp.outline;
        var ey = sp.eye[0], ex = sp.eye[1];
        if (filled(ex, ey)) {
            ctx.fillRect(ex + pad, ey + pad, 1, 1);
            ctx.fillRect(sp.w - 1 - ex + pad, ey + pad, 1, 1);
        }
    }

    // =========================================================
    // Autómata celular elemental (franjas)
    // =========================================================
    var RULES = [30, 45, 54, 60, 73, 90, 105, 110, 126, 150, 18, 22];

    function CAStrip(canvas, seed, salt) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.reset(seed, salt);
    }

    CAStrip.prototype.reset = function (seed, salt) {
        var rng = makeRng(seed, 'ca' + salt);
        this.rule = rng.pick(RULES);
        var rect = this.canvas.getBoundingClientRect();
        this.cols = Math.max(20, Math.ceil((rect.width || 800) / 4));
        this.rows = Math.max(6, Math.round((rect.height || 40) / 4));
        this.canvas.width = this.cols;
        this.canvas.height = this.rows;
        var row = new Uint8Array(this.cols);
        if (rng.chance(0.35)) {
            row[Math.floor(this.cols / 2)] = 1;
        } else {
            for (var i = 0; i < this.cols; i++) row[i] = rng.chance(0.5) ? 1 : 0;
        }
        this.history = [row];
        for (var r = 1; r < this.rows; r++) this.history.push(this.step(this.history[r - 1]));
        this.gen = this.rows;
    };

    CAStrip.prototype.step = function (row) {
        var n = row.length, next = new Uint8Array(n), rule = this.rule;
        for (var i = 0; i < n; i++) {
            var l = row[(i - 1 + n) % n], c = row[i], r = row[(i + 1) % n];
            next[i] = (rule >> ((l << 2) | (c << 1) | r)) & 1;
        }
        // Si se apaga todo, resembrar una chispa
        var alive = 0;
        for (i = 0; i < n; i++) alive += next[i];
        if (alive === 0 || alive === n) next[Math.floor(Math.random() * n)] ^= 1;
        return next;
    };

    CAStrip.prototype.tick = function () {
        this.history.shift();
        this.history.push(this.step(this.history[this.history.length - 1]));
        this.gen++;
    };

    CAStrip.prototype.render = function (onColor, altColor, bg) {
        var ctx = this.ctx;
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, this.cols, this.rows);
        for (var r = 0; r < this.rows; r++) {
            ctx.fillStyle = (this.gen - this.rows + r) % 7 === 0 ? altColor : onColor;
            var row = this.history[r];
            for (var i = 0; i < this.cols; i++) if (row[i]) ctx.fillRect(i, r, 1, 1);
        }
    };

    // =========================================================
    // Juego de la vida de Conway
    // =========================================================
    function Life(canvas, seed) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.reset(seed);
    }

    Life.prototype.reset = function (seed) {
        var rng = makeRng(seed, 'life');
        this.rng = rng;
        var rect = this.canvas.getBoundingClientRect();
        this.cols = Math.max(20, Math.floor((rect.width || 800) / 5));
        this.rows = Math.max(12, Math.floor((rect.height || 160) / 5));
        this.canvas.width = this.cols;
        this.canvas.height = this.rows;
        this.cells = new Uint8Array(this.cols * this.rows);
        this.age = new Uint16Array(this.cols * this.rows);
        var density = rng.range(0.18, 0.34);
        for (var i = 0; i < this.cells.length; i++) this.cells[i] = rng.chance(density) ? 1 : 0;
        this.gen = 0;
        this.stale = 0;
        this.lastPop = -1;
    };

    Life.prototype.step = function () {
        var C = this.cols, R = this.rows, cur = this.cells, next = new Uint8Array(C * R), pop = 0;
        for (var y = 0; y < R; y++) {
            var yu = ((y - 1 + R) % R) * C, yc = y * C, yd = ((y + 1) % R) * C;
            for (var x = 0; x < C; x++) {
                var xl = (x - 1 + C) % C, xr = (x + 1) % C;
                var n = cur[yu + xl] + cur[yu + x] + cur[yu + xr] + cur[yc + xl] + cur[yc + xr] + cur[yd + xl] + cur[yd + x] + cur[yd + xr];
                var alive = cur[yc + x] ? (n === 2 || n === 3) : n === 3;
                if (alive) {
                    next[yc + x] = 1;
                    this.age[yc + x] = cur[yc + x] ? Math.min(999, this.age[yc + x] + 1) : 0;
                    pop++;
                }
            }
        }
        this.cells = next;
        this.gen++;
        // Si se estanca, sembrar vida nueva
        this.stale = Math.abs(pop - this.lastPop) <= 2 ? this.stale + 1 : 0;
        this.lastPop = pop;
        if (pop < (C * R) * 0.02 || this.stale > 40) {
            for (var k = 0; k < 4; k++) this.drop(Math.floor(Math.random() * C), Math.floor(Math.random() * R));
            this.stale = 0;
        }
    };

    var GLIDER = [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]];
    var RPENT = [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]];

    Life.prototype.drop = function (cx, cy) {
        var shape = Math.random() < 0.5 ? GLIDER : RPENT;
        var fx = Math.random() < 0.5 ? 1 : -1, fy = Math.random() < 0.5 ? 1 : -1;
        for (var i = 0; i < shape.length; i++) {
            var x = (cx + shape[i][0] * fx + this.cols) % this.cols;
            var y = (cy + shape[i][1] * fy + this.rows) % this.rows;
            this.cells[y * this.cols + x] = 1;
            this.age[y * this.cols + x] = 0;
        }
    };

    Life.prototype.render = function (young, old, bg) {
        var ctx = this.ctx, C = this.cols;
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, C, this.rows);
        for (var i = 0; i < this.cells.length; i++) {
            if (!this.cells[i]) continue;
            ctx.fillStyle = this.age[i] < 3 ? young : old;
            ctx.fillRect(i % C, Math.floor(i / C), 1, 1);
        }
    };

    window.Pixel = {
        makeRng: makeRng,
        hashStr: hashStr,
        Landscape: Landscape,
        ditherPortrait: ditherPortrait,
        DITHERS: DITHERS,
        makeSprite: makeSprite,
        drawSprite: drawSprite,
        CAStrip: CAStrip,
        Life: Life
    };
})();
