/*
 * Eye Exam in the ED – illustration library.
 * Every picture in this app is drawn here as SVG by EM Evidence. They are teaching
 * illustrations, not clinical photographs, so they simplify what you will see.
 * Usage in the pages: <div data-art="fundus" data-opts='{"preset":"crao"}'></div>
 */
(function () {
  'use strict';

  var uid = 0;
  function id(p) { uid += 1; return p + uid; }

  // Small seeded random number generator, so each picture looks the same every time.
  function rng(seed) {
    var s = seed || 1;
    return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  }

  function svg(w, h, body, label) {
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + (label || '') +
      '" xmlns="http://www.w3.org/2000/svg" class="w-full h-auto block">' +
      (label ? '<title>' + label + '</title>' : '') + body + '</svg>';
  }

  // ---------- geometry helpers ----------
  function bez(p0, p1, p2, p3, t) {
    var u = 1 - t;
    return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
            u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]];
  }
  // Turn a cubic curve into a polyline, optionally wiggled (tortuous vessels).
  function curve(c, wiggle, waves) {
    var pts = [], n = 40, i, t, p, q, dx, dy, len, off;
    for (i = 0; i <= n; i += 1) {
      t = i / n;
      p = bez(c[0], c[1], c[2], c[3], t);
      if (wiggle) {
        q = bez(c[0], c[1], c[2], c[3], Math.min(1, t + 0.01));
        dx = q[0] - p[0]; dy = q[1] - p[1]; len = Math.sqrt(dx * dx + dy * dy) || 1;
        off = Math.sin(t * Math.PI * (waves || 9)) * wiggle * Math.min(1, t * 4);
        p = [p[0] - dy / len * off, p[1] + dx / len * off];
      }
      pts.push(p[0].toFixed(1) + ',' + p[1].toFixed(1));
    }
    return 'M' + pts.join(' L');
  }

  // ---------- FUNDUS (right eye, as seen through the ophthalmoscope: disc on the right) ----------
  var DISC = [134, 100], MAC = [80, 102];
  // Each vessel: [cubic control points, width at disc]
  var ARTERIES = [
    [[[134, 93], [124, 58], [88, 50], [30, 66]], 2.0],   // superotemporal
    [[[134, 107], [124, 142], [88, 150], [30, 134]], 2.0],// inferotemporal
    [[[136, 93], [144, 70], [158, 52], [178, 40]], 1.6],  // superonasal
    [[[136, 107], [144, 130], [158, 148], [178, 160]], 1.6], // inferonasal
    [[[104, 57], [96, 66], [90, 78], [86, 90]], 1.0],     // macular branch up
    [[[104, 143], [96, 134], [90, 122], [86, 112]], 1.0], // macular branch down
    [[[70, 54], [60, 44], [50, 36], [44, 22]], 1.1],      // peripheral branch up
    [[[70, 146], [60, 156], [50, 164], [44, 178]], 1.1],
    [[[150, 62], [164, 66], [176, 74], [190, 78]], 1.0],
    [[[150, 138], [164, 134], [176, 126], [190, 122]], 1.0]
  ];
  var VEINS = [
    [[[133, 95], [118, 62], [84, 44], [24, 58]], 2.9],
    [[[133, 105], [118, 138], [84, 156], [24, 142]], 2.9],
    [[[137, 95], [148, 72], [162, 58], [184, 48]], 2.3],
    [[[137, 105], [148, 128], [162, 142], [184, 152]], 2.3],
    [[[96, 50], [88, 60], [80, 74], [76, 86]], 1.4],
    [[[96, 150], [88, 140], [80, 126], [76, 114]], 1.4],
    [[[60, 50], [52, 40], [44, 30], [36, 20]], 1.5],
    [[[60, 150], [52, 160], [44, 170], [36, 180]], 1.5],
    [[[158, 58], [170, 60], [182, 66], [194, 70]], 1.3],
    [[[158, 142], [170, 140], [182, 134], [194, 130]], 1.3]
  ];

  var FUNDUS_PRESETS = {
    normal: {},
    papilloedema: { disc: 'swollen', haem: 'peripapillary', veinScale: 1.35, cws: 'peripapillary' },
    crao: { retina: 'pale', cherry: true, artScale: 0.5, boxcar: true },
    brao: { retina: 'pale-superior', embolus: true },
    crvo: { haem: 'flame-all', veinScale: 1.8, tortuous: 2.4, disc: 'hyperaemic', cws: 'scattered' },
    brvo: { haem: 'flame-superotemporal', cws: 'superotemporal' },
    detachment: { rd: true },
    vitreous: { vh: true },
    diabetic: { haem: 'dot-blot', exudate: 'scattered', nv: true, cws: 'scattered' },
    hypertensive: { haem: 'flame-few', cws: 'scattered', star: true, nipping: true, artScale: 0.7, disc: 'swollen-mild' },
    glaucoma: { cup: 0.8 },
    atrophy: { disc: 'pale' },
    'aion-arteritic': { disc: 'pale-swollen', haem: 'peripapillary-few' },
    terson: { subhyaloid: true },
    amd: { amd: true }
  };

  function fundus(opts) {
    opts = Object.assign({}, FUNDUS_PRESETS[opts.preset || 'normal'] || {}, opts);
    var r = rng(opts.seed || 7), g = id('fg'), clip = id('fc'), blur = id('fb'), soft = id('fs'), out = '';
    var defs = '<defs>' +
      '<radialGradient id="' + g + '" cx="0.42" cy="0.5" r="0.62">' +
      '<stop offset="0" stop-color="#b9452b"/><stop offset="0.18" stop-color="#cc5a33"/>' +
      '<stop offset="0.7" stop-color="#d86a3a"/><stop offset="1" stop-color="#7a2a1a"/></radialGradient>' +
      '<clipPath id="' + clip + '"><circle cx="100" cy="100" r="96"/></clipPath>' +
      '<filter id="' + blur + '" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2"/></filter>' +
      '<filter id="' + soft + '" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.1"/></filter>' +
      '</defs>';
    out += '<rect width="200" height="200" fill="#111"/>';
    out += '<g clip-path="url(#' + clip + ')">';
    out += '<rect width="200" height="200" fill="url(#' + g + ')"/>';
    // macula: darker zone with foveal reflex
    out += '<circle cx="' + MAC[0] + '" cy="' + MAC[1] + '" r="16" fill="#8f3320" opacity="0.45" filter="url(#' + blur + ')"/>';
    if (!opts.cherry) out += '<circle cx="' + MAC[0] + '" cy="' + MAC[1] + '" r="1.4" fill="#ffd9b0" opacity="0.8"/>';

    // vessels
    var vScale = opts.veinScale || 1, aScale = opts.artScale || 1, wig = opts.tortuous || 0;
    var vcol = '#7d1414', acol = '#c8302a';
    VEINS.forEach(function (v, i) {
      out += '<path d="' + curve(v[0], wig ? wig * (i < 4 ? 1 : 0.6) : 0, 11) + '" stroke="' + vcol + '" stroke-width="' +
        (v[1] * vScale).toFixed(2) + '" fill="none" stroke-linecap="round"/>';
    });
    ARTERIES.forEach(function (a) {
      out += '<path d="' + curve(a[0], 0) + '" stroke="' + acol + '" stroke-width="' + (a[1] * aScale).toFixed(2) +
        '" fill="none" stroke-linecap="round"' + (opts.boxcar ? ' stroke-dasharray="5 1.4"' : '') + '/>';
      if (!opts.boxcar && aScale >= 1) out += '<path d="' + curve(a[0], 0) + '" stroke="#f08a6a" stroke-width="' + (a[1] * 0.3).toFixed(2) + '" fill="none" opacity="0.7"/>';
    });
    if (opts.nipping) {
      [[112, 58], [112, 142], [150, 70]].forEach(function (p) {
        out += '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="3.2" ry="2.2" fill="#d86a3a"/>';
      });
    }

    // pale retina (CRAO / BRAO)
    if (opts.retina === 'pale') {
      out += '<rect width="200" height="200" fill="#f3e3d3" opacity="0.62"/>';
      out += '<circle cx="' + MAC[0] + '" cy="' + MAC[1] + '" r="18" fill="#f3e3d3" opacity="0.15" filter="url(#' + blur + ')"/>';
    }
    if (opts.retina === 'pale-superior') {
      out += '<path d="M134,96 C120,70 90,55 10,60 L10,0 L200,0 L200,40 C170,50 150,70 134,96 Z" fill="#f3e3d3" opacity="0.6" filter="url(#' + soft + ')"/>';
    }
    if (opts.cherry) {
      out += '<circle cx="' + MAC[0] + '" cy="' + MAC[1] + '" r="5.5" fill="#b3141c"/>';
      out += '<circle cx="' + MAC[0] + '" cy="' + MAC[1] + '" r="5.5" fill="#e0242c" opacity="0.6" filter="url(#' + soft + ')"/>';
    }
    if (opts.embolus) out += '<circle cx="129" cy="83" r="1.8" fill="#fffbe6" stroke="#fff" stroke-width="0.6"/>';

    // optic disc
    var d = opts.disc || 'normal', cup = opts.cup || 0.35, dr = 10.5;
    var discFill = '#f2b48a', rim = '#f6c79f';
    if (d === 'pale' || d === 'pale-swollen') { discFill = '#f7efe4'; rim = '#fbf6ee'; }
    if (d === 'hyperaemic' || d === 'swollen' || d === 'swollen-mild') { discFill = '#f0886a'; rim = '#f39a7a'; }
    if (d === 'swollen' || d === 'pale-swollen' || d === 'swollen-mild') {
      var sw = d === 'swollen-mild' ? 2.5 : 5;
      out += '<circle cx="' + DISC[0] + '" cy="' + DISC[1] + '" r="' + (dr + sw) + '" fill="' + rim + '" opacity="0.85" filter="url(#' + blur + ')"/>';
      out += '<circle cx="' + DISC[0] + '" cy="' + DISC[1] + '" r="' + dr + '" fill="' + discFill + '" filter="url(#' + soft + ')"/>';
      // vessels disappear over the swollen margin: redraw short blurred vessel stumps
      out += '<g filter="url(#' + soft + ')" opacity="0.85">';
      [[0, -1], [0, 1], [0.6, -0.8], [0.6, 0.8], [-0.7, -0.7], [-0.7, 0.7]].forEach(function (v) {
        out += '<line x1="' + (DISC[0] + v[0] * 4) + '" y1="' + (DISC[1] + v[1] * 4) + '" x2="' + (DISC[0] + v[0] * 15) +
          '" y2="' + (DISC[1] + v[1] * 15) + '" stroke="#8a1c1c" stroke-width="2"/>';
      });
      out += '</g>';
    } else {
      out += '<circle cx="' + DISC[0] + '" cy="' + DISC[1] + '" r="' + dr + '" fill="' + discFill + '"/>';
      out += '<circle cx="' + (DISC[0] - 0.8) + '" cy="' + DISC[1] + '" r="' + (dr * cup) + '" fill="#fff1df" opacity="0.95"/>';
      // central vessels on the disc
      out += '<path d="M' + DISC[0] + ',' + (DISC[1] - dr + 1) + ' L' + DISC[0] + ',' + (DISC[1] + dr - 1) + '" stroke="#a52020" stroke-width="1.6"/>';
      if (cup > 0.6) {
        out += '<path d="M' + (DISC[0] - 3) + ',' + (DISC[1] - dr * cup) + ' q-2,-3 0,-' + (dr * (1 - cup) + 1) + '" stroke="#7d1414" stroke-width="1.8" fill="none"/>';
        out += '<path d="M' + (DISC[0] - 3) + ',' + (DISC[1] + dr * cup) + ' q-2,3 0,' + (dr * (1 - cup) + 1) + '" stroke="#7d1414" stroke-width="1.8" fill="none"/>';
      }
    }
    if (opts.nv) {
      for (var n = 0; n < 14; n += 1) {
        var a0 = r() * Math.PI * 2, rr = 4 + r() * 9;
        out += '<path d="M' + (DISC[0] + Math.cos(a0) * 3) + ',' + (DISC[1] + Math.sin(a0) * 3) + ' q' + ((r() - 0.5) * 16).toFixed(1) + ',' +
          ((r() - 0.5) * 16).toFixed(1) + ' ' + (Math.cos(a0) * rr).toFixed(1) + ',' + (Math.sin(a0) * rr).toFixed(1) + '" stroke="#c42a2a" stroke-width="0.6" fill="none"/>';
      }
    }

    // haemorrhages
    function flame(x, y, ang, len) {
      return '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="' + len.toFixed(1) + '" ry="' + (len * 0.32).toFixed(1) +
        '" transform="rotate(' + ang.toFixed(0) + ' ' + x.toFixed(1) + ' ' + y.toFixed(1) + ')" fill="#7a0b0b" opacity="0.9"/>';
    }
    function radialFlames(count, rMin, rMax, a1, a2) {
      var s = '';
      for (var i = 0; i < count; i += 1) {
        var a = a1 + r() * (a2 - a1), rad = rMin + r() * (rMax - rMin);
        var x = DISC[0] + Math.cos(a) * rad, y = DISC[1] + Math.sin(a) * rad * 0.95;
        s += flame(x, y, a * 180 / Math.PI, 2.5 + r() * 4);
      }
      return s;
    }
    if (opts.haem === 'peripapillary') out += radialFlames(10, 13, 20, 0, Math.PI * 2);
    if (opts.haem === 'peripapillary-few') out += radialFlames(3, 12, 17, 0, Math.PI * 2);
    if (opts.haem === 'flame-all') {
      out += radialFlames(70, 14, 95, 0, Math.PI * 2);
      for (var b = 0; b < 25; b += 1) out += '<circle cx="' + (15 + r() * 170).toFixed(1) + '" cy="' + (15 + r() * 170).toFixed(1) + '" r="' + (1 + r() * 2.2).toFixed(1) + '" fill="#6d0a0a"/>';
    }
    if (opts.haem === 'flame-superotemporal') {
      for (var f = 0; f < 26; f += 1) {
        var t = 0.25 + r() * 0.75, p = bez(VEINS[0][0][0], VEINS[0][0][1], VEINS[0][0][2], VEINS[0][0][3], t);
        out += flame(p[0] + (r() - 0.5) * 22, p[1] + (r() - 0.3) * 22, 160 + r() * 40, 2.5 + r() * 3.5);
      }
    }
    if (opts.haem === 'flame-few') out += radialFlames(6, 18, 60, 0, Math.PI * 2);
    if (opts.haem === 'dot-blot') {
      for (var k = 0; k < 40; k += 1) {
        var x = 25 + r() * 150, y = 25 + r() * 150;
        out += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (0.8 + r() * 2.3).toFixed(1) + '" fill="#6d0a0a"/>';
      }
    }
    // cotton wool spots
    function cws(x, y) { return '<ellipse cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" rx="4" ry="2.8" fill="#fff6ea" opacity="0.9" filter="url(#' + soft + ')"/>'; }
    if (opts.cws === 'peripapillary') { out += cws(122, 86) + cws(146, 112) + cws(125, 116); }
    if (opts.cws === 'scattered') { out += cws(110, 70) + cws(98, 128) + cws(150, 78) + cws(62, 82) + cws(70, 128); }
    if (opts.cws === 'superotemporal') { out += cws(100, 66) + cws(78, 62); }
    // hard exudates
    if (opts.exudate === 'scattered') {
      for (var e = 0; e < 26; e += 1) {
        var ea = r() * Math.PI * 2, er = 12 + r() * 10;
        out += '<circle cx="' + (MAC[0] + 8 + Math.cos(ea) * er).toFixed(1) + '" cy="' + (MAC[1] + Math.sin(ea) * er).toFixed(1) + '" r="' + (0.8 + r()).toFixed(1) + '" fill="#f6e27a"/>';
      }
    }
    if (opts.star) {
      for (var s2 = 0; s2 < 16; s2 += 1) {
        var sa = s2 / 16 * Math.PI * 2;
        out += '<line x1="' + (MAC[0] + Math.cos(sa) * 5) + '" y1="' + (MAC[1] + Math.sin(sa) * 5) + '" x2="' + (MAC[0] + Math.cos(sa) * 13).toFixed(1) +
          '" y2="' + (MAC[1] + Math.sin(sa) * 13).toFixed(1) + '" stroke="#f6e27a" stroke-width="1.4" stroke-dasharray="1.5 1.2"/>';
      }
    }
    if (opts.amd) {
      out += '<ellipse cx="' + MAC[0] + '" cy="' + MAC[1] + '" rx="13" ry="10" fill="#5b4a3a" opacity="0.55" filter="url(#' + soft + ')"/>';
      out += '<path d="M' + (MAC[0] - 15) + ',' + (MAC[1] + 4) + ' q6,10 18,9 q8,-1 12,-6 q-10,4 -18,2 z" fill="#6d0a0a" opacity="0.9"/>';
      for (var dd = 0; dd < 18; dd += 1) out += '<circle cx="' + (MAC[0] + (r() - 0.5) * 34).toFixed(1) + '" cy="' + (MAC[1] + (r() - 0.5) * 28).toFixed(1) + '" r="' + (0.8 + r() * 1.2).toFixed(1) + '" fill="#f2d98a" opacity="0.9"/>';
    }
    // retinal detachment: grey, elevated, folded retina in the superotemporal periphery
    if (opts.rd) {
      out += '<path d="M4,96 C30,92 60,70 78,48 C92,30 110,22 132,6 L4,4 Z" fill="#c9c2bb" opacity="0.82"/>';
      for (var fo = 0; fo < 5; fo += 1) {
        out += '<path d="M' + (10 + fo * 6) + ',' + (80 - fo * 13) + ' q' + (18 + fo * 4) + ',-6 ' + (34 + fo * 9) + ',-' + (24 + fo * 3) + '" stroke="#a49c95" stroke-width="1.2" fill="none"/>';
      }
      out += '<path d="M24,58 q10,-8 22,-6 q12,2 22,-12 q8,-10 14,-24" stroke="#4a0d0d" stroke-width="2.2" fill="none"/>';
      out += '<path d="M58,26 q-2,4 1,7 l3,-2 q-1,-3 -4,-5" fill="#7a2a1a" stroke="#5a1a10" stroke-width="0.8"/>';
    }
    if (opts.subhyaloid) {
      out += '<path d="M90,96 L132,96 C132,126 90,126 90,96 Z" fill="#7a0505"/>';
      out += '<line x1="90" y1="96" x2="132" y2="96" stroke="#9b1a1a" stroke-width="0.8"/>';
    }
    if (opts.vh) {
      out += '<rect width="200" height="200" fill="#5a0e08" opacity="0.62"/>';
      out += '<circle cx="80" cy="140" r="40" fill="#3a0704" opacity="0.6" filter="url(#' + blur + ')"/>';
      out += '<circle cx="140" cy="60" r="30" fill="#3a0704" opacity="0.5" filter="url(#' + blur + ')"/>';
    }
    out += '</g>';
    out += '<circle cx="100" cy="100" r="96" fill="none" stroke="#000" stroke-width="2"/>';
    return svg(200, 200, defs + out, opts.label || 'Illustration of a right fundus');
  }

  // ---------- FRONT VIEW OF THE EYE ----------
  function eye(opts) {
    opts = opts || {};
    var cx = 120 + (opts.gx || 0), cy = 70 + (opts.gy || 0), ir = 29, pr = opts.pupil || 9.5;
    var ap = id('ap'), bl = id('eb'), inj = id('ei'), fl = id('ef'), glow = id('eg');
    var blue = opts.blue;
    var skin = opts.skin || '#e8b896', irisCol = opts.iris || '#6b4a2e';
    var top = opts.ptosis ? 36 + opts.ptosis * 30 : 30;
    var aperture = 'M22,70 C55,' + (top - 4) + ' 185,' + (top - 4) + ' 218,70 C185,112 55,112 22,70 Z';
    var defs = '<defs><clipPath id="' + ap + '"><path d="' + aperture + '"/></clipPath>' +
      '<filter id="' + bl + '" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.5"/></filter>' +
      '<filter id="' + glow + '" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.2"/></filter>' +
      '<radialGradient id="' + inj + '" cx="' + (cx / 240) + '" cy="' + (cy / 140) + '" r="0.55">';
    if (opts.injection === 'ciliary') {
      defs += '<stop offset="0.2" stop-color="#c2202a" stop-opacity="0.95"/><stop offset="0.33" stop-color="#d43a3a" stop-opacity="0.5"/><stop offset="0.5" stop-color="#e05a5a" stop-opacity="0"/>';
    } else if (opts.injection === 'violaceous') {
      defs += '<stop offset="0.2" stop-color="#7d2a5a" stop-opacity="0.7"/><stop offset="0.6" stop-color="#8e2f5c" stop-opacity="0.55"/><stop offset="1" stop-color="#8e2f5c" stop-opacity="0.4"/>';
    } else {
      defs += '<stop offset="0.2" stop-color="#e05a5a" stop-opacity="0"/><stop offset="0.55" stop-color="#df4a4a" stop-opacity="0.35"/><stop offset="1" stop-color="#cf2a2a" stop-opacity="0.75"/>';
    }
    defs += '</radialGradient>' +
      '<radialGradient id="' + fl + '"><stop offset="0" stop-color="#b6ff3c"/><stop offset="1" stop-color="#58d61f"/></radialGradient></defs>';
    var o = '';
    // skin and lids
    o += '<rect width="240" height="140" fill="' + (blue ? '#1b2a6b' : skin) + '"/>';
    o += '<path d="M14,64 C60,' + (top - 22) + ' 180,' + (top - 22) + ' 226,64" stroke="' + (blue ? '#101a48' : '#c98f6c') + '" stroke-width="2.5" fill="none" opacity="0.7"/>';
    if (opts.lidSwelling) o += '<path d="M12,66 C60,10 180,10 228,66 C180,40 60,40 12,66 Z" fill="#d9846a" opacity="0.75"/>';
    o += '<g clip-path="url(#' + ap + ')">';
    o += '<rect width="240" height="140" fill="' + (blue ? '#24357e' : '#f7f4ef') + '"/>';
    if (!blue && opts.injection && opts.injection !== 'sectoral') {
      o += '<rect width="240" height="140" fill="url(#' + inj + ')"/>';
    }
    // conjunctival vessels
    if (!blue && (opts.injection === 'diffuse' || opts.injection === 'ciliary' || opts.injection === 'violaceous')) {
      var rr = rng(opts.seed || 3), vs = '';
      for (var i = 0; i < 26; i += 1) {
        var a = rr() * Math.PI * 2, r1 = opts.injection === 'ciliary' ? ir + 3 : ir + 18 + rr() * 8, r2 = opts.injection === 'ciliary' ? ir + 14 + rr() * 10 : ir + 60;
        var x1 = cx + Math.cos(a) * r1, y1 = cy + Math.sin(a) * r1 * 0.9, x2 = cx + Math.cos(a) * r2, y2 = cy + Math.sin(a) * r2 * 0.9;
        vs += '<path d="M' + x1.toFixed(1) + ',' + y1.toFixed(1) + ' Q' + ((x1 + x2) / 2 + (rr() - 0.5) * 14).toFixed(1) + ',' + ((y1 + y2) / 2 + (rr() - 0.5) * 14).toFixed(1) + ' ' +
          x2.toFixed(1) + ',' + y2.toFixed(1) + '" stroke="' + (opts.injection === 'violaceous' ? '#5e1640' : '#b0141c') + '" stroke-width="' + (0.6 + rr() * 0.9).toFixed(2) + '" fill="none" opacity="0.85"/>';
      }
      o += vs;
    }
    if (!blue && opts.injection === 'sectoral') {
      var sx = cx - 58;
      o += '<ellipse cx="' + sx + '" cy="' + cy + '" rx="24" ry="20" fill="#d63a3a" opacity="0.45" filter="url(#' + bl + ')"/>';
      for (var j = 0; j < 9; j += 1) {
        var yy = cy - 16 + j * 4;
        o += '<path d="M' + (cx - ir - 2) + ',' + (cy + (yy - cy) * 0.4).toFixed(1) + ' L' + (sx - 26) + ',' + yy.toFixed(1) + '" stroke="#b0141c" stroke-width="1.1"/>';
      }
    }
    if (opts.nodule) o += '<ellipse cx="' + (cx + 52) + '" cy="' + (cy - 6) + '" rx="10" ry="8" fill="#7a1e4a" opacity="0.8" filter="url(#' + glow + ')"/>';
    if (!blue && opts.subconj) {
      o += '<path d="M' + (cx + ir + 6) + ',' + (cy - 26) + ' C' + (cx + 60) + ',' + (cy - 34) + ' ' + (cx + 96) + ',' + (cy - 16) + ' ' + (cx + 92) + ',' + (cy + 8) +
        ' C' + (cx + 88) + ',' + (cy + 30) + ' ' + (cx + 50) + ',' + (cy + 34) + ' ' + (cx + ir + 4) + ',' + (cy + 22) + ' C' + (cx + ir + 10) + ',' + cy + ' ' + (cx + ir + 2) + ',' + (cy - 12) + ' ' + (cx + ir + 6) + ',' + (cy - 26) + ' Z" fill="#c8101a"/>';
    }
    if (opts.chemosis) o += '<ellipse cx="' + cx + '" cy="' + (cy + 30) + '" rx="80" ry="18" fill="#f6d8c8" opacity="0.7" filter="url(#' + glow + ')"/>';
    // iris
    o += '<circle cx="' + cx + '" cy="' + cy + '" r="' + ir + '" fill="' + (blue ? '#16205a' : irisCol) + '"/>';
    if (!blue) {
      for (var k = 0; k < 36; k += 1) {
        var ang = k / 36 * Math.PI * 2;
        o += '<line x1="' + (cx + Math.cos(ang) * (pr + 2)).toFixed(1) + '" y1="' + (cy + Math.sin(ang) * (pr + 2)).toFixed(1) + '" x2="' + (cx + Math.cos(ang) * (ir - 2)).toFixed(1) +
          '" y2="' + (cy + Math.sin(ang) * (ir - 2)).toFixed(1) + '" stroke="#000" stroke-opacity="0.18" stroke-width="1"/>';
      }
      o += '<circle cx="' + cx + '" cy="' + cy + '" r="' + ir + '" fill="none" stroke="#2a1a10" stroke-opacity="0.5" stroke-width="1.5"/>';
    }
    // pupil
    if (opts.pupilShape === 'irregular') {
      o += '<path d="M' + (cx - pr) + ',' + cy + ' q2,-' + (pr * 0.9) + ' ' + pr + ',-' + pr + ' q4,3 6,1 q3,5 ' + (pr - 6) + ',' + (pr - 1) + ' q-1,' + pr + ' -' + pr + ',' + pr + ' q-4,-2 -5,1 q-5,-3 -' + (pr - 5) + ',-' + pr + ' z" fill="#050505"/>';
    } else if (opts.pupilShape === 'oval') {
      o += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + pr + '" ry="' + (pr * 0.82) + '" fill="#050505"/>';
    } else {
      o += '<circle cx="' + cx + '" cy="' + cy + '" r="' + pr + '" fill="#050505"/>';
    }
    // anterior chamber contents
    if (opts.hypopyon) o += '<path d="M' + (cx - 22) + ',' + (cy + 19) + ' L' + (cx + 22) + ',' + (cy + 19) + ' A29,29 0 0 1 ' + (cx - 22) + ',' + (cy + 19) + ' Z" fill="#fbf7e8"/>';
    if (opts.hyphaema) o += '<path d="M' + (cx - 24) + ',' + (cy + 16) + ' L' + (cx + 24) + ',' + (cy + 16) + ' A29,29 0 0 1 ' + (cx - 24) + ',' + (cy + 16) + ' Z" fill="#9e0d12"/>';
    // corneal haze / infiltrate
    if (opts.haze) o += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (ir + 2) + '" fill="#dfe7ea" opacity="' + (opts.haze === true ? 0.42 : opts.haze) + '"/>';
    if (opts.infiltrate) {
      o += '<circle cx="' + (cx + 6) + '" cy="' + (cy + 4) + '" r="10" fill="#f2f2ea" opacity="0.55" filter="url(#' + glow + ')"/>';
      o += '<circle cx="' + (cx + 6) + '" cy="' + (cy + 4) + '" r="5.5" fill="#fbfbf5"/>';
    }
    // fluorescein patterns (seen in cobalt blue light)
    if (blue) {
      if (opts.stain === 'abrasion') o += '<path d="M' + (cx - 14) + ',' + (cy - 10) + ' l16,-5 l9,8 l-3,10 l-14,3 l-9,-6 z" fill="url(#' + fl + ')" opacity="0.95" filter="url(#' + glow + ')"/>';
      if (opts.stain === 'dendrite') {
        var dpath = 'M' + (cx - 16) + ',' + (cy + 6) + ' l8,-4 l6,-8 l8,2 l6,-6 M' + (cx - 2) + ',' + (cy - 6) + ' l2,10 l7,6 M' + (cx - 8) + ',' + (cy + 2) + ' l-3,9';
        o += '<path d="' + dpath + '" stroke="url(#' + fl + ')" stroke-width="2.6" fill="none" stroke-linecap="round" filter="url(#' + glow + ')"/>';
        [[cx - 16, cy + 6], [cx + 12, cy - 16], [cx + 7, cy + 10], [cx - 11, cy + 11]].forEach(function (p) {
          o += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.3" fill="#b6ff3c"/>';
        });
      }
      if (opts.stain === 'punctate') {
        var pr2 = rng(11);
        for (var m = 0; m < 45; m += 1) {
          var pa = pr2() * Math.PI * 2, pd = Math.sqrt(pr2()) * 24;
          o += '<circle cx="' + (cx + Math.cos(pa) * pd).toFixed(1) + '" cy="' + (cy + 6 + Math.sin(pa) * pd * 0.7).toFixed(1) + '" r="0.9" fill="#b6ff3c"/>';
        }
      }
      if (opts.stain === 'ulcer') o += '<circle cx="' + (cx + 6) + '" cy="' + (cy + 4) + '" r="7" fill="url(#' + fl + ')" filter="url(#' + glow + ')"/>';
      if (opts.stain === 'seidel') {
        o += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (ir + 1) + '" fill="#7be03a" opacity="0.55"/>';
        o += '<path d="M' + (cx + 4) + ',' + (cy - 6) + ' q4,12 0,22 q-3,8 1,16" stroke="#0c1a5a" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.95"/>';
        o += '<path d="M' + (cx + 4) + ',' + (cy - 6) + ' q4,12 0,22 q-3,8 1,16" stroke="#d6ff9a" stroke-width="1.2" fill="none" opacity="0.8"/>';
      }
    }
    // corneal light reflex
    o += '<ellipse cx="' + (cx + 9) + '" cy="' + (cy - 10) + '" rx="4" ry="3" fill="#fff" opacity="' + (blue ? 0.35 : 0.85) + '"/>';
    o += '</g>';
    // lid margin and lashes
    o += '<path d="' + aperture + '" fill="none" stroke="' + (blue ? '#0a1030' : '#7a4a35') + '" stroke-width="2"/>';
    for (var l = 0; l < 14; l += 1) {
      var t = 0.12 + l * 0.055, p0 = bez([22, 70], [55, top - 4], [185, top - 4], [218, 70], t);
      o += '<line x1="' + p0[0].toFixed(1) + '" y1="' + p0[1].toFixed(1) + '" x2="' + (p0[0] + (t - 0.5) * 10).toFixed(1) + '" y2="' + (p0[1] - 8).toFixed(1) + '" stroke="#2a1a12" stroke-width="1.2"/>';
    }
    if (opts.discharge) o += '<path d="M40,74 q12,8 30,10 q-14,4 -32,-4 z" fill="#e9d27a" stroke="#c9a845" stroke-width="0.6"/><circle cx="34" cy="70" r="5" fill="#e9d27a"/>';
    if (opts.vesicles) {
      var vr = rng(5);
      for (var v = 0; v < 22; v += 1) o += '<circle cx="' + (30 + vr() * 180).toFixed(1) + '" cy="' + (4 + vr() * 18).toFixed(1) + '" r="' + (1.8 + vr() * 1.8).toFixed(1) + '" fill="#f8e7c9" stroke="#c0392b" stroke-width="0.9"/>';
    }
    return svg(240, 140, defs + o, opts.label || 'Illustration of an eye');
  }

  // ---------- RAPD swinging torch (interactive) ----------
  function rapd(el) {
    var state = 'off', affected = 'L';
    function sizes() {
      // pupils of both eyes are always equal: the efferent pathway is intact
      if (state === 'R') return 4.5;
      if (state === 'L') return affected === 'L' ? 8 : 4.5;
      return 8.5;
    }
    function draw() {
      var p = sizes();
      var torchX = state === 'R' ? 70 : state === 'L' ? 230 : 150;
      var s = '<rect width="300" height="130" rx="10" fill="#1e293b"/>';
      [70, 230].forEach(function (x, i) {
        var lit = (i === 0 && state === 'R') || (i === 1 && state === 'L');
        s += '<path d="M' + (x - 52) + ',62 C' + (x - 30) + ',28 ' + (x + 30) + ',28 ' + (x + 52) + ',62 C' + (x + 30) + ',94 ' + (x - 30) + ',94 ' + (x - 52) + ',62 Z" fill="#f7f4ef"/>';
        s += '<circle cx="' + x + '" cy="62" r="20" fill="#5a7a9a"/>';
        s += '<circle cx="' + x + '" cy="62" r="' + (p * 1.6).toFixed(1) + '" fill="#050505" style="transition:r .6s ease"/>';
        if (lit) s += '<circle cx="' + x + '" cy="62" r="26" fill="#fff6b0" opacity="0.28"/>';
        s += '<text x="' + x + '" y="120" text-anchor="middle" font-size="11" fill="#cbd5e1" font-family="Inter,sans-serif">' +
          (i === 0 ? "Patient's right eye" : "Patient's left eye") + '</text>';
      });
      if (state !== 'off') s += '<g transform="translate(' + torchX + ',14)"><rect x="-6" y="-10" width="12" height="16" rx="2" fill="#facc15"/><path d="M-8,6 L8,6 L4,14 L-4,14 Z" fill="#fde68a"/></g>';
      return svg(300, 130, s, 'Swinging light test: ' + (state === 'R' ? 'light on the right eye, both pupils constrict' : state === 'L' ? 'light on the left eye, both pupils dilate' : 'torch off'));
    }
    var msgs = {
      off: 'Dim the room. Both pupils are equal and fairly large. Ask the patient to look at a distant target.',
      R: '<strong>Light on the right (normal) eye:</strong> both pupils constrict, because the right optic nerve carries the signal and both third nerves respond.',
      L: '<strong>Swing to the left eye:</strong> both pupils <em>dilate</em> even though light is shining on the left eye. The left optic nerve (or retina) passes on a weaker signal. This is a <strong>left RAPD</strong>.'
    };
    el.innerHTML = '<div class="rapd-art"></div><div class="flex flex-wrap gap-2 mt-2 no-print">' +
      '<button type="button" data-s="R" class="px-3 py-1.5 rounded-full bg-nhs-blue text-white text-xs font-semibold">Light on right eye</button>' +
      '<button type="button" data-s="L" class="px-3 py-1.5 rounded-full bg-nhs-blue text-white text-xs font-semibold">Light on left eye</button>' +
      '<button type="button" data-s="swing" class="px-3 py-1.5 rounded-full bg-slate-700 text-white text-xs font-semibold">Swing for me</button>' +
      '<button type="button" data-s="off" class="px-3 py-1.5 rounded-full bg-gray-200 text-slate-800 text-xs font-semibold">Torch off</button></div>' +
      '<p class="rapd-msg text-xs md:text-sm text-gray-700 mt-2" aria-live="polite"></p>';
    var timer = null;
    function set(s) { state = s; el.querySelector('.rapd-art').innerHTML = draw(); el.querySelector('.rapd-msg').innerHTML = msgs[s]; }
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      clearInterval(timer);
      if (b.dataset.s === 'swing') {
        var n = 0; set('R');
        timer = setInterval(function () { n += 1; set(n % 2 ? 'L' : 'R'); if (n > 6) clearInterval(timer); }, 1600);
      } else set(b.dataset.s);
    });
    set('off');
  }

  // ---------- VISUAL FIELD DEFECTS ----------
  // Each eye's field is drawn as the patient sees it: left eye's field on the left.
  function fields(opts) {
    var t = opts.type || 'normal', s = '', cl = id('vf');
    s += '<defs><clipPath id="' + cl + 'a"><circle cx="55" cy="55" r="44"/></clipPath><clipPath id="' + cl + 'b"><circle cx="165" cy="55" r="44"/></clipPath></defs>';
    function eyeField(cx, which, clipId) {
      var g = '<circle cx="' + cx + '" cy="55" r="44" fill="#f1f5f9" stroke="#334155" stroke-width="1.5"/>';
      g += '<g clip-path="url(#' + clipId + ')" fill="#1e293b">';
      var L = which === 'L';
      if (t === 'total-right' && !L) g += '<rect x="' + (cx - 44) + '" y="11" width="88" height="88"/>';
      if (t === 'inferior-altitudinal-right' && !L) g += '<rect x="' + (cx - 44) + '" y="55" width="88" height="44"/>';
      if (t === 'central-right' && !L) g += '<circle cx="' + cx + '" cy="55" r="12"/>';
      if (t === 'bitemporal') g += L ? '<rect x="' + (cx - 44) + '" y="11" width="44" height="88"/>' : '<rect x="' + cx + '" y="11" width="44" height="88"/>';
      if (t === 'homonymous-right') g += '<rect x="' + cx + '" y="11" width="44" height="88"/>';
      if (t === 'quadrant-right-superior') g += '<rect x="' + cx + '" y="11" width="44" height="44"/>';
      if (t === 'curtain-right' && !L) g += '<path d="M' + (cx - 44) + ',11 L' + (cx + 44) + ',11 L' + (cx + 44) + ',34 C' + (cx + 10) + ',40 ' + (cx - 20) + ',30 ' + (cx - 44) + ',46 Z"/>';
      g += '</g>';
      g += '<line x1="' + cx + '" y1="13" x2="' + cx + '" y2="97" stroke="#94a3b8" stroke-width="0.6" stroke-dasharray="2 2"/>';
      g += '<line x1="' + (cx - 42) + '" y1="55" x2="' + (cx + 42) + '" y2="55" stroke="#94a3b8" stroke-width="0.6" stroke-dasharray="2 2"/>';
      g += '<text x="' + cx + '" y="112" text-anchor="middle" font-size="10" fill="#475569" font-family="Inter,sans-serif">' + (L ? 'Left eye' : 'Right eye') + '</text>';
      return g;
    }
    s += eyeField(55, 'L', cl + 'a') + eyeField(165, 'R', cl + 'b');
    return svg(220, 118, s, opts.label || 'Visual field diagram');
  }

  // ---------- EYE MOVEMENT PALSIES (primary position and the gaze that shows the problem) ----------
  function palsy(opts) {
    var t = opts.type;
    function face(x, rEye, lEye, caption) {
      var s = '<g transform="translate(' + x + ',0)">';
      s += '<rect x="0" y="0" width="150" height="70" rx="10" fill="#f1e2d3"/>';
      [[42, rEye], [108, lEye]].forEach(function (e) {
        var c = e[0], o = e[1];
        var top = o.ptosis ? 30 : 24;
        s += '<path d="M' + (c - 24) + ',34 C' + (c - 12) + ',' + top + ' ' + (c + 12) + ',' + top + ' ' + (c + 24) + ',34 C' + (c + 12) + ',46 ' + (c - 12) + ',46 ' + (c - 24) + ',34 Z" fill="#fff" stroke="#7a4a35" stroke-width="1.2"/>';
        s += '<clipPath id="' + (o.cid = id('pc')) + '"><path d="M' + (c - 24) + ',34 C' + (c - 12) + ',' + top + ' ' + (c + 12) + ',' + top + ' ' + (c + 24) + ',34 C' + (c + 12) + ',46 ' + (c - 12) + ',46 ' + (c - 24) + ',34 Z"/></clipPath>';
        s += '<g clip-path="url(#' + o.cid + ')"><circle cx="' + (c + (o.dx || 0)) + '" cy="' + (35 + (o.dy || 0)) + '" r="9" fill="#5a7a9a"/>' +
          '<circle cx="' + (c + (o.dx || 0)) + '" cy="' + (35 + (o.dy || 0)) + '" r="' + (o.pupil || 3) + '" fill="#050505"/></g>';
        if (o.ptosis) s += '<path d="M' + (c - 24) + ',34 C' + (c - 12) + ',22 ' + (c + 12) + ',22 ' + (c + 24) + ',34 C' + (c + 12) + ',' + (34 + o.ptosis) + ' ' + (c - 12) + ',' + (34 + o.ptosis) + ' ' + (c - 24) + ',34 Z" fill="#e3c2a6" stroke="#7a4a35" stroke-width="1"/>';
      });
      caption.split('|').forEach(function (line, i) {
        s += '<text x="75" y="' + (82 + i * 11) + '" text-anchor="middle" font-size="9.5" fill="#334155" font-family="Inter,sans-serif">' + line + '</text>';
      });
      s += '</g>';
      return s;
    }
    var a = '', b = '';
    // patient's right eye is on the viewer's left
    if (t === 'third') {
      a = face(0, { dx: -9, dy: 4, pupil: 6.5, ptosis: 8 }, { dx: 0 }, 'Looking ahead:|right eye down and out');
      b = face(160, { dx: -9, dy: 4, pupil: 6.5, ptosis: 8 }, { dx: 8 }, 'Looking to their left:|right eye cannot turn in');
    } else if (t === 'sixth') {
      a = face(0, { dx: 3 }, { dx: 0 }, 'Looking ahead:|right eye turned slightly in');
      b = face(160, { dx: -1 }, { dx: -9 }, 'Looking to their right:|right eye cannot turn out');
    } else if (t === 'fourth') {
      a = face(0, { dy: -3 }, { dy: 0 }, 'Looking ahead:|right eye sits higher');
      b = face(160, { dx: 8, dy: 0 }, { dx: 8, dy: 4 }, 'Worse looking down|and to their left');
    } else if (t === 'horner') {
      a = face(0, { pupil: 2, ptosis: 3 }, { pupil: 3.5 }, 'Right: mild ptosis,|small pupil');
      b = face(160, { pupil: 3, ptosis: 3 }, { pupil: 6 }, 'In dim light the|difference is greater');
    }
    return svg(310, 106, a + b, opts.label || 'Eye movement illustration');
  }

  // ---------- CROSS-SECTION OF THE EYE (anatomy) ----------
  function anatomy() {
    var s = '<rect x="-50" width="400" height="200" fill="#fff"/>';
    s += '<circle cx="170" cy="100" r="78" fill="#fde8d8" stroke="#e7a27a" stroke-width="5"/>'; // sclera
    s += '<circle cx="170" cy="100" r="73" fill="none" stroke="#7a3a2a" stroke-width="3"/>'; // choroid
    s += '<circle cx="170" cy="100" r="70" fill="#fffaf2" stroke="#e8574a" stroke-width="2"/>'; // retina
    s += '<path d="M96,62 C78,80 78,120 96,138" fill="#e6f4ff" stroke="#6aa5d8" stroke-width="2.5"/>'; // cornea
    s += '<path d="M97,66 L97,88 M97,112 L97,134" stroke="#4b6b8a" stroke-width="5"/>'; // iris
    s += '<ellipse cx="112" cy="100" rx="11" ry="27" fill="#fff6c9" stroke="#caa94a" stroke-width="1.5"/>'; // lens
    s += '<path d="M100,64 l12,10 M100,136 l12,-10" stroke="#a0522d" stroke-width="4"/>'; // ciliary body
    s += '<path d="M246,92 L300,86 L300,114 L246,108 Z" fill="#f3d27a" stroke="#c9a845"/>'; // optic nerve
    s += '<circle cx="241" cy="100" r="5" fill="#f2b48a"/>'; // disc
    s += '<circle cx="236" cy="118" r="3" fill="#8f3320"/>'; // macula
    function lab(x1, y1, x2, y2, t, anchor) {
      return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="#64748b" stroke-width="0.8"/>' +
        '<text x="' + (x2 + (anchor === 'end' ? -3 : 3)) + '" y="' + (y2 + 3) + '" font-size="9.5" fill="#0f172a" text-anchor="' + (anchor || 'start') + '" font-family="Inter,sans-serif">' + t + '</text>';
    }
    s += lab(84, 80, 40, 40, 'Cornea', 'end');
    s += lab(90, 100, 40, 100, 'Anterior chamber', 'end');
    s += lab(97, 76, 60, 22, 'Iris', 'end');
    s += lab(112, 120, 60, 170, 'Lens', 'end');
    s += lab(106, 132, 100, 188, 'Ciliary body', 'end');
    s += lab(170, 100, 170, 100, '', 'start');
    s += '<text x="170" y="104" font-size="10" fill="#94a3b8" text-anchor="middle" font-family="Inter,sans-serif">Vitreous</text>';
    s += lab(205, 40, 232, 14, 'Retina', 'start');
    s += lab(222, 160, 250, 186, 'Choroid and sclera', 'start');
    s += lab(236, 118, 268, 150, 'Macula', 'start');
    s += lab(241, 98, 262, 66, 'Optic disc', 'start');
    s += lab(290, 100, 300, 128, 'Optic nerve', 'start');
    return svg(320, 200, s, 'Cross-section of the eye, labelled').replace('viewBox="0 0 320 200"', 'viewBox="-50 0 400 200"');
  }

  // ---------- OBLIQUE TORCH TEST (anterior chamber depth) ----------
  function torch(opts) {
    function panel(x, shallow, caption) {
      var s = '<g transform="translate(' + x + ',0)"><rect width="150" height="130" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>';
      s += '<ellipse cx="75" cy="60" rx="50" ry="34" fill="#fff" stroke="#94a3b8"/>';
      s += '<circle cx="75" cy="60" r="26" fill="' + (shallow ? '#6b4a2e' : '#6b4a2e') + '"/>';
      s += '<circle cx="75" cy="60" r="7" fill="#050505"/>';
      if (shallow) s += '<path d="M75,34 A26,26 0 0 0 75,86 A12,26 0 0 1 75,34 Z" fill="#2a1a10" opacity="0.75"/>';
      else s += '<path d="M75,34 A26,26 0 0 0 75,86 A12,26 0 0 1 75,34 Z" fill="#fff6b0" opacity="0.25"/>';
      s += '<path d="M150,60 L112,60" stroke="#facc15" stroke-width="3" marker-end="url(#ar)"/>';
      s += '<rect x="134" y="52" width="14" height="16" rx="2" fill="#facc15"/>';
      s += '<text x="75" y="112" text-anchor="middle" font-size="10" fill="#0f172a" font-family="Inter,sans-serif" font-weight="600">' + caption + '</text>';
      s += '<text x="75" y="124" text-anchor="middle" font-size="8.5" fill="#475569" font-family="Inter,sans-serif">' + (shallow ? 'Nasal iris shadowed: narrow angle?' : 'Whole iris lit') + '</text>';
      return s + '</g>';
    }
    var d = '<defs><marker id="ar" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#facc15"/></marker></defs>';
    return svg(310, 130, d + panel(0, false, 'Deep anterior chamber') + panel(160, true, 'Shallow anterior chamber'), 'Oblique torch test for anterior chamber depth');
  }

  // ---------- FUNDOSCOPY TECHNIQUE (from above) ----------
  function technique() {
    var s = '<rect width="350" height="236" fill="#f8fafc"/>';
    s += '<text x="175" y="14" text-anchor="middle" font-size="10" fill="#334155" font-family="Inter,sans-serif">Patient, looking at a distant target over your shoulder</text>';
    s += '<g transform="translate(0,14)">';
    // patient (top, facing down the page), examiner (bottom, facing up), seen from above.
    // Patient's right eye is on the viewer's left; the examiner stands to the patient's right (temporal) side.
    s += '<ellipse cx="160" cy="45" rx="42" ry="34" fill="#e8b896" stroke="#9a6a4f"/>';
    s += '<path d="M152,78 L160,90 L168,78" fill="#e8b896" stroke="#9a6a4f"/>';
    s += '<circle cx="142" cy="66" r="6" fill="#fff" stroke="#333"/><circle cx="178" cy="66" r="6" fill="#fff" stroke="#333"/>';
    s += '<text x="112" y="62" text-anchor="end" font-size="9" fill="#0f172a" font-family="Inter,sans-serif">Patient\'s</text>';
    s += '<text x="112" y="73" text-anchor="end" font-size="9" fill="#0f172a" font-family="Inter,sans-serif">right eye</text>';
    s += '<ellipse cx="104" cy="170" rx="40" ry="30" fill="#c9a27e" stroke="#7a5a3f"/>';
    s += '<circle cx="88" cy="150" r="5" fill="#fff" stroke="#333"/><circle cx="122" cy="150" r="5" fill="#fff" stroke="#333"/>';
    // line of sight from the patient's temporal side, about 15 degrees
    s += '<line x1="142" y1="66" x2="124" y2="140" stroke="#0891b2" stroke-width="2" stroke-dasharray="4 3"/>';
    s += '<line x1="142" y1="66" x2="142" y2="150" stroke="#94a3b8" stroke-width="1" stroke-dasharray="2 3"/>';
    s += '<path d="M142,112 A46,46 0 0 1 131,111" fill="none" stroke="#0891b2"/>';
    s += '<text x="127" y="114" text-anchor="end" font-size="9" fill="#0891b2" font-family="Inter,sans-serif">≈15°</text>';
    s += '<rect x="120" y="128" width="12" height="18" rx="3" fill="#334155" transform="rotate(-14 126 137)"/>';
    s += '<text x="200" y="112" font-size="9" fill="#0f172a" font-family="Inter,sans-serif">Start at arm\'s length for the</text>';
    s += '<text x="200" y="124" font-size="9" fill="#0f172a" font-family="Inter,sans-serif">red reflex, then move in</text>';
    s += '<text x="200" y="136" font-size="9" fill="#0f172a" font-family="Inter,sans-serif">along the blue line until</text>';
    s += '<text x="200" y="148" font-size="9" fill="#0f172a" font-family="Inter,sans-serif">you are very close</text>';
    s += '</g>';
    s += '<text x="175" y="230" text-anchor="middle" font-size="10" fill="#334155" font-family="Inter,sans-serif">You, using your right eye and right hand</text>';
    return svg(350, 236, s, 'Direct ophthalmoscopy technique seen from above');
  }

  // ---------- OPHTHALMOSCOPE head ----------
  function scope() {
    var s = '<rect width="360" height="160" fill="#fff"/>';
    s += '<rect x="20" y="20" width="110" height="120" rx="20" fill="#334155"/>';
    s += '<circle cx="75" cy="58" r="14" fill="#0f172a" stroke="#94a3b8" stroke-width="2"/><circle cx="75" cy="58" r="5" fill="#38bdf8"/>';
    s += '<circle cx="75" cy="108" r="22" fill="#1e293b" stroke="#64748b" stroke-width="3"/>';
    s += '<text x="75" y="105" text-anchor="middle" font-size="9" fill="#4ade80" font-family="Inter,sans-serif">+</text>';
    s += '<text x="75" y="117" text-anchor="middle" font-size="9" fill="#f87171" font-family="Inter,sans-serif">−</text>';
    s += '<rect x="128" y="45" width="10" height="26" rx="3" fill="#64748b"/>';
    function lab(x1, y1, x2, y2, t, t2) {
      return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="#64748b" stroke-width="0.8"/>' +
        '<text x="' + (x2 + 4) + '" y="' + (y2 + 3) + '" font-size="10" fill="#0f172a" font-family="Inter,sans-serif" font-weight="600">' + t + '</text>' +
        (t2 ? '<text x="' + (x2 + 4) + '" y="' + (y2 + 15) + '" font-size="9" fill="#475569" font-family="Inter,sans-serif">' + t2 + '</text>' : '');
    }
    s += lab(89, 58, 160, 30, 'Viewing window', 'Hold it against your own eye');
    s += lab(97, 108, 160, 76, 'Lens wheel (dioptres)', 'Black/green + and red − numbers');
    s += lab(138, 58, 160, 120, 'Aperture and filter selector', 'Large round, small round, red-free (green)');
    return svg(360, 160, s, 'Parts of a direct ophthalmoscope');
  }

  // ---------- FACE: herpes zoster ophthalmicus ----------
  function hzo() {
    var s = '<rect width="300" height="200" fill="#f8fafc"/>';
    s += '<ellipse cx="110" cy="105" rx="62" ry="80" fill="#e8b896" stroke="#9a6a4f"/>';
    s += '<path d="M110,25 L110,185" stroke="#9a6a4f" stroke-dasharray="3 3" stroke-width="0.8"/>';
    s += '<ellipse cx="86" cy="96" rx="13" ry="6" fill="#fff" stroke="#7a4a35"/><circle cx="86" cy="96" r="4" fill="#5a3a20"/>';
    s += '<ellipse cx="134" cy="96" rx="13" ry="6" fill="#fff" stroke="#7a4a35"/><circle cx="134" cy="96" r="4" fill="#5a3a20"/>';
    s += '<path d="M110,100 L102,132 L118,132 Z" fill="#dca787" stroke="#9a6a4f"/>';
    s += '<path d="M94,152 q16,8 32,0" stroke="#9a5a4a" stroke-width="2" fill="none"/>';
    s += '<path d="M110,30 C90,34 70,50 66,82 L78,90 C86,84 100,82 110,86 Z" fill="#d9846a" opacity="0.55"/>';
    var r = rng(9);
    for (var i = 0; i < 28; i += 1) {
      var x = 72 + r() * 36, y = 36 + r() * 50;
      if (x > 108) continue;
      s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (2 + r() * 1.6).toFixed(1) + '" fill="#f8e7c9" stroke="#c0392b" stroke-width="0.9"/>';
    }
    [[108, 128], [104, 131]].forEach(function (p) { s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.4" fill="#f8e7c9" stroke="#c0392b" stroke-width="1"/>'; });
    s += '<line x1="108" y1="130" x2="160" y2="150" stroke="#0f172a" stroke-width="0.8"/><text x="162" y="148" font-size="9.5" fill="#0f172a" font-family="Inter,sans-serif" font-weight="600">Hutchinson\'s sign</text><text x="162" y="160" font-size="8.5" fill="#475569" font-family="Inter,sans-serif">tip or side of nose</text>';
    s += '<text x="178" y="40" font-size="9.5" fill="#0f172a" font-family="Inter,sans-serif" font-weight="600">Rash in the ophthalmic</text><text x="178" y="52" font-size="9.5" fill="#0f172a" font-family="Inter,sans-serif" font-weight="600">(V1) division, one side,</text><text x="178" y="64" font-size="9.5" fill="#0f172a" font-family="Inter,sans-serif" font-weight="600">not crossing the midline</text>';
    return svg(300, 200, s, 'Herpes zoster ophthalmicus with Hutchinson\'s sign, illustration');
  }

  // ---------- LID EVERSION steps ----------
  function eversion() {
    function step(x, n, body, cap) {
      return '<g transform="translate(' + x + ',0)"><rect width="96" height="96" rx="8" fill="#f8fafc" stroke="#e2e8f0"/>' + body +
        '<circle cx="12" cy="12" r="8" fill="#005EB8"/><text x="12" y="15.5" text-anchor="middle" font-size="9" fill="#fff" font-family="Inter,sans-serif" font-weight="700">' + n + '</text>' +
        '</g>';
    }
    var lid = '<path d="M14,44 C34,24 62,24 82,44 C62,60 34,60 14,44 Z" fill="#fff" stroke="#7a4a35"/><circle cx="48" cy="46" r="10" fill="#5a7a9a"/><circle cx="48" cy="46" r="4" fill="#000"/>';
    var s = step(0, 1, lid, 'Keep looking down');
    s += step(104, 2, lid + '<line x1="20" y1="22" x2="76" y2="22" stroke="#e5b65a" stroke-width="4" stroke-linecap="round"/>', 'Cotton bud on upper lid crease');
    s += step(208, 3, lid + '<path d="M40,34 l8,-14 l8,14" stroke="#2a1a12" stroke-width="2" fill="none"/>', 'Hold lashes, pull out and up');
    s += step(312, 4, '<path d="M14,44 C34,24 62,24 82,44 C62,60 34,60 14,44 Z" fill="#fff" stroke="#7a4a35"/><path d="M18,34 C34,14 62,14 78,34 L78,40 C62,30 34,30 18,40 Z" fill="#f1a39a" stroke="#c0392b"/><circle cx="52" cy="28" r="2" fill="#222"/>', 'Fold over the bud: look for FB');
    return svg(408, 96, s, 'Everting the upper eyelid in four steps');
  }

  // ---------- render ----------
  var renderers = { fundus: fundus, eye: eye, fields: fields, palsy: palsy, anatomy: anatomy, torch: torch, technique: technique, scope: scope, hzo: hzo, eversion: eversion };
  function renderAll(root) {
    (root || document).querySelectorAll('[data-art]').forEach(function (el) {
      var kind = el.getAttribute('data-art'), opts = {};
      try { opts = JSON.parse(el.getAttribute('data-opts') || '{}'); } catch (e) { opts = {}; }
      if (kind === 'rapd') { rapd(el); return; }
      if (renderers[kind]) el.innerHTML = renderers[kind](opts);
    });
  }
  window.EyeArt = { renderAll: renderAll, fundus: fundus, eye: eye };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { renderAll(); });
  else renderAll();
})();
