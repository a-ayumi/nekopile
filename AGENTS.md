# NEKOPILE — AI へのルール

> 猫を落として合体させ、デッキと首輪チャーム（タグ）を育てて「おおねこ様（K）」を目指す、手描きカートゥーン調の物理合体ローグライク・デッキビルダー。

## コマンド
- `npm run dev` — 開発サーバー
- `npm run build` — 型チェック + 本番ビルド（作業の区切りごとに必ず通す）
- `npm run typecheck` — 型チェックのみ

## 構成
- `index.html` — スマホ縦画面・PC 両対応の厚紙ステッカー風レイアウト＆モーダル（猫ショップ / トリミング / いたずらペナルティ / 図鑑 / 結果）
- `src/style.css` — 4種の切替可能カラーパレット（SUNNY / BERRY / MATCHA / MIDNIGHT）・太インク枠＆ハードシャドウ・紙テクスチャ・レスポンシブ UI
- `src/data/palettes.ts` — キュレーションされたカラーパレット定義（背景・箱・インク・アクセント・13種の猫カラー）
- `src/data/cats.ts` — 13段階（A〜K）のオリジナル猫種（形状：丸・楕円・カプセル・雲など・サイズ・おさかな報酬・特徴パーツ）＋特性（Traits 13種）＋トレーナーカード＋首輪チャーム（Tags 12種）＋お仕置き（Disciplines 6種）
- `src/game/sound.ts` — Web Audio API シンセ効果音（落下・着地・サイズ別合体音・シャーッ・レジ音・ミュート切替）
- `src/game/renderer.ts` — 揺らぐ手描きインク線（Boiling Line）・Squash & Stretch・表情アニメ・異形状シルエット・パーティクル・落下ガイド線を描画する 2D Canvas レンダラー
- `src/game/engine.ts` — Matter.js 2D 物理・合体判定・10秒オーバーフロー判定・手札/山札/捨て札循環・特性＆タグのシナジー評価・猫ショップ・トリミング・ペナルティ・デバッグ入口 `window.__nekopile`
- `src/main.ts` — カードのドラッグ＆ドロップ操作（上戻しキャンセル対応）・UI 同期・ツールチップ・パレット切替・各モーダル描画
- `tools/test/verify.py` — Playwright 自動検証＆スマホ（390×844）/ PC（1280×800）撮影スクリプト

## ルール
- デザインはすべてオリジナル。手描きカートゥーン＋厚紙ステッカー＋キュレーション配色の魅力を独自に表現する
- スマホ縦画面（390×844）と PC（1280×800）の両方で快適にドラッグ落下・視認できること
- 外部文字列を `innerHTML` に入れない（DOM 生成＋`textContent` を基本とする）
- 見た目を変えたらスクリーンショットを撮って自分の目で確認する

## 共通のノウハウ（hub から・2026-12-27）
- ゲーム作りの共通のやり方は hub（a-ayumi/hub）の `resources/gamedev/kit/`（正本。README の 13 か条から）。クラウドで読むときは hub をつなぐ
  - iPhone アプリにする: `08_iPhoneアプリにする.md`／素材・効果音・紹介動画・宣伝: `09_素材と音と宣伝.md`／つまずいたら: `07_失敗と学び.md`／手戻り・セキュリティ・課金・iOS の注意: `10_手戻り・セキュリティ・課金・iOSの学び.md`／App Store・Google Play の決まり: `11_ストアの決まりとベストプラクティス（Apple・Google）.md`
- **1 PR = 1 テーマ**。出した PR にあとからコミットを足さない（追加は新しい PR）。作業の最初に前の PR がマージされたか調べる
- 報告は「変えたこと → 確かめたこと → **確かめていないこと** → 次」
- 同じミスを 2 回したら `docs/lessons.md`（失敗図鑑）に 1 行足す。作業の最初に読む。ほかのゲームでも効くことは hub の kit `07_失敗と学び.md` にも書き戻す
- 同じやり方の再試行は 3 回まで。だめなら原因を調べ直すか別の方法へ。それでもだめなら、試したことと結果を書いて人に聞く
- 大きめの変更は、作った会話とは別の会話（か `/code-review`）で見てもらう
- 直してもらうときは技法の名前で頼む（「長すぎる関数を関数の抽出で分けて」など）。直す前に今の動きをテストで固定する
- ブラウザ・アプリ・Mac の操作など、Claude Code でできることは全部 Claude Code でやる（やり方は hub の `resources/ai-tools/20261227_ClaudeCodeでできる操作は全部任せる（ブラウザ・アプリ・Mac）.md`）。**マージは自動**（確かめが通ったら AI が main に取り込む）
- Apple・Google のベストプラクティスで取り入れられること（2026-12-27 調べ）: まず PWA に（`manifest.webmanifest`・Service Worker）→ Google Play へ・`prefers-reduced-motion`
- 見た目を上げたいときは hub の `resources/gamedev/kit/templates/仕上げのお願い文.md` を頼みごとの下に貼る（自分の画面を撮って直し続ける・続けたコマでちらつきを見る・新しいサブエージェントに批評させる）
- 外の部品・道具は、お金がかかる・登録が要る・外のサーバーに送る物は基本 NG（例外で OK: Gemini API・Google Flow・画像の生成・公式のもの）。中身を読んで確かめた物だけ（ダウンロードして手元で使うのは良い）。NG でも良さそうな物は、決まりに合う代わりと比較の表で見せて利用者が選ぶ。確かめ方は hub の `.claude/skills/repo-scout/`
- 入れてあるスキル（2026-12-29・hub の kit/skills が正本）: `.claude/skills/`（Claude Code）と `.agents/skills/`（Antigravity）に同じ物。仕様→計画→少しずつ作る→直す→見直し→速さ→安全→出す（addyosmani/agent-skills）と gemini-api-dev（Gemini API を使うとき）と ui-ux-pro-max（メニュー・設定・結果画面の見た目と使いやすさ）と 会話・シナリオ用の reader-sim（初見の読者）・character-sim（キャラが何を知っているか）・story-memory・style-creator（口調の癖）・humanizer-ja（AI くささを削る）。直すときは hub を直して配り直す
