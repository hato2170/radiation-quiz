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
          t2: 'T2でも灰色。まわりの肺（黒）との境目で形がわかります。'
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

  var uid = 0;

  /* ============================================================
     SVG: 脳の横断像
     ============================================================ */
  function brainSVG(m, opt) {
    var p = PALETTE[m];
    var out = '<svg class="slice-svg" viewBox="0 0 320 320" role="img" aria-label="脳の横断像（' + MODE_LABEL[m] + '）">';
    out += '<rect width="320" height="320" fill="#000"/>';

    out += '<g class="tissue" data-t="fat">' +
      '<path d="M150 40 L160 12 L170 40 Z" fill="' + p.fat + '"/>' +
      '<ellipse cx="160" cy="168" rx="142" ry="120" fill="' + p.fat + '"/>' +
      '</g>';

    out += '<g class="tissue" data-t="bone">' +
      '<ellipse cx="160" cy="168" rx="130" ry="108" fill="' + p.bone + '"/>' +
      '</g>';

    out += '<g class="tissue" data-t="brain">' +
      '<ellipse cx="160" cy="168" rx="119" ry="97" fill="' + p.brain + '"/>' +
      '</g>';

    out += '<g class="tissue" data-t="csf">' +
      '<ellipse cx="141" cy="172" rx="11" ry="26" transform="rotate(-16 141 172)" fill="' + p.csf + '"/>' +
      '<ellipse cx="179" cy="172" rx="11" ry="26" transform="rotate(16 179 172)" fill="' + p.csf + '"/>' +
      '<rect x="156" y="188" width="8" height="18" rx="4" fill="' + p.csf + '"/>' +
      '</g>';

    out += '<g class="tissue" data-t="air">' +
      '<path d="M120 76 l14 -18 11 20 q-13 7 -25 -2 z" fill="' + p.air + '"/>' +
      '<path d="M175 78 l11 -20 14 18 q-12 9 -25 2 z" fill="' + p.air + '"/>' +
      '</g>';

    if (opt && opt.hemorrhage) {
      out += '<g class="tissue" data-t="blood">' +
        '<path d="M206 103 q17 -12 28 4 q10 17 -6 26 q-18 9 -28 -5 q-7 -15 6 -25 z" fill="' + p.blood + '"/>' +
        '</g>';
    }

    out += '<text x="14" y="310" fill="#cfcfcf" font-size="13" font-weight="700">R</text>';
    out += '<text x="306" y="310" fill="#cfcfcf" font-size="13" font-weight="700" text-anchor="end">L</text>';
    out += '</svg>';
    return out;
  }

  /* ============================================================
     SVG: 胸の横断像
     ============================================================ */
  function chestSVG(m, opt) {
    var p = PALETTE[m];
    var id = 'lungclip' + (++uid);
    var out = '<svg class="slice-svg" viewBox="0 0 320 300" role="img" aria-label="胸の横断像（' + MODE_LABEL[m] + '）">';
    out += '<rect width="320" height="300" fill="#000"/>';

    /* 皮下脂肪（体の輪郭） */
    out += '<g class="tissue" data-t="fat">' +
      '<ellipse cx="160" cy="148" rx="148" ry="118" fill="' + p.fat + '"/>' +
      '</g>';

    /* 肋骨（左右）— 胸郭に沿った弧 */
    out += '<g class="tissue" data-t="bone" fill="none" stroke="' + p.bone + '" stroke-width="7" stroke-linecap="round">' +
      '<path d="M60 74 Q46 92 44 118"/>' +
      '<path d="M42 132 Q42 154 50 172"/>' +
      '<path d="M58 184 Q68 198 80 206"/>' +
      '<path d="M260 74 Q274 92 276 118"/>' +
      '<path d="M278 132 Q278 154 270 172"/>' +
      '<path d="M262 184 Q252 198 240 206"/>' +
      '</g>';

    /* 肺（空気） */
    out += '<g class="tissue" data-t="lung">' +
      '<ellipse cx="105" cy="138" rx="52" ry="78" fill="' + p.lung + '"/>' +
      '<ellipse cx="215" cy="138" rx="52" ry="78" fill="' + p.lung + '"/>' +
      '</g>';

    /* 心臓・大動脈 */
    out += '<g class="tissue" data-t="heart">' +
      '<ellipse cx="181" cy="156" rx="41" ry="47" fill="' + p.heart + '"/>' +
      '<circle cx="135" cy="212" r="11" fill="' + p.heart + '"/>' +
      '</g>';

    /* 背骨 */
    out += '<g class="tissue" data-t="bone">' +
      '<rect x="146" y="224" width="28" height="25" rx="6" fill="' + p.bone + '"/>' +
      '<rect x="157" y="247" width="6" height="11" fill="' + p.bone + '"/>' +
      '</g>';

    /* 胸水（サンプル） */
    if (opt && opt.effusion) {
      out += '<defs><clipPath id="' + id + '"><ellipse cx="105" cy="138" rx="52" ry="78"/></clipPath></defs>';
      out += '<g class="tissue" data-t="fluid" clip-path="url(#' + id + ')">' +
        '<ellipse cx="96" cy="238" rx="72" ry="66" fill="' + p.fluid + '"/>' +
        '</g>';
    }

    out += '<text x="14" y="292" fill="#cfcfcf" font-size="13" font-weight="700">R</text>';
    out += '<text x="306" y="292" fill="#cfcfcf" font-size="13" font-weight="700" text-anchor="end">L</text>';
    out += '</svg>';
    return out;
  }

  function sliceSVG(kind, m, opt) {
    return kind === 'chest' ? chestSVG(m, opt) : brainSVG(m, opt);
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

  function viewerOpts(st) {
    return st.kind === 'brain' ? { hemorrhage: st.hemorrhage } : { effusion: st.effusion };
  }

  function renderViewer() {
    var box = $('sliceBox');
    box.innerHTML = sliceSVG(viewState.kind, viewState.mode, viewerOpts(viewState));
    $('sliceCap').textContent = KIND_LABEL[viewState.kind] + '／' + MODE_LABEL[viewState.mode] +
      '　※画面の左が患者さんの右';
    highlightSel();
    renderChips();
  }

  function highlightSel() {
    var groups = $('sliceBox').querySelectorAll('[data-t]');
    for (var i = 0; i < groups.length; i++) {
      groups[i].classList.toggle('sel', groups[i].getAttribute('data-t') === viewState.sel);
    }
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
    highlightSel();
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
    return sliceSVG(img.kind, img.m, { hemorrhage: !!img.hemorrhage, effusion: !!img.effusion });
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
     タブ
     ============================================================ */
  function showTab(name) {
    var tabs = document.querySelectorAll('.tab');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-tab') === name;
      tabs[i].classList.toggle('is-on', on);
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    ['view', 'guide', 'quiz'].forEach(function (n) {
      $('panel-' + n).hidden = (n !== name);
    });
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

    $('sliceBox').addEventListener('click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-t]') : null;
      if (!el) return;
      selectTissue(el.getAttribute('data-t'));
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
  }

  init();
})();
