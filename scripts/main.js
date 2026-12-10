/* =========================================================
   main.js — interacción del sitio + orquestación generativa
   ========================================================= */
(function () {
    'use strict';

    var P = window.Pixel;
    var $ = function (s, r) { return (r || document).querySelector(s); };
    var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---------- Utilidades ----------
    function cssVar(name) {
        return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    }

    var toastEl = $('.toast'), toastTimer;
    function toast(msg) {
        if (!toastEl) return;
        toastEl.textContent = msg;
        toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
    }

    // ---------- Tema ----------
    var themeBtn = $('.theme-toggle');
    function currentTheme() {
        var t = document.documentElement.dataset.theme;
        if (t) return t;
        return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    }
    function updateThemeLabel() {
        if (!themeBtn) return;
        var t = currentTheme();
        themeBtn.setAttribute('aria-label', t === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro');
        themeBtn.setAttribute('aria-pressed', t === 'light' ? 'true' : 'false');
    }

    // ---------- Navegación: un solo manejador de scroll ----------
    var navbar = $('.navbar');
    var scrollTopBtn = $('.scroll-top');
    var navLinks = $$('.nav-link');
    var sections = navLinks.map(function (a) { return $(a.getAttribute('href')); }).filter(Boolean);
    var ticking = false;

    function onScroll() {
        var y = window.scrollY;
        if (navbar) navbar.classList.toggle('scrolled', y > 20);
        if (scrollTopBtn) scrollTopBtn.classList.toggle('show', y > 600);
        var mark = y + window.innerHeight * 0.35, active = null;
        sections.forEach(function (s) { if (s.offsetTop <= mark) active = s.id; });
        navLinks.forEach(function (a) {
            var on = a.getAttribute('href') === '#' + active;
            a.classList.toggle('active', on);
            if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
        ticking = false;
    }
    window.addEventListener('scroll', function () {
        if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
    onScroll();

    if (scrollTopBtn) {
        scrollTopBtn.addEventListener('click', function () {
            window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
        });
    }

    // ---------- Texto que se "decodifica" ----------
    var GLYPHS = '█▓▒░<>/\\|=+*#%@$&01';
    function scramble(el) {
        if (reduceMotion || el._scrambled) return;
        el._scrambled = true;
        // Solo los nodos de texto, para no romper <span class="idx">
        var nodes = [];
        var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) if (walker.currentNode.nodeValue.trim()) nodes.push(walker.currentNode);
        var originals = nodes.map(function (n) { return n.nodeValue; });
        var total = 18, frame = 0;
        el.setAttribute('aria-label', el.textContent.trim());
        (function step() {
            frame++;
            nodes.forEach(function (n, i) {
                var src = originals[i], out = '';
                for (var c = 0; c < src.length; c++) {
                    var ch = src[c];
                    if (ch === ' ' || c / src.length < frame / total) out += ch;
                    else out += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
                }
                n.nodeValue = out;
            });
            if (frame < total) setTimeout(step, 40);
            else {
                nodes.forEach(function (n, i) { n.nodeValue = originals[i]; });
                el.removeAttribute('aria-label');
            }
        })();
    }

    // ---------- Aparición al hacer scroll ----------
    var hasIO = 'IntersectionObserver' in window;
    var revealTargets = $$('.section .container > *, .card, .timeline-item, .contact-item');
    if (!reduceMotion && hasIO) {
        revealTargets.forEach(function (el) { el.classList.add('reveal'); });
    }

    function onEnter(el) {
        el.classList.add('in');
        if (el.hasAttribute('data-scramble')) scramble(el);
        if (el.classList.contains('xp-list')) $$('.xp', el).forEach(function (x) { x.classList.add('in'); });
    }

    if (hasIO) {
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting) { onEnter(e.target); io.unobserve(e.target); }
            });
        }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
        revealTargets.concat($$('.xp-list'), $$('[data-scramble]')).forEach(function (el) { io.observe(el); });
    } else {
        revealTargets.forEach(onEnter);
        $$('.xp').forEach(function (x) { x.classList.add('in'); });
    }

    // ---------- Texto de arranque ----------
    var boot = $('#boot');
    function runBoot(seedHex, desc) {
        if (!boot) return;
        var full = '> cargando mundo ' + seedHex + '…\n> ' + desc + ' · listo';
        if (reduceMotion) { boot.textContent = full; return; }
        var i = 0;
        var token = (boot._t = (boot._t || 0) + 1);
        boot.textContent = '';
        (function type() {
            if (boot._t !== token) return;
            i += 2;
            boot.textContent = full.slice(0, i);
            if (i < full.length) setTimeout(type, 18);
        })();
    }

    // ---------- Línea que se escribe sola en el hero ----------
    var typed = $('#typed');
    if (typed && !reduceMotion) {
        var words = typed.getAttribute('data-words').split('|');
        var wi = 0, ci = words[0].length, deleting = true;
        setTimeout(function step() {
            if (deleting) {
                ci--;
                if (ci <= 0) { deleting = false; wi = (wi + 1) % words.length; ci = 0; }
            } else {
                ci++;
            }
            typed.textContent = words[wi].slice(0, ci);
            var delay = deleting ? 35 : 75;
            if (!deleting && ci >= words[wi].length) { deleting = true; delay = 1800; }
            setTimeout(step, document.hidden ? 1000 : delay);
        }, 2200);
    }

    // ---------- Año ----------
    var yearEl = $('#year');
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    // =========================================================
    // Semilla
    // =========================================================
    function randomSeed() {
        if (window.crypto && crypto.getRandomValues) {
            return crypto.getRandomValues(new Uint32Array(1))[0] & 0xffffff;
        }
        return Math.floor(Math.random() * 0xffffff);
    }
    function seedFromUrl() {
        var m = /[?&]seed=([0-9a-f]{1,6})(?:&|$)/i.exec(location.search);
        return m ? parseInt(m[1], 16) : null;
    }
    function hex(s) { return ('000000' + s.toString(16)).slice(-6); }

    var seed = seedFromUrl();
    if (seed === null) seed = randomSeed();

    function shareUrl() {
        var url = new URL(location.href);
        url.searchParams.set('seed', hex(seed));
        url.hash = '';
        return url.toString();
    }

    // =========================================================
    // Colores del tema (para autómatas y vida)
    // =========================================================
    var colors = {};
    function readColors() {
        colors.accent = cssVar('--accent') || '#ffb347';
        colors.accent2 = cssVar('--accent-2') || '#7cf2b0';
        colors.accent3 = cssVar('--accent-3') || '#ff6b8b';
        colors.bg = cssVar('--bg-2') || '#1c1815';
    }
    readColors();

    // =========================================================
    // Componentes
    // =========================================================
    var landscapeCanvas = $('#landscape');
    var portraitImg = $('#portrait-src');
    var portraitCanvas = $('#portrait');
    var portraitAlgo = $('#portrait-algo');
    var portraitTitle = $('#portrait-title');
    var lifeCanvas = $('#life');
    var lifeGen = $('#life-gen');
    var seedBtn = $('#seed-copy');
    var seedMeta = $('#seed-meta');

    var landscape = (P && landscapeCanvas) ? new P.Landscape(landscapeCanvas) : null;
    var world = null;
    var ditherCount = 0;
    var life = null;

    var cards = $$('.card[data-sprite]').map(function (card) {
        return { canvas: $('canvas.sprite', card), key: card.getAttribute('data-sprite'), sprite: null, frame: 0 };
    }).filter(function (c) { return c.canvas; });

    var strips = $$('canvas[data-ca]').map(function (c, i) { return { canvas: c, ca: null, salt: String(i) }; });

    function paintPortrait() {
        if (!P || !portraitImg || !portraitCanvas || !world || !portraitImg.naturalWidth) return;
        var r = P.ditherPortrait(portraitImg, portraitCanvas, seed, world.palette, {
            salt: ditherCount ? ':' + ditherCount : '',
            instant: reduceMotion
        });
        if (portraitAlgo) portraitAlgo.textContent = 'dither: ' + r.algo + ' · ' + r.size + 'px · ' + r.levels + ' tonos';
        if (portraitTitle) portraitTitle.textContent = 'retrato_' + r.size + 'px.png';
    }

    function drawStatic() {
        strips.forEach(function (s) { if (s.ca) s.ca.render(colors.accent, colors.accent3, colors.bg); });
        if (life) {
            life.render(colors.accent2, colors.accent, colors.bg);
            if (lifeGen) lifeGen.textContent = 'gen ' + life.gen;
        }
    }

    function buildAll() {
        world = landscape.generate(seed);
        ditherCount = 0;
        if (portraitImg && portraitImg.complete && portraitImg.naturalWidth) paintPortrait();

        cards.forEach(function (c) {
            c.sprite = P.makeSprite(seed, c.key, world.palette);
            c.frame = 0;
            P.drawSprite(c.canvas, c.sprite, 0);
        });

        strips.forEach(function (s) {
            s.ca = new P.CAStrip(s.canvas, seed, s.salt);
            s.canvas.title = 'autómata celular · regla ' + s.ca.rule;
        });

        if (lifeCanvas) life = new P.Life(lifeCanvas, seed);

        var desc = world.palette.name + ' · ' + world.terrain;
        if (seedBtn) seedBtn.textContent = '#' + hex(seed);
        if (seedMeta) seedMeta.textContent = desc;
        runBoot('#' + hex(seed), desc);
        updateHud();
        drawStatic();
    }

    if (themeBtn) {
        themeBtn.addEventListener('click', function () {
            var next = currentTheme() === 'dark' ? 'light' : 'dark';
            document.documentElement.dataset.theme = next;
            try { localStorage.setItem('theme', next); } catch (e) { /* almacenamiento bloqueado */ }
            updateThemeLabel();
            readColors();
            drawStatic();
        });
        updateThemeLabel();
    }

    var mq = window.matchMedia('(prefers-color-scheme: light)');
    if (mq.addEventListener) {
        mq.addEventListener('change', function () { readColors(); drawStatic(); updateThemeLabel(); });
    }

    if (!landscape) return; // sin motor, el sitio funciona igual, solo sin arte generativo

    if (portraitImg) portraitImg.addEventListener('load', paintPortrait);

    // =========================================================
    // Visibilidad: solo animar lo que está en pantalla
    // =========================================================
    var visible = new WeakMap();
    if (hasIO) {
        var vio = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) { visible.set(e.target, e.isIntersecting); });
        }, { rootMargin: '60px' });
        [landscapeCanvas, lifeCanvas]
            .concat(strips.map(function (s) { return s.canvas; }), cards.map(function (c) { return c.canvas; }))
            .forEach(function (el) { if (el) vio.observe(el); });
    }
    function isVisible(el) { return !hasIO || visible.get(el) === true; }

    // =========================================================
    // Bucle de animación (~12 fps, con relojes por componente)
    // =========================================================
    var last = { land: 0, ca: 0, life: 0, sprite: 0 };
    function loop(t) {
        requestAnimationFrame(loop);
        if (document.hidden) return;

        if (t - last.land > 83 && isVisible(landscapeCanvas)) {
            last.land = t;
            landscape.tick();
        }
        if (t - last.ca > 120) {
            last.ca = t;
            strips.forEach(function (s) {
                if (isVisible(s.canvas)) {
                    s.ca.tick();
                    s.ca.render(colors.accent, colors.accent3, colors.bg);
                }
            });
        }
        if (life && t - last.life > 125 && isVisible(lifeCanvas)) {
            last.life = t;
            life.step();
            life.render(colors.accent2, colors.accent, colors.bg);
            if (lifeGen) lifeGen.textContent = 'gen ' + life.gen;
        }
        if (t - last.sprite > 480) {
            last.sprite = t;
            cards.forEach(function (c) {
                if (isVisible(c.canvas)) {
                    c.frame ^= 1;
                    P.drawSprite(c.canvas, c.sprite, c.frame);
                }
            });
        }
    }

    // =========================================================
    // Controles
    // =========================================================
    // =========================================================
    // Modo videojuego: HUD, sonido 8-bit y transición entre mundos
    // =========================================================
    var regenBtn = $('#regen');
    var rarityEl = $('#rarity');
    var countEl = $('#world-count');
    var soundBtn = $('#sound-toggle');
    var wipe = $('#wipe');
    var card = $('#title-card');
    var hero = $('#hero');
    var busy = false;

    function store(key, val) {
        try {
            if (val === undefined) return localStorage.getItem(key);
            localStorage.setItem(key, val);
        } catch (e) { return null; }
    }

    var worlds = parseInt(store('worlds'), 10) || 0;
    function pad2(n) { return n < 10 ? '0' + n : String(n); }

    function updateHud() {
        worlds++;
        store('worlds', String(worlds));
        if (countEl) countEl.textContent = pad2(worlds);
        if (rarityEl) {
            var r = world.rarity;
            rarityEl.hidden = r === 'común';
            rarityEl.className = 'rarity rarity--' + r;
            rarityEl.textContent = r === 'legendario' ? '★★ legendario' : '★ raro';
        }
    }

    // ---- Sonido (Web Audio, solo tras un clic) ----
    var soundOn = store('sound') !== 'off';
    var audioCtx = null;
    function syncSoundBtn() {
        if (!soundBtn) return;
        soundBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
        soundBtn.setAttribute('aria-label', soundOn ? 'Sonido activado' : 'Sonido desactivado');
    }
    syncSoundBtn();
    if (soundBtn) {
        soundBtn.addEventListener('click', function () {
            soundOn = !soundOn;
            store('sound', soundOn ? 'on' : 'off');
            syncSoundBtn();
            if (soundOn) tones([[880, 0.06], [1320, 0.08]]);
        });
    }

    // notes: [[frecuencia, duración], ...]; frecuencia 0 = silencio
    function tones(notes, type, vol) {
        if (!soundOn) return;
        try {
            audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
            if (audioCtx.state === 'suspended') audioCtx.resume();
        } catch (e) { return; }
        var t = audioCtx.currentTime + 0.01;
        notes.forEach(function (n) {
            if (n[0]) {
                var o = audioCtx.createOscillator(), g = audioCtx.createGain();
                o.type = type || 'square';
                o.frequency.setValueAtTime(n[0], t);
                g.gain.setValueAtTime(vol || 0.05, t);
                g.gain.exponentialRampToValueAtTime(0.0001, t + n[1]);
                o.connect(g).connect(audioCtx.destination);
                o.start(t);
                o.stop(t + n[1] + 0.02);
            }
            t += n[1];
        });
    }

    var SFX = {
        press: function () { tones([[220, 0.04], [330, 0.04]], 'square', 0.04); },
        whoosh: function () {
            var n = [];
            for (var i = 0; i < 10; i++) n.push([300 + i * 90, 0.025]);
            tones(n, 'triangle', 0.05);
        },
        coin: function () { tones([[988, 0.07], [1319, 0.22]]); },
        rare: function () { tones([[523, 0.08], [659, 0.08], [784, 0.08], [1047, 0.2]]); },
        legend: function () { tones([[523, 0.1], [523, 0.1], [523, 0.1], [698, 0.3], [0, 0.05], [880, 0.12], [1047, 0.4]]); }
    };

    // ---- Monedas que salen del botón ----
    function coinBurst(n, label) {
        if (!regenBtn || !regenBtn.animate) return;
        var r = regenBtn.getBoundingClientRect();
        var ox = r.left + r.width / 2, oy = r.top;
        for (var i = 0; i < n; i++) {
            var c = document.createElement('span');
            c.className = 'coin-fx';
            c.style.left = (ox - 6) + 'px';
            c.style.top = (oy - 6) + 'px';
            document.body.appendChild(c);
            var dx = (Math.random() - 0.5) * 260, up = 90 + Math.random() * 140;
            var anim = c.animate([
                { transform: 'translate(0,0) scaleX(1)', opacity: 1 },
                { transform: 'translate(' + dx * 0.5 + 'px,' + -up + 'px) scaleX(0.3)', opacity: 1, offset: 0.45 },
                { transform: 'translate(' + dx + 'px,' + (-up * 0.4) + 'px) scaleX(1)', opacity: 0 }
            ], { duration: 700 + Math.random() * 300, easing: 'steps(10)' });
            anim.onfinish = c.remove.bind(c);
        }
        if (label) {
            var t = document.createElement('span');
            t.className = 'pts-fx';
            t.textContent = label;
            t.style.left = (ox - 40) + 'px';
            t.style.top = (oy - 30) + 'px';
            document.body.appendChild(t);
            var a = t.animate([
                { transform: 'translateY(0)', opacity: 1 },
                { transform: 'translateY(-70px)', opacity: 0 }
            ], { duration: 1000, easing: 'steps(8)' });
            a.onfinish = t.remove.bind(t);
        }
    }

    // ---- Cortina de pixeles ----
    function runWipe(cover, duration, done) {
        if (!wipe) { done(); return; }
        var rect = wipe.getBoundingClientRect();
        var block = 22;
        var cols = Math.ceil(rect.width / block), rows = Math.ceil(rect.height / block);
        wipe.width = cols;
        wipe.height = rows;
        var ctx = wipe.getContext('2d');
        // Orden: diagonal desde el botón (abajo al centro) con ruido
        var cells = [];
        for (var y = 0; y < rows; y++) {
            for (var x = 0; x < cols; x++) {
                var dx = (x - cols / 2) / cols, dy = (y - rows) / rows;
                cells.push({ x: x, y: y, k: Math.sqrt(dx * dx + dy * dy) + Math.random() * 0.35 });
            }
        }
        cells.sort(function (a, b) { return a.k - b.k; });
        if (!cover) cells.reverse();
        if (cover) ctx.clearRect(0, 0, cols, rows);
        var start = performance.now(), drawn = 0, total = cells.length;
        (function frame(now) {
            var target = Math.min(total, Math.ceil(((now - start) / duration) * total));
            for (; drawn < target; drawn++) {
                var c = cells[drawn];
                if (cover) {
                    ctx.fillStyle = drawn % 9 === 0 ? '#ffb347' : '#0b0906';
                    ctx.fillRect(c.x, c.y, 1, 1);
                } else {
                    ctx.clearRect(c.x, c.y, 1, 1);
                }
            }
            if (cover && drawn >= total) {
                ctx.fillStyle = '#0b0906';
                ctx.fillRect(0, 0, cols, rows);
            }
            if (drawn < total) requestAnimationFrame(frame);
            else done();
        })(start);
    }

    function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
    function wipeP(cover, ms) { return new Promise(function (r) { runWipe(cover, ms, r); }); }

    function newSeedNoUrl() {
        seed = randomSeed();
        // Quitar ?seed= de la URL: al recargar, siempre nace un mundo nuevo
        if (/[?&]seed=/.test(location.search)) {
            try {
                var url = new URL(location.href);
                url.searchParams.delete('seed');
                history.replaceState(null, '', url.toString());
            } catch (e) { /* file:// */ }
        }
    }

    function fanfare() {
        var r = world.rarity;
        if (r === 'legendario') { SFX.legend(); coinBurst(16, '¡legendario!'); }
        else if (r === 'raro') { SFX.rare(); coinBurst(10, '★ raro'); }
        else { SFX.coin(); coinBurst(6, '+1 mundo'); }
        var hc = $('.hud-count');
        if (hc) { hc.classList.remove('bump'); void hc.offsetWidth; hc.classList.add('bump'); }
    }

    function regenerate() {
        if (busy) return;
        if (reduceMotion || !Promise) {
            newSeedNoUrl();
            buildAll();
            toast('Mundo ' + pad2(worlds) + ': ' + world.palette.name + ' · ' + world.terrain);
            return;
        }
        busy = true;
        regenBtn.disabled = true;
        regenBtn.classList.add('pressed');
        SFX.press();
        setTimeout(function () { regenBtn.classList.remove('pressed'); }, 120);

        // Asegurar que el hero esté a la vista
        if (hero && hero.getBoundingClientRect().bottom < 80) {
            window.scrollTo({ top: 0, behavior: 'auto' });
        }

        SFX.whoosh();
        wipeP(true, 380).then(function () {
            newSeedNoUrl();
            buildAll();
            if (hero) { hero.classList.remove('shake'); void hero.offsetWidth; hero.classList.add('shake'); }
            $('#tc-num').textContent = pad2(worlds);
            $('#tc-meta').textContent = world.palette.name + ' · ' + world.terrain;
            var tr = $('#tc-rarity');
            tr.className = 'tc-rarity ' + (world.rarity === 'común' ? '' : world.rarity);
            tr.textContent = world.rarity === 'legendario' ? '★★ mundo legendario ★★' : world.rarity === 'raro' ? '★ mundo raro ★' : '';
            // Centrar la tarjeta en la parte visible del hero (en móvil es más alto que la pantalla)
            if (hero) {
                var hr = hero.getBoundingClientRect();
                var visTop = Math.max(0, -hr.top), visBot = Math.min(hr.height, window.innerHeight - hr.top);
                card.style.top = Math.round((visTop + visBot) / 2) + 'px';
            }
            card.classList.add('show');
            // reiniciar animación del número
            var num = $('#tc-num');
            num.style.animation = 'none'; void num.offsetWidth; num.style.animation = '';
            fanfare();
            return wait(world.rarity === 'legendario' ? 1500 : 950);
        }).then(function () {
            card.classList.remove('show');
            return wipeP(false, 420);
        }).then(function () {
            busy = false;
            regenBtn.disabled = false;
        });
    }

    if (regenBtn) regenBtn.addEventListener('click', regenerate);

    // Tecla R = nuevo mundo
    document.addEventListener('keydown', function (e) {
        if ((e.key === 'r' || e.key === 'R') && !e.metaKey && !e.ctrlKey && !e.altKey) {
            var tag = (e.target.tagName || '').toLowerCase();
            if (tag === 'input' || tag === 'textarea' || e.target.isContentEditable) return;
            regenerate();
        }
    });

    if (seedBtn) {
        seedBtn.addEventListener('click', function () {
            var url = shareUrl();
            var fallback = function () { window.prompt('Copia este enlace:', url); };
            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(url).then(function () { toast('Enlace a este mundo copiado'); }, fallback);
            } else {
                fallback();
            }
        });
    }

    var redither = $('#redither');
    if (redither) {
        redither.addEventListener('click', function () {
            ditherCount++;
            paintPortrait();
        });
    }

    // Clic en el juego de la vida: sembrar células
    if (lifeCanvas) {
        lifeCanvas.addEventListener('click', function (e) {
            if (!life) return;
            var rect = lifeCanvas.getBoundingClientRect();
            var x = Math.floor(((e.clientX - rect.left) / rect.width) * life.cols);
            var y = Math.floor(((e.clientY - rect.top) / rect.height) * life.rows);
            life.drop(x, y);
            life.render(colors.accent2, colors.accent, colors.bg);
        });
    }

    // Redimensionar: regenerar el mismo mundo al nuevo tamaño
    var resizeTimer, lastW = window.innerWidth;
    window.addEventListener('resize', function () {
        if (Math.abs(window.innerWidth - lastW) < 40) return; // ignorar la barra de URL en móvil
        lastW = window.innerWidth;
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
            world = landscape.generate(seed);
            strips.forEach(function (s) { s.ca.reset(seed, s.salt); });
            if (life) life.reset(seed);
            drawStatic();
        }, 250);
    });

    // =========================================================
    // Arranque
    // =========================================================
    buildAll();
    if (!reduceMotion) requestAnimationFrame(loop);
})();
