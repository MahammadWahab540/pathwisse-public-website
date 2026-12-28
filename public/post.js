/* Posting a form: the card folds into a sealed envelope and drops into a mailbox.
   Ported to plain JavaScript from the Framer component "Motion Submit Button" by Matthias Ölschlegel (https://dub.sh/dsw13).
   window.pwPost(card, message) starts folding and waits at the seal until the server answers:
     deliver() posts the letter, reveal() shows the card again, back() unfolds it after an error.
   With reduced motion the card only fades. The caller works the same when this file is missing. */
(() => {
  'use strict';
  const SECONDS = 5.6, SEALED = .46;
  const clamp = n => Math.max(0, Math.min(1, n)), range = (n, a, b) => clamp((n - a) / (b - a)), lerp = (a, b, t) => a + (b - a) * t;
  const smooth = t => t * t * (3 - 2 * t), soft = t => t * t * t * (t * (t * 6 - 15) + 10), rad = d => d * Math.PI / 180;
  const mix = (n, stops, values, ease = smooth) => { if (n <= stops[0]) return values[0]; for (let i = 1; i < stops.length; i++) if (n <= stops[i]) return lerp(values[i - 1], values[i], ease(range(n, stops[i - 1], stops[i]))); return values[values.length - 1]; };

  /* The card and the paper share this pose while the letter folds. */
  const pose = p => ({ y: mix(p, [0, .18, .35, .4, .426, .46], [0, -12, -3, 0, 1.2, 0], soft), rotate: mix(p, [0, .18, .36, .46], [0, -2, -1, -2], soft), scale: mix(p, [0, .09, .32, .4, .426, .46], [1, .99, .62, .62, .617, .62], soft), rx: mix(p, [0, .18, .38, .46], [0, 14, 0, 0], soft) });
  const folded = (p, dy) => { const q = pose(p); return `translate3d(0,${q.y + dy}px,0) rotate(${q.rotate}deg) scale(${q.scale}) perspective(1200px) rotateX(${q.rx}deg)`; };
  const sideFold = (deg, right) => { const t = rad(deg), hinge = right ? 1000 : 0; return (right ? [[1000, 0], [450, 318], [1000, 600]] : [[0, 0], [550, 318], [0, 600]]).map(([x, y], i) => { const dx = x - hinge, f = 1800 / (1800 + dx * Math.sin(t)); return `${i ? 'L' : 'M'}${hinge + dx * Math.cos(t) * f},${300 + (y - 300) * f}`; }).join(' ') + 'Z'; };
  const topFold = deg => { const t = rad(deg); return [[0, 0], [1000, 0], [520, 390], [500, 398], [480, 390]].map(([x, y], i) => { const f = 1800 / (1800 - y * Math.sin(t)); return `${i ? 'L' : 'M'}${500 + (x - 500) * f},${y * Math.cos(t) * f}`; }).join(' ') + 'Z'; };

  /* Mailbox door and flag, drawn on a 600 by 400 stage. */
  const doorAngle = p => rad(96) * smooth(range(p, .64, .735)) * (1 - smooth(range(p, .875, .945)));
  const at = (u, v, a) => { const d = -(160 - v) * Math.sin(a); return `${270 + .9 * u + d * .62},${255 + .16 * u + (v - 160) * Math.cos(a) - d * .35}`; };
  const doorFace = (a, n = 0) => { const k = 33.14 * (60 - n) / 60, l = n, r = 120 - n, b = 160 - n; return `M${at(l, b, a)}L${at(l, 60, a)}C${at(l, 60 - k, a)} ${at(60 - k, n, a)} ${at(60, n, a)}C${at(60 + k, n, a)} ${at(r, 60 - k, a)} ${at(r, 60, a)}L${at(r, b, a)}Z`; };
  const flagPath = (points, p) => { const a = rad(-76) * (1 - smooth(range(p, .945, .985))); return points.map(([x, y], i) => `${i ? 'L' : 'M'}${470 + (x - 470) * Math.cos(a) - (y - 189) * Math.sin(a)},${189 + (x - 470) * Math.sin(a) + (y - 189) * Math.cos(a)}`).join(''); };

  const stops = list => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
  const line = (id, x1, y1, x2, y2, list, units = ' gradientUnits="userSpaceOnUse"') => `<linearGradient id="pw-post-${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${units}>${stops(list)}</linearGradient>`;
  const W = '#fff', K = '#071020', roofShape = 'M324 104.6L479 64.6C508.826 69.902 533 101.06 533 134.2L378 174.2C378 141.06 353.826 109.902 324 104.6Z', arch = 'C270 121.86 294.174 99.298 324 104.6';
  const backArt = `<defs>${line('roof', 341, 84, 454, 216, [[0, W, .23], [.34, W, .1], [.69, K, .03], [1, K, .24]])}${line('side', 370, 163, 492, 268, [[0, W, .03], [1, K, .31]])}${line('door', 242, 104, 313, 321, [[0, W, .18], [.48, W, .025], [1, K, .21]])}${line('metal', 0, 0, 0, 1, [[0, '#FBE3B5', 1], [.46, '#E8A13A', 1], [1, '#A66C1B', 1]], '')}${line('wood', 411, 270, 438, 270, [[0, '#B4BED0', 1], [.36, '#CBD3E1', 1], [1, '#94A0B6', 1]])}<radialGradient id="pw-post-ground">${stops([[0, K, .34], [.5, K, .13], [1, K, 0]])}</radialGradient></defs>
    <ellipse cx="414" cy="357" rx="132" ry="23" fill="url(#pw-post-ground)"/><path d="M411 245L430 240L445 249L426 255Z" fill="#D6DDE9"/><path d="M411 245L426 251V352L411 346Z" fill="url(#pw-post-wood)"/><path d="M426 251L442 247V347L426 352Z" fill="#8491A9"/>
    <path class="trim" d="M387 261L446 245L469 250L412 267ZM412 267L469 250V256L412 272ZM387 261L412 267V272L387 266Z"/><path class="shell" d="M270 155L425 115C425 81.86 449.174 59.298 479 64.6L324 104.6C294.174 99.298 270 121.86 270 155Z"/><path fill="url(#pw-post-roof)" d="M270 155L425 115C425 81.86 449.174 59.298 479 64.6L324 104.6C294.174 99.298 270 121.86 270 155Z"/>
    <path class="inside" d="M270 255V155${arch}C353.826 109.902 378 141.06 378 174.2V274.2Z"/><path class="floor" d="M274 253L371 269L506 234L410 217Z"/><path d="M283 155C283 129 302 113 324 117C346 121 365 146 365 173" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="1.2"/><path class="rim" d="M270 255V155${arch}"/><path class="edge" d="M270 254V155${arch}"/>`;
  const frontArt = `<path class="shell" d="${roofShape}"/><path fill="url(#pw-post-roof)" d="${roofShape}"/><path class="shell" d="M378 174.2L533 134.2V234.2L378 274.2Z"/><path fill="url(#pw-post-side)" d="M378 174.2L533 134.2V234.2L378 274.2Z"/><path d="M331 104L482 65.2M378 270.3L533 230.3" fill="none" stroke="#fff" stroke-opacity=".2"/>
    <path class="rim" d="M324 104.6C353.826 109.902 378 141.06 378 174.2V274.2L270 255"/><path class="edge" d="M324 104.6C353.826 109.902 378 141.06 378 174.2V273"/><path d="M324 105.6C352.5 110.7 376.7 142 377 172" fill="none" stroke="#fff" stroke-width=".85" stroke-opacity=".27"/>
    <path class="shell rimline" data-p="door"/><path data-p="door" fill="url(#pw-post-door)"/><path data-p="door" data-shade fill="${K}"/><path data-p="inset" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width=".8"/><path data-p="latch" fill="url(#pw-post-metal)" stroke="#7A4A06" stroke-width=".8" stroke-linejoin="round"/>
    <path d="M283.5 257L305.5 261M341.5 267.4L363.5 271.3" stroke="${K}" stroke-opacity=".6" stroke-width="5" stroke-linecap="round"/><path data-p="flag" fill="#E8A13A" stroke="#7A4A06" stroke-width=".8" stroke-linejoin="round"/><path data-p="shine" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.1" stroke-linecap="round"/><ellipse class="trim" cx="470" cy="189" rx="5" ry="5.3"/><ellipse cx="470" cy="189" rx="3.1" ry="3.3" fill="url(#pw-post-metal)"/>`;
  const I = '#131A28', fine = 'vector-effect="non-scaling-stroke" stroke-linejoin="round"', pocket = 'M0 592V586L480 259Q500 245 520 259L1000 586V592Q1000 600 992 600H8Q0 600 0 592Z';
  const paperArt = `<svg class="folds" viewBox="0 0 1000 600" preserveAspectRatio="none"><defs>${line('left', 0, 0, 1, .5, [[0, I, 0], [1, I, .075]], '')}${line('right', 1, 0, 0, .5, [[0, I, 0], [1, I, .065]], '')}${line('top', 0, 0, 0, 1, [[0, I, 0], [1, I, .06]], '')}${line('pocket', 0, 0, 0, 1, [[0, I, .08], [.5, I, 0], [1, I, .02]], '')}</defs>
    <rect width="1000" height="600" fill="#fff"/><rect width="1000" height="600" fill="${I}" fill-opacity=".05"/>${['left', 'right'].map(s => `<path data-p="${s}" fill="#fff" stroke="${I}" stroke-opacity=".14" stroke-width=".7" ${fine}/><path data-p="${s}" fill="url(#pw-post-${s})"/>`).join('')}
    <path d="${pocket}" fill="#fff"/><path d="${pocket}" fill="url(#pw-post-pocket)"/><path d="M0 586L480 259Q500 245 520 259L1000 586" fill="none" stroke="${I}" stroke-opacity=".14" stroke-width=".7" ${fine}/><path data-p="top" fill="#fff" stroke="${I}" stroke-opacity=".18" stroke-width=".8" ${fine}/><path data-p="top" fill="url(#pw-post-top)"/><path data-p="top" data-fold fill="${I}"/></svg>`;
  /* The wax carries the Pathwisse mark. */
  const wax = 'M48.2 6.2C56.4 4.4 62.1 8.2 69.4 9.7C78.2 11.5 82.3 18.2 85.3 25.1C90.3 30.3 91.7 36.5 91.2 43.3C94.2 51.4 91.7 58.3 88.7 64.4C87.6 73.2 81.6 78.6 74.7 82.7C69.7 88.9 62.4 90.2 55.4 89.8C47.7 93.2 41.2 90.3 34.4 88.2C25.5 87.3 20.3 81.8 17.2 75C10.1 69.7 9.1 61.7 9.6 54.6C6.2 47.2 8.9 40.5 11.1 34.3C11.6 25.6 17.3 20.1 23.6 16.7C29.3 9.4 37.6 7.9 43.3 8.1C45.2 7.4 46.3 6.7 48.2 6.2Z';
  const mark = '<path d="M13 13V6.5C13 5.67 13.67 5 14.5 5H27M14 23H5.5C4.67 23 4 22.33 4 21.5V16.5C4 15.67 4.67 15 5.5 15H17.5C18.33 15 19 14.33 19 13.5V11.5C19 10.67 19.67 10 20.5 10H29"/><circle cx="33" cy="6" r="1.6"/>';
  const sealArt = `<svg class="seal" viewBox="0 0 100 100"><defs>${line('wax', .13, .04, .78, .98, [[0, W, .34], [.44, W, .04], [.7, '#5A3300', .08], [1, '#5A3300', .3]], '')}</defs><path d="${wax}" transform="translate(.2 3)" fill="#3A2100" fill-opacity=".28"/><path d="${wax}" fill="#E8A13A"/><path d="${wax}" fill="url(#pw-post-wax)"/><circle cx="49.5" cy="48.5" r="32" fill="#E8A13A" stroke="#7A4A06" stroke-opacity=".28" stroke-width="1.6"/><g fill="none" stroke-width="3" stroke-linecap="round"><g transform="translate(26.700 32.900) scale(1.2)" stroke="#fff" stroke-opacity=".45">${mark}</g><g transform="translate(26.200 32) scale(1.2)" stroke="#7A4A06" stroke-opacity=".8">${mark}</g></g></svg>`;

  window.pwPost = (card, message) => {
    const host = card.offsetParent; if (!host || card.dataset.posting) return null;
    const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches, w = card.offsetWidth, h = card.offsetHeight, unit = w / 600, envelope = Math.min(w * .54, 250);
    /* Aim at the part of the card on screen: on a phone the card is taller than the view. */
    const box = card.getBoundingClientRect(), reach = Math.min(w / 3, h / 2), from = Math.max(box.top, 96), to = Math.min(box.bottom, innerHeight);
    const middle = Math.max(reach, Math.min(h - reach, (from + to) / 2 - box.top)), shift = middle - h / 2, radius = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0;
    const note = document.createElement('p'); note.className = 'sr'; note.setAttribute('role', 'status'); card.after(note); setTimeout(() => { note.textContent = message; }, 50);
    let scene = null, set = () => {}, p = 0, frame = 0, stop = () => {};
    if (!quiet) {
      scene = document.createElement('div'); scene.className = 'post-scene'; scene.setAttribute('aria-hidden', 'true');
      scene.style.cssText = `left:${card.offsetLeft}px;top:${card.offsetTop}px;width:${w}px;height:${h}px`;
      const stage = `style="top:${middle - w / 3}px;height:${w * 2 / 3}px" viewBox="0 0 600 400"`;
      scene.innerHTML = `<svg class="mailbox" ${stage}>${backArt}</svg><div class="paper">${paperArt}${sealArt}<i></i></div><svg class="mailbox" ${stage}>${frontArt}</svg>`;
      const parts = {}; for (const x of scene.querySelectorAll('[data-p]')) (parts[x.dataset.p] ||= []).push(x);
      const paper = scene.querySelector('.paper'), folds = scene.querySelector('.folds'), seal = scene.querySelector('.seal'), dark = scene.querySelector('i'), shade = scene.querySelector('[data-shade]'), crease = scene.querySelector('[data-fold]'), boxes = scene.querySelectorAll('.mailbox');
      const path = (name, d) => parts[name].forEach(x => x.setAttribute('d', d));
      set = v => {
        const dy = shift * mix(v, [0, .32], [0, 1]), tall = mix(v, [0, .1, .32], [h, h, envelope]);
        paper.style.height = tall + 'px'; paper.style.marginTop = -tall / 2 + 'px'; paper.style.borderRadius = mix(v, [0, .15, .33], [radius, radius, 7]) + 'px';
        paper.style.opacity = v < .5 ? range(v, .08, .18) : 1 - smooth(range(v, .95, .965));
        folds.style.opacity = smooth(range(v, .1, .2));
        if (v <= SEALED) paper.style.transform = folded(v, dy);
        else {
          /* The letter turns to lie flat in front of the open door, then slides along the depth of the box. */
          const t = smooth(range(v, .49, .6)), depth = mix(v, [.735, .875], [-225, 90]), lift = 48 - 36 * smooth(range(depth, 20, 90)), c = .62 * Math.cos(rad(2)), s = .62 * Math.sin(rad(2));
          paper.style.transform = `matrix(${lerp(c, .15, t)},${lerp(-s, 16 / 600, t)},${lerp(s, -100 * unit / envelope, t)},${lerp(c, 4000 / 155 * unit / envelope, t)},${t * (24 + depth) * unit},${dy + t * (64.6 - lift - depth * 40 / 155) * unit})`;
          dark.style.height = clamp((depth + 50) / 100) * 100 + '%';
        }
        const ground = 1 - smooth(range(v, .49, .6)); paper.style.boxShadow = `0 12px 26px -7px rgba(4,12,36,${.4 * ground * range(v, .1, .32)})`;
        path('left', sideFold(mix(v, [0, .13, .27], [110, 110, 0]), false)); path('right', sideFold(mix(v, [0, .16, .3], [-110, -110, 0]), true)); path('top', topFold(mix(v, [0, .23, .4], [178, 178, 0], soft)));
        crease.style.fillOpacity = mix(v, [0, .23, .31, .4], [.025, .025, .13, .025]);
        seal.style.opacity = mix(v, [0, .35, .401], [0, 0, 1], soft); seal.style.transform = `translateY(${mix(v, [0, .35, .405, .426, .46], [-9, -9, 0, .65, 0], soft)}px) scale(${mix(v, [0, .35, .405, .426, .46], [1.035, 1.035, 1, .985, 1], soft)})`;
        const seen = smooth(range(v, .58, .64)); boxes.forEach(x => { x.style.opacity = seen; x.style.transform = `translate(${16 * (1 - seen)}px,${5 * (1 - seen)}px)`; });
        const a = doorAngle(v); path('door', doorFace(a)); path('inset', doorFace(a, 5)); path('latch', `M${at(50, 18, a)}L${at(70, 18, a)}L${at(70, 27, a)}L${at(50, 27, a)}Z`); shade.style.opacity = .09 + .21 * Math.sin(a);
        path('flag', flagPath([[467, 190], [467, 116], [470, 113], [493, 107], [495, 109], [495, 128], [473, 133.5], [473, 190]], v) + 'Z'); path('shine', flagPath([[470, 188], [470, 117], [492, 111]], v));
        card.style.transform = folded(v, dy); card.style.opacity = 1 - smooth(range(v, .08, .18));
      };
    } else set = v => { card.style.opacity = 1 - range(v, 0, SEALED); };
    /* Plays from where it is to `to`, always finishing, even in a hidden tab where frames stop. */
    const play = (to, seconds, draw) => { stop(); return new Promise(done => {
      const start = p, began = performance.now(), ms = Math.max(1, seconds * 1000), end = () => { cancelAnimationFrame(frame); clearTimeout(timer); stop = () => {}; p = to; draw(p); done(); }, timer = setTimeout(end, ms + 400);
      stop = () => { cancelAnimationFrame(frame); clearTimeout(timer); done(); };
      const tick = now => { const t = clamp((now - began) / ms); if (t === 1) return end(); p = lerp(start, to, t); draw(p); frame = requestAnimationFrame(tick); }; frame = requestAnimationFrame(tick);
    }); };
    const release = () => { card.inert = false; card.removeAttribute('aria-busy'); delete card.dataset.posting; };
    const clear = () => { scene?.remove(); card.style.transform = card.style.opacity = card.style.willChange = ''; setTimeout(() => note.remove(), 1000); };
    card.dataset.posting = ''; card.inert = true; card.setAttribute('aria-busy', 'true'); card.style.willChange = 'transform,opacity'; set(0); if (scene) host.append(scene);
    const sealed = play(SEALED, quiet ? .12 : SECONDS * .34, set);
    return {
      deliver: async () => { await sealed; if (!quiet) await play(1, SECONDS * .66, set); release(); card.style.transform = ''; },
      reveal: async () => { p = 0; await play(1, quiet ? .15 : .6, v => { card.style.opacity = soft(v); if (scene) scene.style.opacity = 1 - smooth(range(v, 0, .6)); }); clear(); },
      back: async () => { await play(0, quiet ? .12 : .4, set); release(); clear(); },
    };
  };
})();
