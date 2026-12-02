/* ============================================================
   CT・MRI画像の見方 — imaging.js
   ① 白黒比較ビューア（SVGで描いた脳・胸の横断像）
   ② 断面ガイド（横断／冠状／矢状と R/L）
   ③ 読影ミニクイズ（12問・その場でSVGを描画）
   ============================================================ */
(function () {
  'use strict';

  var MODE_LABEL = { ct: 'CT', t1: 'MRI（T1強調）', t2: 'MRI（T2強調）' };

  /* ---------- 白黒の色（SVGのfill） ---------- */
  var PALETTE = {
    ct: { fat: '#8a8a8a', bone: '#ffffff', brain: '#9c9c9c', csf: '#3c3c3c',
          air: '#0d0d0d', blood: '#e3e3e3', heart: '#a9a9a9', fluid: '#4a4a4a',
          lung: '#0d0d0d' },
    t1: { fat: '#f4f4f4', bone: '#1c1c1c', brain: '#b6b6b6', csf: '#252525',
          air: '#101010', blood: '#8f8f8f', heart: '#9c9c9c', fluid: '#2b2b2b',
          lung: '#101010' },
    t2: { fat: '#dedede', bone: '#1c1c1c', brain: '#9a9a9a', csf: '#ffffff',
          air: '#101010', blood: '#2e2e2e', heart: '#8a8a8a', fluid: '#f2f2f2',
          lung: '#101010' }
  };

  /* ---------- 組織の名前・見え方・理由 ---------- */
  var TISSUE = {
    brain: {
      fat: {
        name: '皮下脂肪（頭の外側）',
        looks: { ct: '濃いめの灰色', t1: '白に近い明るい色', t2: '明るい灰色' },
        why: {
          ct: '脂肪はX線を少ししか吸わないので、CTでは黒っぽい灰色になります。',
          t1: '脂肪はT1で明るく（白く）写る代表。頭のまわりの白いリングが目印です。',
          t2: 'T2でも明るいですが、水ほど真っ白ではありません。'
        }
      },
      bone: {
        name: '頭蓋骨（骨）',
        looks: { ct: '真っ白', t1: '真っ黒', t2: '真っ黒' },
        why: {
          ct: '骨はX線をほとんど吸収するので、CTでは真っ白に写ります。',
          t1: '骨は水素（プロトン）をほとんど含まないので、MRIでは信号が出ず真っ黒。',
          t2: 'T2強調でも骨は真っ黒のままです。'
        }
      },
      brain: {
        name: '脳実質（脳そのもの）',
        looks: { ct: '灰色', t1: '灰色', t2: '灰色（まわりより暗い）' },
        why: {
          ct: 'やわらかい組織は水と骨の間くらいの吸収なので、CTでは中間の灰色。',
          t1: 'T1では灰色。脂肪より暗く、水よりは明るい色です。',
          t2: 'T2でも灰色。まわりの水が白く光るので、相対的に暗く見えます。'
        }
      },
      csf: {
        name: '脳室の水（脳脊髄液）',
        looks: { ct: '黒っぽい灰色', t1: '黒っぽい', t2: '真っ白' },
        why: {
          ct: '水はX線をあまり吸わないので、CTでは黒っぽく写ります。',
          t1: 'T1強調では水は暗い（黒っぽい）。だからT1では脳室が目立ちません。',
          t2: 'T2強調では水が白く光ります。これがT2のいちばん大きな目印です。'
        }
      },
      air: {
        name: '副鼻腔の空気',
        looks: { ct: '真っ黒', t1: '真っ黒', t2: '真っ黒' },
        why: {
          ct: '空気はX線をほとんど吸わないので、CTでは真っ黒。',
          t1: '空気はMRIでも信号が出ず真っ黒です。',
          t2: 'T2強調でも空気は真っ黒のまま。'
        }
      },
      blood: {
        name: '急性の出血（サンプル）',
        looks: { ct: 'まわりより白っぽい', t1: '脳とほぼ同じ明るさ', t2: '黒っぽく暗い' },
        why: {
          ct: 'できたばかりの血はタンパク質が濃く、CTではまわりより白っぽく見えます。',
          t1: 'T1では脳とほとんど同じ明るさで、目立たないことが多いです。',
          t2: 'T2では黒っぽく（暗く）見えます。時間がたつと明るく変わります。'
        }
      }
    },
    chest: {
      fat: {
        name: '皮下脂肪・縦隔の脂肪',
        looks: { ct: '濃いめの灰色', t1: '白に近い明るい色', t2: '明るい灰色' },
        why: {
          ct: '脂肪はX線を少ししか吸わないので、CTでは黒っぽい灰色。',
          t1: 'T1では脂肪が明るく光ります。体の輪郭が白く見えるのはこのため。',
          t2: 'T2でも明るいですが、水よりは白くありません。'
        }
      },
      bone: {
        name: '肋骨・背骨',
        looks: { ct: '真っ白', t1: '真っ黒', t2: '真っ黒' },
        why: {
          ct: '骨はX線をよく吸うので、CTでは真っ白。肋骨が白い点線のように見えます。',
          t1: '骨は水素がほとんどないので、MRIでは真っ黒。',
          t2: 'T2強調でも骨は黒いままです。'
        }
      },
      lung: {
        name: '肺の空気',
        looks: { ct: '真っ黒', t1: '真っ黒', t2: '真っ黒' },
        why: {
          ct: '肺は空気でいっぱい。空気はX線を吸わないので真っ黒です。',
          t1: '空気はMRIでも信号ゼロで真っ黒。',
          t2: 'T2強調でも肺は真っ黒のままです。'
        }
      },
      heart: {
        name: '心臓・大動脈',
        looks: { ct: '灰色', t1: '灰色', t2: '灰色' },
        why: {
          ct: '筋肉や血液は水に近い吸収なので、CTでは中間の灰色。',
          t1: 'T1では灰色。心臓は画面の右寄り（患者さんの左）にあります。',
          t2: 'T2では心臓の血の部分がやや明るく、筋肉は灰色。まわりの肺（黒）との境目で形がわかります。'
        }
      },
      fluid: {
        name: '胸水（肺のまわりの水）',
        looks: { ct: '黒っぽい灰色', t1: '黒っぽい', t2: '真っ白' },
        why: {
          ct: '水は空気よりX線を吸うので、CTでは空気（黒）より白い灰色。骨ほど白くはありません。',
          t1: 'T1では水は暗いので、胸水は目立ちにくいです。',
          t2: 'T2では水が白く光るので、胸水は白い三日月形として目立ちます。'
        }
      }
    }
  };

  var KIND_LABEL = { brain: '脳の輪切り（横断像）', chest: '胸の輪切り（横断像）' };

  /* ============================================================
     本物のCT・MRIに近い学習用画像（assets/imaging/）
     ============================================================ */
  var IMG_DIR = 'assets/imaging/';

  var IMAGES = {
    brain: {
      ct: { base: 'brain_ct.webp', sample: 'brain_ct_bleed.webp' },
      t1: { base: 'brain_t1.webp', sample: 'brain_t1_bleed.webp' },
      t2: { base: 'brain_t2.webp', sample: 'brain_t2_bleed.webp' }
    },
    chest: {
      ct: { base: 'chest_ct.webp', sample: 'chest_ct_effusion.webp' },
      t1: { base: 'chest_t1.webp', sample: 'chest_t1_effusion.webp' },
      t2: { base: 'chest_t2.webp', sample: 'chest_t2_effusion.webp' }
    }
  };

  /* 同じ断面・同じ構図で CT → T1 → T2 を作っているので、切りかえても位置がずれない */
  function same(pts) { return { ct: pts, t1: pts, t2: pts }; }

  /* タップ位置（画像の幅・高さに対する割合 0〜1）。画像ごとに白黒の出かたがちがうので CT と MRI で微調整 */
  var ANCHORS = {
    brain: {
      fat:   { ct: [[0.50, 0.070]], t1: [[0.50, 0.082]], t2: [[0.50, 0.082]] },
      bone:  { ct: [[0.22, 0.35]],  t1: [[0.24, 0.35]],  t2: [[0.24, 0.35]] },
      brain: same([[0.62, 0.50], [0.35, 0.55]]),
      csf:   same([[0.44, 0.35], [0.56, 0.40]]),
      air:   same([[0.50, 0.135]]),
      blood: same([[0.37, 0.48]])
    },
    chest: {
      fat:   { ct: [[0.13, 0.45]], t1: [[0.08, 0.45]], t2: [[0.08, 0.45]] },
      bone:  same([[0.20, 0.66], [0.50, 0.67]]),
      lung:  same([[0.28, 0.45], [0.70, 0.45]]),
      heart: same([[0.50, 0.40]]),
      fluid: same([[0.27, 0.70]])
    }
  };

  /* タップ領域の大きさ（1000×1000の座標で） */
  var HOT_R = { fat: 52, bone: 56, brain: 92, csf: 78, air: 64, blood: 86, lung: 104, heart: 84, fluid: 82 };

  function anchorsFor(kind, mode, t) {
    var a = ANCHORS[kind] && ANCHORS[kind][t];
    if (!a) return [];
    return a[mode] || a.ct || [];
  }

  function sampleOn(st) { return st.kind === 'brain' ? !!st.hemorrhage : !!st.effusion; }

  function srcFor(kind, mode, sample) {
    var set = IMAGES[kind][mode];
    return IMG_DIR + (sample ? set.sample : set.base);
  }

  /* ============================================================
     SVG: 断面ガイド
     ============================================================ */
  var G = {
    stroke: '#16705f', soft: '#e8f2ef', body: '#e2ece8', bodyStroke: '#9cc0b6',
    text: '#5c6663', red: '#b3261e', deep: '#0f5448'
  };

  function axialGuideSVG() {
    var s = '<svg class="slice-svg" viewBox="0 0 340 252" role="img" aria-label="横断像の向きとR・L">';
    s += '<rect width="340" height="252" fill="#f7faf9"/>';
    s += '<text x="70" y="18" text-anchor="middle" font-size="10" fill="' + G.text + '">体を正面から見た図</text>';
    s += '<circle cx="70" cy="52" r="17" fill="' + G.body + '" stroke="' + G.bodyStroke + '"/>';
    s += '<path d="M38 80 q32 -12 64 0 l0 78 q0 14 -14 14 l-36 0 q-14 0 -14 -14 z" fill="' + G.body + '" stroke="' + G.bodyStroke + '"/>';
    s += '<line x1="24" y1="106" x2="116" y2="106" stroke="' + G.red + '" stroke-width="2" stroke-dasharray="5 4"/>';
    s += '<text x="120" y="103" font-size="9" fill="' + G.red + '">切る位置</text>';
    s += '<path d="M70 232 v-22 m-5 8 l5 -8 5 8" fill="none" stroke="' + G.stroke + '" stroke-width="2"/>';
    s += '<text x="70" y="247" text-anchor="middle" font-size="9.5" fill="' + G.stroke + '">足側から見上げる</text>';

    s += '<ellipse cx="240" cy="116" rx="62" ry="50" fill="#ffffff" stroke="' + G.stroke + '" stroke-width="2"/>';
    s += '<ellipse cx="240" cy="116" rx="44" ry="34" fill="' + G.soft + '"/>';
    s += '<text x="188" y="121" font-size="14" font-weight="700" fill="' + G.deep + '">R</text>';
    s += '<text x="292" y="121" text-anchor="end" font-size="14" font-weight="700" fill="' + G.deep + '">L</text>';
    s += '<text x="240" y="196" text-anchor="middle" font-size="10.5" fill="' + G.text + '">画面の左＝患者の右</text>';
    s += '<text x="240" y="215" text-anchor="middle" font-size="10.5" fill="' + G.text + '">（足側から見上げた絵だから）</text>';
    s += '</svg>';
    return s;
  }

  function coronalGuideSVG() {
    var s = '<svg class="slice-svg" viewBox="0 0 340 252" role="img" aria-label="冠状断の向きとR・L">';
    s += '<rect width="340" height="252" fill="#f7faf9"/>';
    s += '<text x="70" y="18" text-anchor="middle" font-size="10" fill="' + G.text + '">体を正面から見た図</text>';
    s += '<circle cx="70" cy="54" r="17" fill="' + G.body + '" stroke="' + G.bodyStroke + '"/>';
    s += '<path d="M38 82 q32 -12 64 0 l0 76 q0 14 -14 14 l-36 0 q-14 0 -14 -14 z" fill="' + G.body + '" stroke="' + G.bodyStroke + '"/>';
    s += '<line x1="70" y1="36" x2="70" y2="196" stroke="' + G.red + '" stroke-width="2" stroke-dasharray="5 4"/>';
    s += '<text x="78" y="34" font-size="9" fill="' + G.red + '">前後に切る</text>';
    s += '<path d="M18 120 h20 m-7 -5 l7 5 -7 5" fill="none" stroke="' + G.stroke + '" stroke-width="2"/>';
    s += '<text x="70" y="216" text-anchor="middle" font-size="9.5" fill="' + G.stroke + '">正面から向かい合って見る</text>';

    s += '<circle cx="240" cy="66" r="27" fill="' + G.soft + '" stroke="' + G.stroke + '" stroke-width="2"/>';
    s += '<path d="M206 96 q34 -10 68 0 l12 66 q2 15 -13 15 l-66 0 q-15 0 -13 -15 z" fill="#ffffff" stroke="' + G.stroke + '" stroke-width="2"/>';
    s += '<text x="188" y="142" font-size="14" font-weight="700" fill="' + G.deep + '">R</text>';
    s += '<text x="292" y="142" text-anchor="end" font-size="14" font-weight="700" fill="' + G.deep + '">L</text>';
    s += '<text x="240" y="208" text-anchor="middle" font-size="10.5" fill="' + G.text + '">画面の左＝患者の右</text>';
    s += '<text x="240" y="226" text-anchor="middle" font-size="10.5" fill="' + G.text + '">（向かい合っているから）</text>';
    s += '</svg>';
    return s;
  }

  function sagittalGuideSVG() {
    var s = '<svg class="slice-svg" viewBox="0 0 340 252" role="img" aria-label="矢状断の向きと前・後">';
    s += '<rect width="340" height="252" fill="#f7faf9"/>';
    s += '<text x="70" y="18" text-anchor="middle" font-size="10" fill="' + G.text + '">体を横から見た図</text>';
    s += '<circle cx="78" cy="60" r="21" fill="' + G.body + '" stroke="' + G.bodyStroke + '"/>';
    s += '<path d="M56 45 l-12 15 12 5 z" fill="' + G.body + '" stroke="' + G.bodyStroke + '"/>';
    s += '<path d="M50 88 q28 -10 56 0 l0 72 q0 14 -14 14 l-28 0 q-14 0 -14 -14 z" fill="' + G.body + '" stroke="' + G.bodyStroke + '"/>';
    s += '<line x1="78" y1="40" x2="78" y2="198" stroke="' + G.red + '" stroke-width="2" stroke-dasharray="5 4"/>';
    s += '<text x="86" y="38" font-size="9" fill="' + G.red + '">左右に切る</text>';
    s += '<path d="M18 124 h20 m-7 -5 l7 5 -7 5" fill="none" stroke="' + G.stroke + '" stroke-width="2"/>';
    s += '<text x="70" y="218" text-anchor="middle" font-size="9.5" fill="' + G.stroke + '">横から見る</text>';

    s += '<circle cx="238" cy="64" r="25" fill="' + G.soft + '" stroke="' + G.stroke + '" stroke-width="2"/>';
    s += '<path d="M215 48 l-13 16 13 5 z" fill="' + G.soft + '" stroke="' + G.stroke + '" stroke-width="2"/>';
    s += '<path d="M214 94 q26 -10 50 0 l8 66 q1 14 -13 14 l-40 0 q-14 0 -13 -14 z" fill="#ffffff" stroke="' + G.stroke + '" stroke-width="2"/>';
    s += '<text x="186" y="150" font-size="11" font-weight="700" fill="' + G.deep + '">前</text>';
    s += '<text x="296" y="150" text-anchor="end" font-size="11" font-weight="700" fill="' + G.deep + '">後</text>';
    s += '<text x="240" y="208" text-anchor="middle" font-size="10.5" fill="' + G.text + '">顔が左・背中が右</text>';
    s += '<text x="240" y="226" text-anchor="middle" font-size="10.5" fill="' + G.text + '">（横から見た絵だから）</text>';
    s += '</svg>';
    return s;
  }

  var GUIDE = {
    axial: {
      svg: axialGuideSVG,
      title: '横断像（アキシャル）＝輪切り',
      text: '体を上下に輪切りにした断面です。画像は<b>足側から見上げた</b>絵になるので、<b>画面の左が患者さんの右</b>、画面の右が患者さんの左。CT・MRIでいちばんよく使う向きです。'
    },
    coronal: {
      svg: coronalGuideSVG,
      title: '冠状断（コロナル）＝正面から見た断面',
      text: '前と後ろに切り分ける断面で、<b>正面から見た形</b>になります。向かい合って見るので、こちらも<b>画面の左が患者さんの右</b>です。'
    },
    sagittal: {
      svg: sagittalGuideSVG,
      title: '矢状断（サジタル）＝横から見た断面',
      text: '左右に切り分ける断面で、<b>横から見た形</b>になります。ふつうは<b>顔が左、背中が右</b>に描かれます。首や背骨、脳の真ん中を見るときに使います。'
    }
  };

  /* ============================================================
     ① ビューア
     ============================================================ */
  var viewState = { mode: 'ct', kind: 'brain', hemorrhage: false, effusion: false, sel: null };

  var $ = function (id) { return document.getElementById(id); };

  function renderViewer() {
    var st = viewState;
    var sample = sampleOn(st);
    var label = KIND_LABEL[st.kind] + '／' + MODE_LABEL[st.mode];
    var extra = '';
    if (st.kind === 'brain' && sample) extra = '・急性の出血あり';
    if (st.kind === 'chest' && sample) extra = '・胸水あり';
    $('sliceBox').innerHTML =
      '<div class="slice-imgwrap" id="sliceWrap">' +
        '<img id="sliceImg" class="slice-img" src="' + srcFor(st.kind, st.mode, sample) + '"' +
          ' alt="' + label + extra + '" width="768" height="768" decoding="async">' +
        '<svg id="sliceOverlay" class="slice-overlay" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"></svg>' +
        '<span class="rl-tag r">R</span><span class="rl-tag l">L</span>' +
      '</div>';
    $('sliceCap').textContent = label + extra + '　※画面の左が患者さんの右';
    drawHotspots();
    renderChips();
  }

  function drawHotspots() {
    var st = viewState;
    var svg = $('sliceOverlay');
    if (!svg) return;
    var list = tissueList();
    var s = '';
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      var pts = anchorsFor(st.kind, st.mode, t);
      var r = HOT_R[t] || 70;
      for (var j = 0; j < pts.length; j++) {
        s += '<circle class="hot' + (st.sel === t ? ' sel' : '') + '" data-t="' + t + '" cx="' +
          (pts[j][0] * 1000).toFixed(1) + '" cy="' + (pts[j][1] * 1000).toFixed(1) + '" r="' + r + '"/>';
      }
    }
    svg.innerHTML = s;
  }

  function nearestTissue(fx, fy) {
    var st = viewState;
    var list = tissueList();
    var best = null, bestD = Infinity;
    for (var i = 0; i < list.length; i++) {
      var pts = anchorsFor(st.kind, st.mode, list[i]);
      var r = (HOT_R[list[i]] || 70) / 1000;
      for (var j = 0; j < pts.length; j++) {
        var dx = fx - pts[j][0], dy = fy - pts[j][1];
        var d = Math.sqrt(dx * dx + dy * dy) / (r * 1.6);
        if (d < bestD) { bestD = d; best = list[i]; }
      }
    }
    return best;
  }

  function renderChips() {
    var list = tissueList();
    var html = '';
    for (var i = 0; i < list.length; i++) {
      var t = list[i];
      html += '<button type="button" class="chip' + (viewState.sel === t ? ' is-on' : '') +
        '" data-tissue="' + t + '">' + TISSUE[viewState.kind][t].name.replace(/（.*?）/g, '') + '</button>';
    }
    $('chips').innerHTML = html;
  }

  function tissueList() {
    if (viewState.kind === 'brain') {
      var b = ['fat', 'bone', 'brain', 'csf', 'air'];
      if (viewState.hemorrhage) b.push('blood');
      return b;
    }
    var c = ['fat', 'bone', 'lung', 'heart'];
    if (viewState.effusion) c.push('fluid');
    return c;
  }

  function selectTissue(t) {
    var meta = TISSUE[viewState.kind][t];
    if (!meta) return;
    viewState.sel = t;
    drawHotspots();
    renderChips();
    var look = meta.looks[viewState.mode];
    $('tissueInfo').innerHTML =
      '<p class="ti-name">' + meta.name + '</p>' +
      '<p class="ti-look">この画像での見え方：<b>' + look + '</b></p>' +
      '<p class="ti-why">' + meta.why[viewState.mode] + '</p>';
  }

  function setMode(m) {
    viewState.mode = m;
    var btns = document.querySelectorAll('.mode-btn');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-mode') === m;
      btns[i].classList.toggle('is-on', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    renderViewer();
    if (viewState.sel) selectTissue(viewState.sel);
  }

  function setKind(k) {
    viewState.kind = k;
    viewState.sel = null;
    var btns = document.querySelectorAll('.seg-btn');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-kind') === k;
      btns[i].classList.toggle('is-on', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    $('tissueInfo').innerHTML = '<p class="ti-empty">画像の組織（または下のチップ）をタップすると、色の理由が出ます。</p>';
    updateSampleBtn();
    renderViewer();
    preloadKind(k);
  }

  function updateSampleBtn() {
    var btn = $('btnSample');
    if (viewState.kind === 'brain') {
      btn.textContent = (viewState.hemorrhage ? '− 出血サンプルを消す' : '＋ 出血サンプルを出す');
      btn.setAttribute('aria-pressed', viewState.hemorrhage ? 'true' : 'false');
      btn.hidden = false;
    } else {
      btn.textContent = (viewState.effusion ? '− 胸水サンプルを消す' : '＋ 胸水サンプルを出す');
      btn.setAttribute('aria-pressed', viewState.effusion ? 'true' : 'false');
      btn.hidden = false;
    }
  }

  function toggleSample() {
    if (viewState.kind === 'brain') {
      viewState.hemorrhage = !viewState.hemorrhage;
      if (!viewState.hemorrhage && viewState.sel === 'blood') {
        viewState.sel = null;
        $('tissueInfo').innerHTML = '<p class="ti-empty">出血サンプルを消しました。組織をタップすると色の理由が出ます。</p>';
      }
    } else {
      viewState.effusion = !viewState.effusion;
      if (!viewState.effusion && viewState.sel === 'fluid') {
        viewState.sel = null;
        $('tissueInfo').innerHTML = '<p class="ti-empty">胸水サンプルを消しました。組織をタップすると色の理由が出ます。</p>';
      }
    }
    updateSampleBtn();
    renderViewer();
    if (viewState.sel) selectTissue(viewState.sel);
  }

  /* ---------- 早見表 ---------- */
  function renderCheat() {
    var rows = [
      ['脂肪', 'fat'], ['骨', 'bone'], ['脳・心臓', 'brain'],
      ['水（脳室・胸水）', 'csf'], ['空気', 'air']
    ];
    var html = '<table class="cheat-table"><colgroup><col class="c1"><col class="c2"><col class="c3"><col class="c4"></colgroup>' +
      '<thead><tr><th>組織</th><th>CT</th><th>T1</th><th>T2</th></tr></thead><tbody>';
    for (var i = 0; i < rows.length; i++) {
      var t = rows[i][1];
      html += '<tr><td>' + rows[i][0] + '</td>';
      ['ct', 't1', 't2'].forEach(function (m) {
        var meta = TISSUE.brain[t];
        html += '<td><span class="sw" style="background:' + PALETTE[m][t] + '"></span>' +
          meta.looks[m] + '</td>';
      });
      html += '</tr>';
    }
    html += '</tbody></table>';
    $('cheatTable').innerHTML = html;
  }

  /* ============================================================
     ② ガイド
     ============================================================ */
  var guideState = 'axial';

  function showGuide(plane) {
    guideState = plane;
    var btns = document.querySelectorAll('.guide-btn');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-plane') === plane;
      btns[i].classList.toggle('is-on', on);
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var g = GUIDE[plane];
    $('guideBox').innerHTML = g.svg();
    $('guideCap').textContent = g.title + 'の見え方';
    $('guideText').innerHTML = '<p class="gt-title">' + g.title + '</p><p class="gt-p">' + g.text + '</p>';
  }

  /* ============================================================
     ③ クイズ
     ============================================================ */
  var QUIZ = [
    {
      img: { kind: 'brain', m: 'ct' },
      q: '頭蓋骨が真っ白、空気が真っ黒。この画像はどれ？',
      a: ['CT', 'MRI（T1強調）', 'MRI（T2強調）', 'PET'],
      exp: 'CTはX線の吸収の差を白黒にします。骨はX線をよく吸うので真っ白、空気はほとんど吸わないので真っ黒。この極端な白黒がCTの目印です。'
    },
    {
      img: { kind: 'brain', m: 't2' },
      q: '脳室の水が白く光っている。この画像はどれ？',
      a: ['CT', 'MRI（T1強調）', 'MRI（T2強調）', 'レントゲン'],
      exp: 'T2強調では水が白く光ります。脳室の脳脊髄液が白く抜けて見えたらT2、と覚えよう。'
    },
    {
      img: { kind: 'brain', m: 't1' },
      q: '皮下脂肪が明るく、水は暗い。この画像はどれ？',
      a: ['MRI（T1強調）', 'MRI（T2強調）', 'CT', '超音波'],
      exp: 'T1強調は脂肪が明るく、水が暗い。T2とちょうど逆なので、水の色で見分けます。'
    },
    {
      img: { kind: 'brain', m: 'ct' },
      q: '横断像で、画面の左側は患者さんのどちら側？',
      a: ['右', '左', '上（頭側）', '下（足側）'],
      exp: '横断像は足側から見上げた絵なので、画面の左が患者さんの右になります。画像のRマーカーも患者の右を指しています。'
    },
    {
      img: { kind: 'brain', m: 't2', hemorrhage: true },
      q: 'T2強調で、できたばかりの出血はどう見える？',
      a: ['黒っぽく暗く見える', 'まわりより白く光る', '空気と同じ真っ黒', '骨と同じ真っ白'],
      exp: 'できたばかりの血はT2で暗く（黒っぽく）写ります。時間がたつと明るく変わっていくので、色で出血の古さも推し量れます。'
    },
    {
      img: { kind: 'chest', m: 'ct' },
      q: '肺の空気はCTで何色に見える？',
      a: ['真っ黒', '真っ白', '明るい灰色', '赤'],
      exp: '空気はX線をほとんど吸わないので、CTでは真っ黒。肺が黒く見えるのは空気でいっぱいだからです。'
    },
    {
      img: { kind: 'coronal' },
      q: '冠状断は、どんな断面？',
      a: ['正面から見た断面', '輪切りにした断面', '横から見た断面', '斜めに切った断面'],
      exp: '冠状断は前と後ろに切り分ける断面で、正面から見た形になります。横断は輪切り、矢状は横からです。'
    },
    {
      img: { kind: 'sagittal' },
      q: '矢状断は、どんな断面？',
      a: ['横から見た断面', '正面から見た断面', '輪切りにした断面', '頭のてっぺんの断面'],
      exp: '矢状断は左右に切り分ける断面で、横から見た形になります。顔が左、背中が右に描かれるのがふつうです。'
    },
    {
      img: { kind: 'brain', m: 'ct' },
      q: '副鼻腔の空気はCTでどう写る？',
      a: ['真っ黒', '真っ白', '脂肪と同じ明るい灰色', '水と同じ灰色'],
      exp: '空気はどこでも真っ黒。CTで真っ黒な場所は空気だと考えます（肺・腸・副鼻腔など）。'
    },
    {
      img: { kind: 'chest', m: 't2', effusion: true },
      q: '胸水（肺のまわりの水）が白く光っている。この画像は？',
      a: ['MRI（T2強調）', 'MRI（T1強調）', 'CT', 'レントゲン'],
      exp: '水が白く光るのはT2強調。胸水や脳脊髄液のような水は、T2で白く目立ちます。'
    },
    {
      img: { kind: 'brain', m: 't1' },
      q: 'MRIで骨が黒く写るのはなぜ？',
      a: ['骨には水素（プロトン）がほとんどないから', '骨はX線をよく吸うから', '骨は温度が低いから', '骨は水をたくさん含むから'],
      exp: 'MRIは水素（プロトン）の信号を絵にします。骨は水素をほとんど含まないので信号が出ず、黒くなるんです。'
    },
    {
      img: { kind: 'chest', m: 'ct', effusion: true },
      q: 'CTで、胸水（水）は空気とくらべてどう写る？',
      a: ['空気より白い灰色', '空気と同じ真っ黒', '骨と同じ真っ白', '脂肪より黒い'],
      exp: '水は空気よりX線を吸うので、CTでは空気（黒）より白い灰色になります。骨ほど白くはありません。'
    }
  ];

  var LETTERS = ['A', 'B', 'C', 'D'];
  var qs = null;

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function imgForQuiz(img) {
    if (img.kind === 'coronal') return coronalGuideSVG();
    if (img.kind === 'sagittal') return sagittalGuideSVG();
    if (img.kind === 'axial') return axialGuideSVG();
    var sample = img.kind === 'brain' ? !!img.hemorrhage : !!img.effusion;
    var label = KIND_LABEL[img.kind] + '／' + MODE_LABEL[img.m];
    return '<div class="slice-imgwrap">' +
      '<img class="slice-img quiz-photo" src="' + srcFor(img.kind, img.m, sample) + '" alt="' + label + '"' +
        ' width="768" height="768" decoding="async">' +
      '<span class="rl-tag r">R</span><span class="rl-tag l">L</span></div>';
  }

  function startQuiz() {
    var order = QUIZ.map(function (q, i) { return i; });
    qs = { i: 0, score: 0, order: shuffle(order), choiceOrder: {}, answered: false };
    for (var k = 0; k < QUIZ.length; k++) {
      var idx = QUIZ[k].a.map(function (_, j) { return j; });
      qs.choiceOrder[k] = shuffle(idx);
    }
    $('quizPlay').hidden = false;
    $('quizResult').hidden = true;
    renderQuestion();
  }

  function renderQuestion() {
    var q = QUIZ[qs.i];
    qs.answered = false;
    $('qProg').textContent = (qs.i + 1) + ' / ' + QUIZ.length;
    $('qScore').textContent = qs.score + '点';
    $('qBar').style.width = (qs.i / QUIZ.length * 100) + '%';
    $('qImage').innerHTML = imgForQuiz(q.img);

    $('qText').textContent = q.q;
    var html = '';
    var co = qs.choiceOrder[qs.i];
    for (var j = 0; j < co.length; j++) {
      html += '<button type="button" class="choice" data-choice="' + co[j] + '">' +
        '<span class="mark">' + LETTERS[j] + '</span>' +
        '<span class="label">' + q.a[co[j]] + '</span></button>';
    }
    $('qChoices').innerHTML = html;
    $('qFeedback').hidden = true;

    // 正解番号（シャッフル前）を覚えておく
    qs.correctOrig = correctIndex(q);
  }

  /* 正解の選択肢テキストから元の番号を引く（データは最初の選択肢が正解） */
  function correctIndex(q) { return 0; }

  function answer(origIdx) {
    if (qs.answered) return;
    qs.answered = true;
    var q = QUIZ[qs.i];
    var ok = origIdx === correctIndex(q);
    if (ok) qs.score += 1;

    var btns = $('qChoices').querySelectorAll('.choice');
    for (var i = 0; i < btns.length; i++) {
      var v = Number(btns[i].getAttribute('data-choice'));
      btns[i].disabled = true;
      if (v === correctIndex(q)) btns[i].classList.add('correct');
      else if (v === origIdx) btns[i].classList.add('wrong');
      else btns[i].classList.add('dim');
    }

    $('qVerdict').innerHTML = ok
      ? '<span class="badge-ico">✓</span>正解！'
      : '<span class="badge-ico">×</span>ざんねん、ハズレ';
    $('qVerdict').className = 'verdict ' + (ok ? 'ok' : 'ng');
    $('qExp').textContent = q.exp;
    $('qScore').textContent = qs.score + '点';
    $('qNext').textContent = (qs.i === QUIZ.length - 1) ? '結果を見る' : '次の問題へ';
    $('qFeedback').hidden = false;
  }

  function nextQuestion() {
    if (qs.i >= QUIZ.length - 1) { showResult(); return; }
    qs.i += 1;
    renderQuestion();
    var top = $('panel-quiz').offsetTop - 10;
    window.scrollTo(0, Math.max(0, top));
  }

  function showResult() {
    var total = QUIZ.length;
    var pct = Math.round(qs.score / total * 100);
    $('quizPlay').hidden = true;
    $('quizResult').hidden = false;
    $('rScore').textContent = String(qs.score);
    $('rTotal').textContent = '/ ' + total;
    var msg;
    if (pct === 100) msg = '全問正解！CTとMRIの白黒、もう説明できます。';
    else if (pct >= 75) msg = 'よくできました。水と骨の色さえ押さえれば、もう読影の入口に立てています。';
    else if (pct >= 50) msg = 'あと少し。「T1＝水が暗い／T2＝水が白い」を声に出して覚えると一気に伸びます。';
    else msg = 'はじめはそんなものです。①白黒くらべに戻って、水の色をT1とT2で見くらべてみよう。';
    $('rMsg').textContent = msg;

    var best = 0;
    try { best = Number(localStorage.getItem('radiation_imaging_best') || 0); } catch (e) { best = 0; }
    if (qs.score > best) {
      best = qs.score;
      try { localStorage.setItem('radiation_imaging_best', String(best)); } catch (e) { /* ignore */ }
      $('rBest').textContent = '🎉 自己ベストを更新！ ' + best + ' / ' + total;
    } else {
      $('rBest').textContent = '自己ベスト：' + best + ' / ' + total;
    }
  }

  /* ============================================================
     ④ 病気どこだ？クイズ
     ============================================================ */
  var SPOT = [
    {
      img: 'brain_ct_bleed.webp',
      type: '脳のCT（輪切り）',
      hint: '朝、急に頭が痛くなって運ばれてきた人の脳CTです。白く写っている異常はどこ？',
      dx: '急性の脳出血（右の基底核）',
      exp: 'できたばかりの血はタンパク質がぎゅっと濃く、X線をよく吸うので、CTではまわりより白く写ります。ここは右の基底核という脳の深いところ。急な頭痛や手足のまひの原因になります。時間がたつと色はだんだん暗くなっていきます。',
      pts: [{ x: 0.39, y: 0.48, r: 0.075 }]
    },
    {
      img: 'brain_ct_subdural.webp',
      type: '脳のCT（輪切り）',
      hint: '頭をぶつけた翌日の人の脳CTです。頭蓋骨の内側に沿って、白いものがたまっています。どこ？',
      dx: '急性の硬膜下血腫（左の頭の横）',
      exp: '頭蓋骨と脳の間にある静脈が切れて、血がたまった状態です。骨と脳のすき間はうすいので、血は骨の内側にぴったり沿って、三日月のような形に広がります。新しい血なのでCTでは白く、脳を内側へ押しています。頭をぶつけたあとは、この形をさがします。',
      pts: [{ x: 0.242, y: 0.27, r: 0.07 }, { x: 0.232, y: 0.47, r: 0.075 }, { x: 0.252, y: 0.66, r: 0.07 }]
    },
    {
      img: 'brain_t2_infarct.webp',
      type: '脳のMRI（T2強調）',
      hint: '言葉が出にくくなった人の脳MRIです。T2強調では水が白く光ります。いつもとちがう光り方はどこ？',
      dx: '脳梗塞（左の大脳半球・側頭〜頭頂）',
      exp: '血管がつまって脳の細胞に酸素と栄養が届かなくなると、細胞がむくんで水が増えます。T2強調は水を白く写すので、むくんだ部分が白くぼんやり光り、脳のしわ（すき間）の線も消えて見えます。CTだと最初は写りにくいので、MRIのT2が役に立ちます。',
      pts: [{ x: 0.71, y: 0.50, r: 0.13 }, { x: 0.68, y: 0.30, r: 0.10 }, { x: 0.68, y: 0.72, r: 0.10 }]
    },
    {
      img: 'brain_t2_tumor.webp',
      type: '脳のMRI（T2強調）',
      hint: '数週間、頭痛と吐き気が続く人の脳MRIです。丸いものと、そのまわりの白い広がりはどこ？',
      dx: '脳腫瘍と、そのまわりの浮腫（右の前頭葉）',
      exp: '腫瘍（できもの）のまわりでは、血管から水がしみ出して脳がむくみます（浮腫）。T2強調では水が白いので、浮腫は白く光り、腫瘍の本体はまわりと少しちがう灰色の丸として見えます。浮腫の白が「手のひらを広げた」ように広がるのが特徴です。',
      pts: [{ x: 0.345, y: 0.325, r: 0.095 }, { x: 0.30, y: 0.48, r: 0.08 }]
    },
    {
      img: 'chest_ct_effusion.webp',
      type: '胸のCT（輪切り）',
      hint: '熱と息苦しさが続く人の胸のCTです。肺のまわりに、空気（黒）でないものがたまっています。どこ？',
      dx: '胸水（両側の胸に水がたまっている）',
      exp: '肺は空気でいっぱいなので真っ黒。水は空気よりX線を吸うので灰色に見えます。胸に水がたまると、重力で下（背中側）からたまり、肺を押しつぶすので、背中側に灰色の帯ができます。骨（白）と空気（黒）の間の灰色、という見分け方が大事です。',
      pts: [{ x: 0.29, y: 0.75, r: 0.075 }, { x: 0.73, y: 0.75, r: 0.075 }]
    },
    {
      img: 'chest_ct_pneumonia.webp',
      type: '胸のCT（輪切り）',
      hint: '38度の熱と咳が3日続く人の胸のCTです。肺の一部が白くモヤモヤしています。どこ？',
      dx: '肺炎（右の肺の下の方）',
      exp: '肺の中の空気の部屋（肺胞）に、菌と戦うための膿や水がたまると、その部分は空気でなくなるので、真っ黒だった肺が白っぽくモヤっと写ります。白い中に黒い枝のような線が見えるのは、空気の通り道（気管支）が残っているからです。',
      pts: [{ x: 0.27, y: 0.60, r: 0.10 }]
    },
    {
      img: 'chest_ct_pneumothorax.webp',
      type: '胸のCT（輪切り）',
      hint: '突然、息が苦しくなったやせ型の人の胸のCTです。片側の肺がしぼんでいます。異常はどこ？',
      dx: '気胸（右の胸にもれた空気がたまっている）',
      exp: '肺に穴があいて、肺の中の空気が胸の中にもれてしまう病気です。もれた空気は肺の外側にたまり、肺を内側に押しつぶすので、肺がしぼみます。もれた空気の部分は「血管の線がない真っ黒」、しぼんだ肺は「線のある黒」なので、境目の線（胸膜のライン）を見つけるのがコツです。',
      pts: [{ x: 0.21, y: 0.50, r: 0.11 }, { x: 0.22, y: 0.33, r: 0.08 }]
    },
    {
      img: 'chest_ct.webp',
      type: '胸のCT（輪切り）',
      hint: '健康診断で撮った人の胸のCTです。さて、異常はある？',
      dx: '異常なし（正常な胸のCT）',
      exp: '左右の肺が同じように真っ黒で、血管の線がきれいに広がっています。肺のまわりに水（灰色）も、白いモヤモヤもありません。読影では「異常がない」と言いきれることも大事な力です。',
      normal: true,
      pts: []
    }
  ];

  var spotState = null;

  function startSpot() {
    var order = SPOT.map(function (_, i) { return i; });
    spotState = { i: 0, score: 0, order: shuffle(order), answered: false, case: null };
    $('spotPlay').hidden = false;
    $('spotResult').hidden = true;
    renderSpot();
  }

  function renderSpot() {
    var c = SPOT[spotState.order[spotState.i]];
    spotState.case = c;
    spotState.answered = false;
    $('sProg').textContent = (spotState.i + 1) + ' / ' + SPOT.length;
    $('sScore').textContent = spotState.score + '点';
    $('sBar').style.width = (spotState.i / SPOT.length * 100) + '%';
    $('sType').textContent = c.type;
    $('sHint').textContent = c.hint;
    $('sImage').innerHTML =
      '<div class="slice-imgwrap spot-wrap" id="sWrap">' +
        '<img id="sImg" class="slice-img" src="' + IMG_DIR + c.img + '" alt="' + c.type + '"' +
          ' width="768" height="768" decoding="async">' +
        '<svg id="sOverlay" class="slice-overlay" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"></svg>' +
        '<span class="rl-tag r">R</span><span class="rl-tag l">L</span>' +
      '</div>';
    $('sCap').textContent = '異常がある場所をタップ。「ない」と思うなら下のボタン（画面の左が患者さんの右）。';
    $('sFeedback').hidden = true;
    $('sNormal').disabled = false;
  }

  function judgeSpot(tap, byNormal) {
    if (!spotState || spotState.answered) return;
    var c = spotState.case;
    spotState.answered = true;

    var hit = false, nearest = null, nearestD = Infinity;
    if (c.normal) {
      hit = !!byNormal;
    } else if (!byNormal && tap) {
      for (var i = 0; i < c.pts.length; i++) {
        var p = c.pts[i];
        var dx = tap.x - p.x, dy = tap.y - p.y;
        var d = Math.sqrt(dx * dx + dy * dy) / p.r;
        if (d < nearestD) { nearestD = d; nearest = p; }
      }
      hit = nearestD <= 1;
    }

    if (hit) spotState.score += 1;

    /* 画像の上に、タップ位置・正解エリア・（外れたら）正解までの線を描く */
    var col = hit ? 'hit' : 'miss';
    var s = '';
    if (tap) {
      s += '<circle class="spot-pin" cx="' + (tap.x * 1000).toFixed(1) + '" cy="' +
        (tap.y * 1000).toFixed(1) + '" r="26"/>';
      s += '<circle class="spot-dot" cx="' + (tap.x * 1000).toFixed(1) + '" cy="' +
        (tap.y * 1000).toFixed(1) + '" r="5"/>';
    }
    if (!c.normal && c.pts) {
      for (var j = 0; j < c.pts.length; j++) {
        var q = c.pts[j];
        s += '<circle class="spot-ans ' + col + '" cx="' + (q.x * 1000).toFixed(1) + '" cy="' +
          (q.y * 1000).toFixed(1) + '" r="' + (q.r * 1000).toFixed(1) + '"/>';
      }
      if (tap && !hit && nearest) {
        s += '<line class="spot-line" x1="' + (tap.x * 1000).toFixed(1) + '" y1="' +
          (tap.y * 1000).toFixed(1) + '" x2="' + (nearest.x * 1000).toFixed(1) + '" y2="' +
          (nearest.y * 1000).toFixed(1) + '"/>';
      }
    }
    $('sOverlay').innerHTML = s;
    var wrap = $('sWrap');
    if (wrap) wrap.classList.add('is-done');

    var v = $('sVerdict');
    if (hit) {
      v.innerHTML = c.normal
        ? '<span class="badge-ico">✓</span>正解！ 異常なし、正しく見きわめました'
        : '<span class="badge-ico">✓</span>正解！（バッチリ！）';
    } else if (c.normal) {
      v.innerHTML = '<span class="badge-ico">×</span>惜しい！この画像には異常がありません';
    } else {
      v.innerHTML = '<span class="badge-ico">×</span>惜しい！点線の丸が異常の場所です';
    }
    v.className = 'verdict ' + (hit ? 'ok' : 'ng');
    $('sDx').textContent = c.dx;
    $('sExp').textContent = c.exp;
    $('sCap').textContent = hit
      ? '緑の点線の丸＝正解の場所。タップした所（水色の丸）と見くらべてみよう。'
      : 'オレンジの点線の丸＝正解の場所。次はここを見つけよう。';
    $('sScore').textContent = spotState.score + '点';
    $('sNormal').disabled = true;
    $('sNext').textContent = (spotState.i === SPOT.length - 1) ? '結果を見る' : '次の問題へ';
    $('sFeedback').hidden = false;
  }

  function nextSpot() {
    if (spotState.i >= SPOT.length - 1) { showSpotResult(); return; }
    spotState.i += 1;
    renderSpot();
    var top = $('panel-spot').offsetTop - 10;
    window.scrollTo(0, Math.max(0, top));
  }

  function showSpotResult() {
    var total = SPOT.length;
    var pct = Math.round(spotState.score / total * 100);
    $('spotPlay').hidden = true;
    $('spotResult').hidden = false;
    $('srScore').textContent = String(spotState.score);
    $('srTotal').textContent = '/ ' + total;
    var msg;
    if (pct === 100) msg = '全問正解！もう「どこがおかしい？」と聞かれたら、自分で指させます。';
    else if (pct >= 75) msg = 'よく見つけられました。白と黒の“ちがい”に目が慣れてきた証拠です。';
    else if (pct >= 50) msg = '半分見つけられたら十分。②断面ガイドで向きを確かめると、もっと当たります。';
    else msg = '最初は見えなくて当然。①白黒くらべで「何が白くて何が黒いか」から思い出そう。';
    $('srMsg').textContent = msg;

    var best = 0;
    try { best = Number(localStorage.getItem('radiation_imaging_spot_best') || 0); } catch (e) { best = 0; }
    if (spotState.score > best) {
      best = spotState.score;
      try { localStorage.setItem('radiation_imaging_spot_best', String(best)); } catch (e) { /* ignore */ }
      $('srBest').textContent = '🎉 自己ベストを更新！ ' + best + ' / ' + total;
    } else {
      $('srBest').textContent = '自己ベスト：' + best + ' / ' + total;
    }
  }

  /* ============================================================
     タブ
     ============================================================ */
  function showTab(name) {
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-tab') === name;
      tabs[i].classList.toggle('is-on', on);
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    ['view', 'guide', 'quiz', 'spot'].forEach(function (n) {
      $('panel-' + n).hidden = (n !== name);
    });
    if (name === 'spot') preloadSpot();
  }

  /* ============================================================
     先読み（切りかえを待たせない）
     ============================================================ */
  var preloaded = {};
  function preloadKind(kind) {
    ['ct', 't1', 't2'].forEach(function (m) {
      ['base', 'sample'].forEach(function (k) {
        var src = IMG_DIR + IMAGES[kind][m][k];
        if (preloaded[src]) return;
        preloaded[src] = 1;
        var im = new Image();
        im.src = src;
      });
    });
  }

  function preloadSpot() {
    for (var i = 0; i < SPOT.length; i++) {
      var src = IMG_DIR + SPOT[i].img;
      if (preloaded[src]) continue;
      preloaded[src] = 1;
      var im = new Image();
      im.src = src;
    }
  }

  /* ============================================================
     起動
     ============================================================ */
  function init() {
    renderViewer();
    updateSampleBtn();
    renderCheat();
    showGuide('axial');
    startQuiz();
    preloadKind(viewState.kind);

    $('sliceBox').addEventListener('click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-t]') : null;
      if (el) { selectTissue(el.getAttribute('data-t')); return; }
      var wrap = $('sliceWrap');
      if (!wrap) return;
      var r = wrap.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var fx = (e.clientX - r.left) / r.width;
      var fy = (e.clientY - r.top) / r.height;
      if (fx < 0 || fx > 1 || fy < 0 || fy > 1) return;
      var t = nearestTissue(fx, fy);
      if (t) selectTissue(t);
    });

    $('chips').addEventListener('click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-tissue]') : null;
      if (!el) return;
      selectTissue(el.getAttribute('data-tissue'));
    });

    var modes = document.querySelectorAll('.mode-btn');
    for (var i = 0; i < modes.length; i++) {
      modes[i].addEventListener('click', function () {
        setMode(this.getAttribute('data-mode'));
      });
    }

    var kinds = document.querySelectorAll('.seg-btn');
    for (var j = 0; j < kinds.length; j++) {
      kinds[j].addEventListener('click', function () {
        setKind(this.getAttribute('data-kind'));
      });
    }

    $('btnSample').addEventListener('click', toggleSample);

    var gbtns = document.querySelectorAll('.guide-btn');
    for (var k = 0; k < gbtns.length; k++) {
      gbtns[k].addEventListener('click', function () {
        showGuide(this.getAttribute('data-plane'));
      });
    }

    var tabs = document.querySelectorAll('.tab');
    for (var t = 0; t < tabs.length; t++) {
      tabs[t].addEventListener('click', function () {
        showTab(this.getAttribute('data-tab'));
        var bar = document.querySelector('.tabs');
        var y = bar.getBoundingClientRect().top + window.pageYOffset - 8;
        window.scrollTo(0, Math.max(0, y));
      });
    }

    $('qChoices').addEventListener('click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-choice]') : null;
      if (!el || el.disabled) return;
      answer(Number(el.getAttribute('data-choice')));
    });

    $('qNext').addEventListener('click', nextQuestion);
    $('btnRetry').addEventListener('click', startQuiz);
    $('btnToGuide').addEventListener('click', function () {
      showTab('guide');
      showGuide('axial');
      window.scrollTo(0, 0);
    });

    startSpot();

    $('sImage').addEventListener('click', function (e) {
      if (!spotState || spotState.answered) return;
      var wrap = $('sWrap');
      if (!wrap) return;
      var r = wrap.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var fx = (e.clientX - r.left) / r.width;
      var fy = (e.clientY - r.top) / r.height;
      if (fx < 0 || fx > 1 || fy < 0 || fy > 1) return;
      judgeSpot({ x: fx, y: fy }, false);
    });

    $('sNormal').addEventListener('click', function () {
      if (!spotState || spotState.answered) return;
      judgeSpot(null, true);
    });
    $('sNext').addEventListener('click', nextSpot);
    $('srRetry').addEventListener('click', startSpot);
    $('srGuide').addEventListener('click', function () {
      showTab('guide');
      showGuide('axial');
      window.scrollTo(0, 0);
    });
  }

  init();
})();
