/* ============================================================
   放射線技師クイズ — アプリ本体
   ・出題（カテゴリ／難易度／ランダム／今日の10問／復習）
   ・正誤と解説（やさしい解説＋くわしい解説＋用語）
   ・「💡 ヒント」で答える前に考え方を見る
   ・学ぶモード（11単元の入門ガイド・図・用語ミニ辞典）
   ・localStorage への進捗保存（正答率・解いた数・間違えた問題・続き）
   ============================================================ */
(function () {
  'use strict';

  var DB = window.QUIZ_DATA;
  var HELP = window.QUIZ_HELP || {};
  var GLOSS = window.QUIZ_GLOSSARY || [];
  var LEARN = window.LEARN_DATA || { units: [], figures: {} };

  var CAT = {};
  var DIFF = {};
  var BY_ID = {};
  var UNIT_CAT = {};      /* カテゴリID → 単元番号（解説から学ぶへの導線） */
  DB.categories.forEach(function (c) { CAT[c.id] = c; });
  DB.difficulties.forEach(function (d) { DIFF[d.id] = d; });
  DB.questions.forEach(function (q) { BY_ID[q.id] = q; });

  LEARN.units.forEach(function (u, i) {
    (u.quizzes || []).forEach(function (qz) {
      if (qz.cat && UNIT_CAT[qz.cat] === undefined) UNIT_CAT[qz.cat] = i;
    });
  });

  var KEY = 'radiation_quiz_v1';
  var GOAL = 10;
  var LETTERS = ['A', 'B', 'C', 'D'];
  var MAX_TERMS = 4;

  var state = loadState();
  var quiz = null;
  var lastConfig = null;
  var currentUnit = null;

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* ---------------- 保存まわり ---------------- */
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0');
  }

  function defaultState() {
    return { v: 1, perQ: {}, today: { date: todayKey(), answered: 0, correct: 0 }, session: null };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      var s = JSON.parse(raw);
      if (!s || typeof s !== 'object') return defaultState();
      s.v = 1;
      s.perQ = s.perQ || {};
      s.today = s.today || { date: todayKey(), answered: 0, correct: 0 };
      if (s.today.date !== todayKey()) s.today = { date: todayKey(), answered: 0, correct: 0 };
      s.session = s.session || null;
      return s;
    } catch (e) {
      return defaultState();
    }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 容量不足などは無視 */ }
  }

  function ensureToday() {
    if (state.today.date !== todayKey()) {
      state.today = { date: todayKey(), answered: 0, correct: 0 };
      save();
    }
  }

  function stat(id) {
    if (!state.perQ[id]) state.perQ[id] = { seen: 0, correct: 0, last: null };
    return state.perQ[id];
  }

  function totals() {
    var a = 0, c = 0;
    for (var id in state.perQ) {
      if (!Object.prototype.hasOwnProperty.call(state.perQ, id)) continue;
      if (!BY_ID[id]) continue;
      a += state.perQ[id].seen || 0;
      c += state.perQ[id].correct || 0;
    }
    return { answered: a, correct: c };
  }

  function solvedCount() {
    return DB.questions.filter(function (q) {
      return state.perQ[q.id] && state.perQ[q.id].seen > 0;
    }).length;
  }

  function wrongIds() {
    return DB.questions.filter(function (q) {
      return state.perQ[q.id] && state.perQ[q.id].last === 'wrong';
    }).map(function (q) { return q.id; });
  }

  function pct(a, b) { return b > 0 ? Math.round(a / b * 100) + '%' : '—'; }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function show(name) {
    ['home', 'learn', 'unit', 'quiz', 'result'].forEach(function (n) {
      var el = $('screen-' + n);
      if (el) el.hidden = (n !== name);
    });
  }

  /* ---------------- ホーム ---------------- */
  function renderHome() {
    ensureToday();
    // ヘッダの問題数は固定文字にせず、問題データから出す（問題を増減しても表示がズレない）
    var headSub = $('headSub');
    if (headSub) {
      headSub.textContent = '全' + DB.questions.length + '問・' + ((DB.categories && DB.categories.length) ? DB.categories.length : 7) + 'カテゴリ・3段階';
    }
    var t = state.today;
    $('goalNow').textContent = String(Math.min(t.answered, GOAL));
    $('goalMax').textContent = String(GOAL);
    $('goalBar').style.width = Math.min(100, t.answered / GOAL * 100) + '%';
    $('statTodayAcc').textContent = t.answered ? pct(t.correct, t.answered) : '—';

    var all = totals();
    $('statAllAcc').textContent = all.answered ? pct(all.correct, all.answered) : '—';
    $('statSolved').innerHTML = solvedCount() + '<span class="unit">/' + DB.questions.length + '</span>';

    var s = state.session;
    var resume = $('resumeCard');
    if (s && s.ids && s.ids.length) {
      resume.hidden = false;
      $('resumeTitle').textContent = s.label || '前回の続き';
      $('resumePos').textContent = (s.pos >= s.ids.length)
        ? '結果を見る'
        : (s.pos + 1) + ' / ' + s.ids.length + '問目';
    } else {
      resume.hidden = true;
    }

    var w = wrongIds();
    $('reviewCount').textContent = String(w.length);
    $('btnReview').disabled = w.length === 0;

    var catHtml = '';
    DB.categories.forEach(function (c) {
      var qs = DB.questions.filter(function (q) { return q.cat === c.id; });
      var a = 0, c2 = 0, done = 0;
      qs.forEach(function (q) {
        var st = state.perQ[q.id];
        if (!st) return;
        a += st.seen || 0;
        c2 += st.correct || 0;
        if (st.seen > 0) done += 1;
      });
      catHtml += '<button type="button" class="row" data-cat="' + c.id + '">' +
        '<span class="row-main">' +
          '<span class="row-name">' + c.name + '</span>' +
          '<span class="row-meta">解いた ' + done + '/' + qs.length +
          ' ・ 正答率 ' + (a ? pct(c2, a) : '—') + '</span>' +
        '</span>' +
        '<span class="mini-bar"><i style="width:' + (a ? Math.round(c2 / a * 100) : 0) + '%"></i></span>' +
        '<span class="chev">›</span>' +
      '</button>';
    });
    $('catList').innerHTML = catHtml;

    var diffHtml = '';
    DB.difficulties.forEach(function (d) {
      var n = DB.questions.filter(function (q) { return q.diff === d.id; }).length;
      diffHtml += '<button type="button" class="diff-btn" data-diff="' + d.id + '">' +
        '<b>' + d.name + '</b><span>' + n + '問</span></button>';
    });
    $('diffList').innerHTML = diffHtml;
  }

  /* ---------------- 出題 ---------------- */
  function startQuiz(ids, mode, label) {
    if (!ids || !ids.length) return;
    lastConfig = { ids: ids.slice(), mode: mode, label: label };
    quiz = {
      ids: ids, pos: 0, correct: 0, mode: mode, label: label,
      answered: false, selected: -1
    };
    state.session = { ids: ids, pos: 0, mode: mode, label: label, correct: 0 };
    save();
    show('quiz');
    renderQuestion();
    window.scrollTo(0, 0);
  }

  function resumeQuiz() {
    var s = state.session;
    if (!s || !s.ids || !s.ids.length) return;
    lastConfig = { ids: s.ids.slice(), mode: s.mode, label: s.label };
    quiz = {
      ids: s.ids,
      pos: Math.min(s.pos || 0, s.ids.length - 1),
      correct: s.correct || 0,
      mode: s.mode,
      label: s.label,
      answered: false,
      selected: -1
    };
    if ((s.pos || 0) >= s.ids.length) {
      quiz.pos = s.ids.length - 1;
      showResult();
      return;
    }
    show('quiz');
    renderQuestion();
    window.scrollTo(0, 0);
  }

  function renderQuestion() {
    var q = BY_ID[quiz.ids[quiz.pos]];
    quiz.answered = false;
    quiz.selected = -1;

    $('quizLabel').textContent = quiz.label;
    $('quizCount').textContent = (quiz.pos + 1) + ' / ' + quiz.ids.length;
    $('quizScore').textContent = '正解 ' + quiz.correct;
    $('quizBar').style.width = (quiz.pos / quiz.ids.length * 100) + '%';
    $('tagCat').textContent = CAT[q.cat].name;
    $('tagDiff').textContent = DIFF[q.diff].name;
    $('qText').textContent = q.q;

    /* ヒント（答える前だけ） */
    var help = HELP[q.id] || {};
    var hintBox = $('hintBox');
    hintBox.hidden = true;
    hintBox.className = 'hint-box';
    $('hintText').textContent = help.hint || '';
    if (help.hint) {
      $('btnHint').hidden = false;
      $('btnHint').textContent = '💡 ヒントを見る';
      $('btnHint').setAttribute('aria-expanded', 'false');
    } else {
      $('btnHint').hidden = true;
    }

    var box = $('choices');
    box.innerHTML = '';
    q.choices.forEach(function (text, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'choice';
      b.setAttribute('data-i', String(i));

      var mark = document.createElement('span');
      mark.className = 'mark';
      mark.textContent = LETTERS[i];

      var label = document.createElement('span');
      label.className = 'label';
      label.textContent = text;

      b.appendChild(mark);
      b.appendChild(label);
      b.addEventListener('click', function () { answer(i); });
      box.appendChild(b);
    });

    $('feedback').hidden = true;
    $('expText').textContent = '';
    $('easyText').textContent = '';
    $('pointText').textContent = '';
    $('pointRow').hidden = true;
    $('termsBox').hidden = true;
    $('termsList').innerHTML = '';
    $('expMore').open = false;
    $('expMore').hidden = false;
    $('easyWrap').hidden = false;
    $('btnNext').textContent = '次の問題へ';
    $('btnLearnTopic').hidden = true;
  }

  /* 解説に出てくる用語を拾う（長い用語から優先、基本すぎる語は除く） */
  function pickTerms(q) {
    var help = HELP[q.id] || {};
    var text = (q.exp || '') + ' ' + (help.easy || '') + ' ' + (q.point || '');
    var found = [];
    GLOSS.forEach(function (g) {
      if (g.basic) return;
      if (text.indexOf(g.t) !== -1) found.push(g);
    });
    found.sort(function (a, b) { return b.t.length - a.t.length; });
    return found.slice(0, MAX_TERMS);
  }

  function answer(i) {
    if (!quiz || quiz.answered) return;
    quiz.answered = true;
    quiz.selected = i;

    ensureToday();
    var q = BY_ID[quiz.ids[quiz.pos]];
    var ok = (i === q.answer);
    var help = HELP[q.id] || {};

    var st = stat(q.id);
    st.seen += 1;
    if (ok) st.correct += 1;
    st.last = ok ? 'correct' : 'wrong';
    state.today.answered += 1;
    if (ok) state.today.correct += 1;
    if (ok) quiz.correct += 1;

    var btns = $('choices').querySelectorAll('.choice');
    for (var k = 0; k < btns.length; k++) {
      var b = btns[k];
      b.disabled = true;
      if (k === q.answer) b.classList.add('correct');
      else if (k === i) b.classList.add('wrong');
      else b.classList.add('dim');
    }

    var v = $('verdict');
    v.className = 'verdict ' + (ok ? 'ok' : 'ng');
    v.innerHTML = '<span class="badge-ico">' + (ok ? '✓' : '×') + '</span>';
    var txt = document.createElement('span');
    txt.textContent = ok ? '正解！' : '不正解 — 正解は「' + q.choices[q.answer] + '」';
    v.appendChild(txt);

    /* やさしい解説 → くわしい解説 → ポイント → 用語 */
    if (help.easy) {
      $('easyWrap').hidden = false;
      $('easyText').textContent = help.easy;
    } else {
      $('easyWrap').hidden = true;
    }
    $('expText').textContent = q.exp;
    $('expMore').open = !help.easy;     /* やさしい解説が無い問題は詳しい解説を開いておく */

    var terms = pickTerms(q);
    var tl = $('termsList');
    tl.innerHTML = '';
    if (terms.length) {
      terms.forEach(function (g) {
        var li = document.createElement('li');
        var b = document.createElement('b');
        b.textContent = g.t;
        var s = document.createElement('span');
        s.textContent = g.d;
        li.appendChild(b);
        li.appendChild(s);
        tl.appendChild(li);
      });
      $('termsBox').hidden = false;
    } else {
      $('termsBox').hidden = true;
    }

    if (q.point) {
      $('pointText').textContent = q.point;
      $('pointRow').hidden = false;
    } else {
      $('pointRow').hidden = true;
    }

    /* この問題の範囲を学ぶ */
    var uIdx = UNIT_CAT[q.cat];
    if (uIdx !== undefined) {
      $('btnLearnTopic').hidden = false;
      $('btnLearnTopic').setAttribute('data-unit', String(uIdx));
      $('btnLearnTopic').textContent = '📖 「' + LEARN.units[uIdx].title + '」を学ぶ';
    } else {
      $('btnLearnTopic').hidden = true;
    }

    $('feedback').hidden = false;
    $('quizScore').textContent = '正解 ' + quiz.correct;
    $('quizBar').style.width = ((quiz.pos + 1) / quiz.ids.length * 100) + '%';

    var isLast = (quiz.pos === quiz.ids.length - 1);
    $('btnNext').textContent = isLast ? '結果を見る' : '次の問題へ';
    $('btnNext').classList.toggle('is-last', isLast);

    state.session = {
      ids: quiz.ids,
      pos: quiz.pos + 1,
      mode: quiz.mode,
      label: quiz.label,
      correct: quiz.correct
    };
    save();

    setTimeout(function () {
      var f = $('feedback');
      if (f && typeof f.scrollIntoView === 'function') {
        f.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 80);
  }

  function next() {
    if (!quiz || !quiz.answered) return;
    if (quiz.pos + 1 >= quiz.ids.length) {
      showResult();
      return;
    }
    quiz.pos += 1;
    renderQuestion();
    window.scrollTo(0, 0);
  }

  /* ---------------- 結果 ---------------- */
  function resultMessage(acc, total) {
    if (total === 0) return '';
    if (acc === 100) return '全問正解です。この調子で、解説の「なぜ」まで説明できるか確かめてみましょう。';
    if (acc >= 80) return 'よくできています。間違えた問題は、解説を読んで理由まで押さえると定着します。';
    if (acc >= 50) return '半分は取れています。間違えた問題を復習モードで解き直すと、次の正答率が上がります。';
    return 'まずは解説を読んで「なぜそうなるか」をつかみましょう。学ぶモードで基礎から読むと、次がぐっと楽になります。';
  }

  function showResult() {
    var total = quiz.ids.length;
    var acc = total ? Math.round(quiz.correct / total * 100) : 0;

    $('resultLabel').textContent = quiz.label;
    $('resultScore').textContent = String(quiz.correct);
    $('resultTotal').textContent = '/ ' + total;
    $('resultBar').style.width = acc + '%';
    $('resultAcc').textContent = acc + '%';
    $('resultWrong').textContent = (total - quiz.correct) + '問';
    $('resultMsg').textContent = resultMessage(acc, total);

    var w = wrongIds();
    $('btnResultReview').textContent = w.length
      ? '間違えた問題を復習する（' + w.length + '）'
      : '間違えた問題はありません';
    $('btnResultReview').disabled = (w.length === 0);

    state.session = null;
    save();

    show('result');
    window.scrollTo(0, 0);
  }

  /* ---------------- 開始メニュー ---------------- */
  function pickDaily(n) {
    var pool = DB.questions.map(function (q) {
      var st = state.perQ[q.id];
      return { id: q.id, seen: st ? st.seen : 0, r: Math.random() };
    });
    pool.sort(function (a, b) {
      if (a.seen !== b.seen) return a.seen - b.seen;
      return a.r - b.r;
    });
    return pool.slice(0, n).map(function (x) { return x.id; });
  }

  function startDaily() {
    startQuiz(shuffle(pickDaily(Math.min(GOAL, DB.questions.length))), 'daily', '今日の10問');
  }

  function startRandom() {
    var n = Math.min(20, DB.questions.length);
    startQuiz(shuffle(DB.questions.map(function (q) { return q.id; })).slice(0, n),
      'random', 'ランダム' + n + '問');
  }

  function startReview() {
    var ids = shuffle(wrongIds());
    if (!ids.length) return;
    startQuiz(ids, 'review', '復習モード');
  }

  function startCategory(id) {
    var ids = shuffle(DB.questions.filter(function (q) { return q.cat === id; })
      .map(function (q) { return q.id; }));
    startQuiz(ids, 'category', 'カテゴリ：' + CAT[id].name);
  }

  function startDifficulty(id) {
    var ids = shuffle(DB.questions.filter(function (q) { return q.diff === id; })
      .map(function (q) { return q.id; }));
    startQuiz(ids, 'difficulty', '難易度：' + DIFF[id].name);
  }

  /* ---------------- 学ぶモード ---------------- */
  function renderLearn() {
    $('learnIntro').textContent = LEARN.intro || '';
    $('learnCount').textContent = '全' + LEARN.units.length + '単元';

    var html = '';
    LEARN.units.forEach(function (u, i) {
      var nq = 0;
      (u.quizzes || []).forEach(function (qz) {
        if (qz.cat) nq += DB.questions.filter(function (q) {
          return q.cat === qz.cat && (!qz.diffs || qz.diffs.indexOf(q.diff) !== -1);
        }).length;
      });
      html += '<button type="button" class="unit-row" data-unit="' + i + '">' +
        '<span class="unit-no">' + u.no + '</span>' +
        '<span class="unit-row-main">' +
          '<span class="unit-row-title">' + esc(u.title) + '</span>' +
          '<span class="unit-row-lead">' + esc(u.lead) + '</span>' +
          '<span class="unit-row-meta">' +
            (u.sections && u.sections.length ? u.sections.length + 'つの見出し' : '') +
            (nq ? ' ・ 練習問題 ' + nq + '問' : '') +
          '</span>' +
        '</span>' +
        '<span class="chev">›</span>' +
      '</button>';
    });
    $('unitList').innerHTML = html;
    renderGlossary('');
  }

  function renderGlossary(filter) {
    var f = (filter || '').trim();
    var list = $('glossaryList');
    var shown = 0;
    var html = '';
    GLOSS.forEach(function (g) {
      if (f && g.t.indexOf(f) === -1 && g.d.indexOf(f) === -1) return;
      shown += 1;
      html += '<details class="gloss-item"><summary>' + esc(g.t) + '</summary>' +
        '<p>' + esc(g.d) + '</p></details>';
    });
    list.innerHTML = html || '<p class="gloss-empty">見つかりませんでした。</p>';
    $('glossaryCount').textContent = shown + ' / ' + GLOSS.length + '語';
  }

  function unitQuizIds(spec) {
    if (spec.ids && spec.ids.length) return shuffle(spec.ids.slice());
    if (spec.cat) {
      return shuffle(DB.questions.filter(function (q) {
        if (q.cat !== spec.cat) return false;
        if (!spec.diffs || spec.diffs.indexOf(q.diff) !== -1) return true;
        return false;
      }).map(function (q) { return q.id; }));
    }
    return [];
  }

  function openUnit(i) {
    var u = LEARN.units[i];
    if (!u) return;
    currentUnit = i;
    $('unitCrumb').textContent = '学ぶ';
    $('unitNo').textContent = String(u.no);

    var html = '';
    html += '<header class="unit-head">' +
      '<p class="unit-eyebrow">単元 ' + u.no + '</p>' +
      '<h1 class="unit-title">' + esc(u.title) + '</h1>' +
      '<p class="unit-lead">' + esc(u.lead) + '</p>' +
      (u.terms && u.terms.length
        ? '<div class="unit-tags">' + u.terms.map(function (t) {
            return '<span class="tag">' + esc(t) + '</span>';
          }).join('') + '</div>'
        : '') +
    '</header>';

    (u.sections || []).forEach(function (s) {
      html += '<section class="unit-sec">';
      if (s.h) html += '<h2 class="unit-h2">' + esc(s.h) + '</h2>';
      (s.p || []).forEach(function (p) {
        html += '<p class="unit-p">' + esc(p) + '</p>';
      });
      if (s.list) {
        html += '<ul class="unit-list-bullet">' + s.list.map(function (li) {
          return '<li>' + esc(li) + '</li>';
        }).join('') + '</ul>';
      }
      if (s.table) {
        html += '<div class="table-wrap"><table class="unit-table"><thead><tr>' +
          s.table.head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') +
          '</tr></thead><tbody>' +
          s.table.rows.map(function (r) {
            return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>';
          }).join('') +
          '</tbody></table></div>';
      }
      if (s.fig && LEARN.figures && LEARN.figures[s.fig]) {
        html += '<figure class="fig">' + LEARN.figures[s.fig] +
          (s.cap ? '<figcaption>' + esc(s.cap) + '</figcaption>' : '') + '</figure>';
      }
      html += '</section>';
    });

    if (u.analogy) {
      html += '<aside class="analogy"><p class="analogy-t">💡 ' + esc(u.analogy.t) + '</p>' +
        '<p class="analogy-p">' + esc(u.analogy.p) + '</p></aside>';
    }

    if (u.keys && u.keys.length) {
      html += '<section class="keys"><h2 class="keys-title">ここだけ覚えよう</h2><ul>' +
        u.keys.map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') +
        '</ul></section>';
    }

    var quizzes = (u.quizzes || []).map(function (qz, qi) {
      var n = (qz.mode === 'random') ? Math.min(20, DB.questions.length) : unitQuizIds(qz).length;
      if (!n) return '';
      return '<button type="button" class="btn btn-primary unit-quiz" data-quiz-i="' + qi + '">' +
        esc(qz.label) + '（' + n + '問）</button>';
    }).join('');
    if (quizzes) {
      html += '<section class="unit-cta"><h2 class="h2">問題で確かめる</h2>' + quizzes + '</section>';
    }

    var prev = i > 0 ? '<button type="button" class="btn btn-ghost unit-nav" data-nav="' + (i - 1) + '">← 前の単元</button>' : '';
    var nextU = i < LEARN.units.length - 1
      ? '<button type="button" class="btn btn-ghost unit-nav" data-nav="' + (i + 1) + '">次の単元 →</button>' : '';
    html += '<nav class="unit-nav-row">' + prev + nextU + '</nav>';

    $('unitBody').innerHTML = html;

    /* 単元内の問題ボタン */
    var qbtns = $('unitBody').querySelectorAll('.unit-quiz');
    for (var k = 0; k < qbtns.length; k++) {
      qbtns[k].addEventListener('click', function () {
        var u2 = LEARN.units[currentUnit];
        var spec = u2 && u2.quizzes ? u2.quizzes[Number(this.getAttribute('data-quiz-i'))] : null;
        if (!spec) return;
        if (spec.mode === 'random') { startRandom(); return; }
        var ids = unitQuizIds(spec);
        if (!ids.length) return;
        startQuiz(ids, 'unit', '単元' + u2.no + '：' + u2.title);
      });
    }
    var navs = $('unitBody').querySelectorAll('.unit-nav');
    for (var n = 0; n < navs.length; n++) {
      navs[n].addEventListener('click', function () {
        openUnit(Number(this.getAttribute('data-nav')));
        window.scrollTo(0, 0);
      });
    }

    show('unit');
    window.scrollTo(0, 0);
  }

  function openLearn() {
    renderLearn();
    show('learn');
    window.scrollTo(0, 0);
  }

  /* ---------------- イベント ---------------- */
  function bind() {
    $('btnDaily').addEventListener('click', startDaily);
    $('btnRandom').addEventListener('click', startRandom);
    $('btnReview').addEventListener('click', startReview);
    $('resumeCard').addEventListener('click', resumeQuiz);
    $('learnCard').addEventListener('click', openLearn);

    $('catList').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-cat]') : null;
      if (!btn) return;
      startCategory(btn.getAttribute('data-cat'));
    });

    $('diffList').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-diff]') : null;
      if (!btn) return;
      startDifficulty(btn.getAttribute('data-diff'));
    });

    $('btnLearnBack').addEventListener('click', function () {
      show('home');
      renderHome();
      window.scrollTo(0, 0);
    });

    $('unitList').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-unit]') : null;
      if (!btn) return;
      openUnit(Number(btn.getAttribute('data-unit')));
    });

    $('glossarySearch').addEventListener('input', function () {
      renderGlossary(this.value);
    });

    $('btnUnitBack').addEventListener('click', openLearn);

    $('btnQuit').addEventListener('click', function () {
      show('home');
      renderHome();
      window.scrollTo(0, 0);
    });

    $('btnHint').addEventListener('click', function () {
      if (this.hidden) return;
      var box = $('hintBox');
      var open = box.hidden;
      box.hidden = !open;
      this.setAttribute('aria-expanded', open ? 'true' : 'false');
      this.textContent = open ? '💡 ヒントを閉じる' : '💡 ヒントを見る';
    });

    $('btnLearnTopic').addEventListener('click', function () {
      var i = Number(this.getAttribute('data-unit'));
      if (!isNaN(i)) openUnit(i);
    });

    $('btnNext').addEventListener('click', next);

    $('btnResultHome').addEventListener('click', function () {
      show('home');
      renderHome();
      window.scrollTo(0, 0);
    });

    $('btnResultLearn').addEventListener('click', openLearn);

    $('btnResultReview').addEventListener('click', startReview);

    $('btnResultAgain').addEventListener('click', function () {
      if (!lastConfig) return;
      startQuiz(shuffle(lastConfig.ids), lastConfig.mode, lastConfig.label);
    });

    $('btnReset').addEventListener('click', function () {
      if (!window.confirm('学習の記録（正答率・復習リスト・続き）をすべて消します。よろしいですか？')) return;
      try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
      state = defaultState();
      save();
      renderHome();
    });

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && !$('screen-home').hidden) renderHome();
    });
  }

  /* ---------------- 起動 ---------------- */
  bind();
  renderHome();
  show('home');
})();
