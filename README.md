# 放射線技師クイズ

診療放射線技師を目指す人のための、解説つき四択クイズです。スマホで空き時間に解けます。

- 全66問（基礎22・応用22・国家試験22）
- 7カテゴリ：放射線物理学／X線・CT画像技術／MRI／核医学（PET・SPECT）／放射線管理・防護／解剖・生理／医療機器の安全管理
- **CT・MRI画像の見方（imaging.html）**：本物のCT・MRIに近い画像（`assets/imaging/`）で脳・胸の横断像をCT／T1／T2で切り替えて白黒を見くらべる（画像の組織をタップで理由が出る）。断面の向きとR/Lのルール、読影ミニクイズ12問、画像の異常（病気）の場所を直接タップして当てる「病気どこだ？」クイズ8問
- **学ぶモード（ゼロからわかる入門ガイド）**：全11単元。たとえ話・SVG図・表・「ここだけ覚えよう」で基礎から読める。各単元からそのまま練習問題へ
- **用語ミニ辞典**：70語を検索して引ける
- 1問ごとに、答える前の「💡 ヒント」と、回答後の「やさしく言うと」「くわしい解説」「この解説の用語」（自動で拾って意味を表示）
- 1問ごとに正誤と解説（なぜそうなるか、国家試験でのポイント）を表示
- 学習の記録（正答率・カテゴリ別正答率・解いた問題数・間違えた問題・前回の続き）をブラウザに保存
- 間違えた問題だけを解き直す復習モード、ランダム出題、今日の10問

## 構成

```
index.html         画面
imaging.html       CT・MRI画像の見方（白黒くらべ／断面ガイド／読影クイズ／病気どこだ？）
css/style.css      スタイル（白基調＋1色アクセント）
css/imaging.css    imaging.html 用のスタイル
js/questions.js    問題データ
js/help.js         ヒント・やさしい解説・用語辞典
js/learn.js        学ぶモードの本文と図（SVG）
js/imaging.js      CT・MRI画像の切り替え・タップ解説・断面ガイド・読影クイズ・病気どこだ？クイズ
assets/imaging/    CT・MRI学習用画像（WebP 768×768・17枚）
js/app.js          出題・採点・保存・学ぶモードの処理
```

ビルドは不要です。`index.html` をブラウザで開けば動きます（ファイルを直接開いても可）。

## 問題を追加するには

`js/questions.js` の `questions` 配列に1件足すだけです。

```js
{
  id: "phy-a5",             // 重複しないID
  cat: "phy",               // phy / img / mri / nuc / pro / ana / saf
  diff: "applied",          // basic / applied / national
  q: "問題文",
  choices: ["A", "B", "C", "D"],
  answer: 2,                // 正解の番号（0〜3）
  exp: "解説文",
  point: "覚えるポイント"    // 省略可
}
```

カテゴリや難易度を増やすときは、同じファイルの `categories` / `difficulties` に追加します。

## ヒント・やさしい解説を追加するには

`js/help.js` の `QUIZ_HELP` に問題IDをキーにして足します（無い問題はヒント非表示・詳しい解説のみで動きます）。

```js
"phy-b1": {
  hint: "答える前に見る考え方のヒント（答えは言わない）",
  easy: "回答後に最初に出す、かみ砕いた解説"
}
```

解説に出てくる用語は `QUIZ_GLOSSARY` の見出しと自動で照合され、回答後に意味が表示されます。

## 学ぶモードの単元を追加・編集するには

`js/learn.js` の `LEARN_DATA.units` に1件足します。`sections` に `p`（段落）・`list`・`table`・`fig`（`figures` のキー）を並べ、`keys` が「ここだけ覚えよう」、`quizzes` が単元末の問題ボタンです。

```js
{
  id: "u12", no: 12, title: "単元名", lead: "1行の説明",
  terms: ["用語"],
  sections: [{ h: "見出し", p: ["..."], fig: "emwave", cap: "図の説明" }],
  analogy: { t: "たとえて言うと", p: "..." },
  keys: ["..."],
  quizzes: [{ label: "この単元の基本問題", cat: "phy", diffs: ["basic"] }]
}
```

## 配備

ビルド不要の静的サイトなので、そのまま静的ホスティングに置けます。

- Cloudflare Pages（Direct Upload）: https://radiation-quiz.pages.dev
- Render（Static Site・Publish Directory `.`）: https://radiation-quiz.onrender.com

参照はすべて相対パス（`css/style.css`、`js/app.js` など）なので、ルート配信・サブパス配信のどちらでもそのまま動きます。

GitHub Pages は 2026-11-19 に停止しました（Settings → Pages の Source を `None`）。
