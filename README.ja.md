<img src="./assets/automotive-ai-skills-logo.svg" alt="Automotive AI Skills logo" width="96" align="right">

# 🚗 Automotive AI Skills（自動車AIスキル集）

警告灯、故障コード、見積もり、中古車。お金を払う前に、確かめることと聞くことが分かります。ChatGPTやClaudeに貼り付ける質問文も作れます。**無料・会員登録なし。**

**赤い警告灯がついた方：** [すぐすること](./docs/car-stopped.ja.md#赤い警告灯)<br>**車が動かない方：** [電話する順番](./docs/car-stopped.ja.md)<br>**エンジンがかからない方：** [1分で確かめる](./docs/car-does-not-start.ja.md)<br>**パンクした方：** [まずすること](./docs/flat-tire.ja.md)

<div class="cta-row">
<a class="btn btn-primary" href="https://shoka-jp.github.io/automotive-ai-skills/tools/vehicle-brief.ja.html">チェックリストを作る&nbsp;→</a>
<a class="btn btn-ghost" href="https://shoka-jp.github.io/automotive-ai-skills/cars/README.ja.html">車種別のリコールを見る&nbsp;→</a>
</div>

[English](./README.md) | **日本語** | [Español](./README.es.md)

## 困りごとから選ぶ

- [**車が動かない・パンクした・赤い警告灯がついた**](./docs/car-stopped.ja.md)<br>先に安全な所に止めます。点滅する警告灯、煙、ブレーキの異常も同じです。電話する順番と、来てもらう前に聞くこと。
- [**オレンジや黄色の警告灯・変な音・いつもと違う**](https://shoka-jp.github.io/automotive-ai-skills/tools/symptom-card.ja.html)<br>分かるものを押すだけで、整備工場で見せるカードができます。
- [**故障コードを言われた（P0420など）**](https://shoka-jp.github.io/automotive-ai-skills/tools/trouble-codes.ja.html)<br>番号を入れると、車が気づいたこと、お金をかける前に見られる所、整備工場で聞くことが分かります。
- [**故障コードを見てみたい**](https://shoka-jp.github.io/automotive-ai-skills/tools/obd2-reader.ja.html)<br>練習用の車なら、ブラウザーですぐに試せます。自分の車にはアダプタが必要で、iPhoneでは読めません（実験中）。
- [**リコールの対象か調べたい**](./docs/recall-lookups.ja.md)<br>車台番号を、メーカーのページに入力します。
- [**修理や車検の見積もりをもらった**](./docs/before-you-say-yes.ja.md)<br>「お願いします」と言う前に聞く、6つの質問。
- [**車検が近い**](./docs/ja/shaken-checklist.md)<br>自分で確かめられる所と、費用に入っているもの。
- [**中古車を買いたい**](https://shoka-jp.github.io/automotive-ai-skills/tools/vehicle-brief.ja.html?task=buy)<br>売主に聞くことと、見る所のチェックリスト。
- [**もうすぐ契約する・店に車を売る**](./docs/before-you-sign.ja.md)<br>サインの前に書いてもらうことと、契約の後で困ったときの相談先。
- [**AIに相談したい**](#スキル一覧)<br>20のスキルから選んで、ChatGPTやClaudeに貼り付けます。

故障診断・整備・修理・カスタムなどを助ける[20のAIスキル](#スキル一覧)もあります。ClaudeやCodex、Cursor、Copilot、Gemini CLIに[インストール](#インストール)できます。

## チェックリストを作る

どの車でも作れます。

1. 車種と目的を選びます。目的は、中古車の購入・症状・リコール記録・整備計画・見積もり・車の売却の6つです。
2. 売主や整備工場に聞くことと、その車に合うリコールなどの資料を読みます。型式や製造年が分かれば、入力すると絞り込めます。
3. チェックリストをコピーか印刷して、現車確認や整備の相談に持って行きます。AIに聞くときは、質問文をコピーしてChatGPTやClaudeなどに貼り付けます。

例：[N-BOXのチェックリストを作る](https://shoka-jp.github.io/automotive-ai-skills/tools/vehicle-brief.ja.html?vehicle=nbox&task=buy&market=Japan) · [N-BOXのリコールと購入前の確認点](https://shoka-jp.github.io/automotive-ai-skills/cars/nbox.ja.html)

[![チェックリストを作る4つの手順：車を選ぶ、リコールを見る、聞くことが分かる、持って行くかAIに聞く](./assets/vehicle-brief-overview.ja.svg)](https://shoka-jp.github.io/automotive-ai-skills/tools/vehicle-brief.ja.html)

**診断機は不要です。** 入力内容は送信されず、書いた内容が自動で保存されることもありません。できたチェックリストの車種・目的・売られた国・型式・年だけは、再読み込みしても消えないように、開いているタブに残ります。保存を選ぶと端末にファイルが作成されます。共有リンクに含めるのは、車種・目的と、日本向けの車という指定だけです。チェックリストのページ自体は、AIでの診断も、公式サイトでのリコールの照会も行いません。

日本の中古車でよく見る車種の一部には、メーカーと国土交通省の公式ページで確認したリコールなどの資料が付きます（順次追加中）。それ以外の車でも、共通の手順でチェックリストを作れます。日本で販売された車なら、まず[メーカーのリコール対象検索](./docs/recall-lookups.ja.md)に案内し、型式ごとの公式リコール一覧へのリンクも付けます。[品質と限界](./docs/quality.ja.md) · [車種をリクエスト](https://github.com/shoka-jp/automotive-ai-skills/issues/new?template=vehicle-request.yml)

役立ったら、GitHubの **Star** で保存・応援していただけると嬉しいです。確認できた事例や訂正も歓迎します。

## 概要

**自動車の診断・整備・修理・カスタマイズ・車両所有**に関するAIスキルのオープンソースコレクションです。初心者からプロの整備士まで幅広く活用できます。

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/shoka-jp/automotive-ai-skills/blob/main/LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](./CONTRIBUTING.md)
[![Contributor Covenant](https://img.shields.io/badge/Contributor%20Covenant-2.1-4baaaa.svg)](./CODE_OF_CONDUCT.md)
[![CI](https://github.com/shoka-jp/automotive-ai-skills/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/shoka-jp/automotive-ai-skills/actions/workflows/ci.yml)

大規模言語モデル（LLM）はガレージでも十分に役立ちます。ただし、それは適切な構造・文脈・限界の認識を持ってプロンプトを与えた場合に限ります。本リポジトリはその構造を「**スキル**」としてパッケージ化したものです。厳選されたプロンプトフレームワーク、ワークフロー、ガードレールにより、汎用AIアシスタントを自動車特化のアシスタントに変えます。

各スキルには以下が定義されています。

- **できること**（機能一覧と、正直な限界の明記）
- **使い方**（推奨ワークフローと、提供すべき車両情報）
- **そのまま使えるプロンプト例**

スキルは**プラットフォーム非依存**です。Claude、ChatGPT、ローカルモデルなど、十分な能力を持つAIアシスタントであればどれでも利用できます。ドキュメント主体のため、利用にコードは不要です。ほかの自動車向けスキル集と迷っている場合は、[違いと使い分け](./docs/alternatives.ja.md)をご覧ください。

## 特徴

- 🔧 診断・修理・整備・購入・カスタム・EV・ディーゼル・旧車・フリート・タイヤ・トラック・板金塗装・牽引・オーディオ・バイク・整備受付・見積もり・販売説明・リコール確認をカバーする**20のスキル**
- 📋 助言の前に適切な車両情報を集める**構造化ワークフロー**
- ⚠️ **安全第一の設計** — 全スキルが限界を明記し、安全に関わる作業は専門家に委ねる方針
- 🧩 **スキル間の連携** — トラブルシュート → 診断 → 修理 → 予防整備へと引き継ぎ可能
- 🌍 **プラットフォーム非依存** — インストール不要
- 📖 **初心者にもプロにも有用** — 初めてのオイル交換からヘッドガスケット交換まで
- 🤝 **コントリビューション歓迎** — 新スキル作成ガイドとテンプレートを用意

## スキル一覧

すべてのスキルに日本語版があります（下表のリンクは日本語版です。各ページから英語版に切り替えられます）。

| スキル | 内容 |
|---|---|
| 🔧 [Mechanic Assistant（整備士アシスタント）](./skills/mechanic-assistant/README.ja.md) | 修理手順、トルク値、工具、システム解説 |
| 🔌 [OBD-II Diagnostic Assistant（OBD-II診断）](./skills/obd2-diagnostic-assistant/README.ja.md) | 故障コード、フリーズフレーム、ライブデータの解釈 |
| 📅 [Vehicle Maintenance Planner（整備計画）](./skills/vehicle-maintenance-planner/README.ja.md) | 車両に合わせた予防整備スケジュールと費用計画 |
| 🔍 [Used Car Inspector（中古車チェック）](./skills/used-car-inspector/README.ja.md) | 購入前チェックリスト、注意サイン、価格交渉支援 |
| 🩺 [Vehicle Troubleshooting（症状別トラブルシュート）](./skills/vehicle-troubleshooting/README.ja.md) | 異音・漏れ・振動・警告灯からの原因絞り込み |
| 🏁 [Vehicle Customization Advisor（カスタム相談）](./skills/vehicle-customization-advisor/README.ja.md) | 改造計画、フィッティング計算、施工順序、車検・法規面の注意 |
| ⚡ [EV Assistant（EVアシスタント）](./skills/ev-assistant/README.ja.md) | 充電戦略、バッテリー健全性、航続距離、EV特有の整備 |
| 🏍️ [Motorcycle Mechanic（バイク整備）](./skills/motorcycle-mechanic/README.ja.md) | 二輪の整備・診断、キャブ/FI、バルブ、サスセッティング |
| 🛢️ [Diesel Specialist（ディーゼル専門）](./skills/diesel-specialist/README.ja.md) | コモンレール、DPF/EGR/アドブルー、グロープラグ、ターボ |
| 🕰️ [Classic Car Restorer（旧車レストア）](./skills/classic-car-restorer/README.ja.md) | ポイント点火、キャブレター、錆診断、絶版部品の調達 |
| 🚛 [Fleet Manager（フリート管理）](./skills/fleet-manager/README.ja.md) | 複数車両の整備スケジュール、コスト追跡、稼働計画 |
| 🛞 [Tire & Wheel Advisor（タイヤ&ホイール）](./skills/tire-wheel-advisor/README.ja.md) | パンク、サイズ計算、フィッティング、夏冬戦略、摩耗診断、TPMS |
| 🚚 [Commercial Vehicle & Truck Assistant（商用車・トラック）](./skills/commercial-vehicle-assistant/README.ja.md) | エアブレーキ、運行前点検、固縛、重量の基礎 |
| 🎨 [Body & Paint Assistant（板金・塗装）](./skills/body-paint-assistant/README.ja.md) | へこみ・傷の評価、修理方法の選択、色合わせ、DIYの限界 |
| 🪝 [Towing & Trailer Advisor（牽引・トレーラー）](./skills/towing-trailer-advisor/README.ja.md) | ヒッチ、垂直荷重、トレーラー配線とブレーキ、蛇行予防 |
| 🔊 [Car Audio & Electronics Assistant（オーディオ・電装）](./skills/car-audio-electronics/README.ja.md) | ヘッドユニット、アンプ、ドラレコ、12V配線の規律、CANの限界 |
| 📝 [Service Intake Assistant（整備受付）](./skills/service-intake-assistant/README.ja.md) | 症状の聞き取り、申告と確認結果の区別、整備士への申し送り |
| 🧾 [Repair Estimate Reviewer（修理見積もりレビュー）](./skills/repair-estimate-reviewer/README.ja.md) | 修理見積もりの作業範囲・根拠・計算・確認事項を比較 |
| 🏷️ [Used Car Listing Assistant（中古車販売説明）](./skills/used-car-listing-assistant/README.ja.md) | 裏付けのある仕様・状態・価格内訳から中古車の掲載原稿を作成 |
| 📣 [Vehicle Recall Checker（リコール確認）](./skills/vehicle-recall-checker/README.ja.md) | 公式照会先、個別車両への適用、改修済みの根拠と未確認事項を整理 |

## 日本のユーザー向けコンテンツ

- 🚗 [車種別のリコールと購入前の確認点](https://shoka-jp.github.io/automotive-ai-skills/cars/README.ja.html) — 日本仕様の車のリコールなどを1車種1ページで。対象の製造年と、購入前に最初に確かめることも載せています。
- 🆘 [車が動かなくなったら](./docs/car-stopped.ja.md) — 高速道路や旅行先での故障、バッテリー上がり、雪で動けないときに。電話する順番と、業者が出発する前に聞く4つのこと、請求で困ったときの相談先。印刷して車に入れておけます。
- 🔋 [エンジンがかからないとき](./docs/car-does-not-start.ja.md) — 電話の前に1分で確かめること、バッテリーが上がったときに言うことと、つないではいけないとき、交換と言われたときに聞くこと。
- 🛞 [タイヤがパンクしたとき](./docs/flat-tire.ja.md) — まずすること、釘を抜かない理由、応急修理キットとスペアタイヤを使う前に確かめること、直せるか・何本替えるかを店で聞く質問。
- 🧾 [見積もりに「お願いします」と言う前に](./docs/before-you-say-yes.ja.md) — 車検や修理を頼む前に聞く6つの質問。店の人に画面を見せるか、印刷して答えを書き込めます。
- ✍️ [サインの前に書いてもらうこと](./docs/before-you-sign.ja.md) — 中古車を買うとき、店に車を売るときに読み上げる質問と、注文書や契約書に入れてもらう一文。困ったときの相談先も載せています。
- 📗 [日本のユーザー向けガイド](./docs/ja/japan-guide.md) — 米国向け記述の読み替え表、軽自動車・国内中古車市場での使い方、用語対訳
- ✅ [車検前セルフチェックリスト](./docs/ja/shaken-checklist.md) — 車検（継続検査）前の点検項目と、AIスキルとの組み合わせ方
- 💬 会話例の日本語版 — [P0420の診断](./examples/obd2-p0420-diagnosis.ja.md) / [中古車チェック](./examples/used-car-inspection.ja.md) / [キャッチアップ整備計画](./examples/maintenance-catchup-plan.ja.md)
- 📝 受付・販売の実践会話例 — [再現しない症状の受付](./examples/service-intake-intermittent.ja.md) / [診断料充当を含む見積比較](./examples/repair-estimate-scope-credit.ja.md) / [追加情報に応じた販売文の修正](./examples/used-car-listing-evidence.ja.md)。いずれも架空の教材です。
- 🗃️ [既知問題データベース(日本語ガイド)](./data/known-issues/README.ja.md) — 車種別の既知問題の投稿方法と[日本語テンプレート](./data/known-issues/TEMPLATE.ja.md)。軽自動車・国内専売車のエントリを特に募集中

[ブラウザーで練習用の車を読む](https://shoka-jp.github.io/automotive-ai-skills/tools/obd2-reader.ja.html) — インストール・登録・車は不要。結果とAIへの質問文を、ボタン1つでコピーできます。アダプタがあれば、自分の車も読めます（パソコンのChromeかEdge、AndroidのChrome。実験中です）。[MCPデモを自分で実行する手順](./docs/try-obd2-mcp.ja.md)には、コマンド・取得結果・検証範囲を掲載しています。

## インストール

読むだけならインストール不要です([`skills/`](./skills/) または[Webサイト](https://shoka-jp.github.io/automotive-ai-skills/README.ja.html)を閲覧)。より深く統合する場合:

### Claude Code(プラグイン — 推奨)

Claude Code(2.1.275以降。Gitも必要です)の中で:

```text
/plugin install automotive-ai-skills --marketplace shoka-jp/automotive-ai-skills
```

それより古い場合は、`/plugin marketplace add shoka-jp/automotive-ai-skills` のあとに `/plugin install automotive-ai-skills@automotive-ai-skills` を実行します。

全20スキルがネイティブスキル(各フォルダの`SKILL.md`)としてインストールされ、車の質問をすると自動で発動します。スキル自体は何も送信しません。中身は文章と車のデータで、検索用のスクリプトもオフラインで動きます。あなたが書いた内容は、ふだんの会話と同じようにClaudeに送られます。

### Claudeのアプリ(claude.ai・Claude Desktop)

**20個のスキルを一度に入れる方法**(Web版かデスクトップ版で):

1. サイドバーの**Plugins**(プラグイン。新しいデザインの画面では**Explore**の中)か、[claude.ai/plugins](https://claude.ai/plugins)を開き、**Add → Add marketplace**(マーケットプレイスの追加)を選びます。
2. `shoka-jp/automotive-ai-skills`(または完全なアドレス `https://github.com/shoka-jp/automotive-ai-skills`)を入力し、プラグイン **automotive-ai-skills** を追加します。
3. 車について質問します。合う場面でClaudeがスキルを使います。スマートフォンの会話でも使えます。`/` を入力して自分で選ぶこともできます。

手順は、[新しいPluginsのページ](https://claude.com/changelog/plugins-page-on-enterprise-plans)(英語)についてAnthropicが2026年12月までに出した説明に沿ったもので、アプリではまだ試していません。ボタンの名前は英語の画面のものです。違うところがあれば[教えてください](https://github.com/shoka-jp/automotive-ai-skills/issues/new/choose)。TeamとEnterpriseでは、マーケットプレイスを追加できるのは、ふつう、組織のオーナー(管理者)だけです。スキルを使うには、コード実行をオンにしておく必要があります(**設定 → 機能**)。

**使いたいスキルだけを入れる方法：** v1.6.0以降の各[リリース](https://github.com/shoka-jp/automotive-ai-skills/releases/latest)には、スキルごとのZIP(例：`obd2-diagnostic-assistant.zip`)があります。スキルの指示と、英語・日本語・スペイン語のガイドが入っています。ダウンロードして、**Plugins → Add → Upload plugin**(アップロード)で指定します。サイドバーに**カスタマイズ**と出ている場合は、**カスタマイズ → スキル**です。

最初の3つ：`vehicle-troubleshooting`(車の調子がおかしい)、`repair-estimate-reviewer`(修理や車検の見積もりをもらった)、`vehicle-recall-checker`(リコールを調べる)。中古車を買うなら `used-car-inspector`、警告灯や故障コードなら `obd2-diagnostic-assistant` も入れます。

ZIPを自分で作る場合は `python scripts/package_skills.py`(Python 3とPyYAML)を実行すると `dist/claude-ai/` に出力されます。ZIPの中の `SKILL.md` の説明文は200文字以内です。元の説明文が長いスキルでは、`skill.yaml` の短い `claude_ai_description` を使います。

### Codex・Cursor・GitHub Copilot・Gemini CLIなどのエージェント

スキルはオープンな[Agent Skills](https://agentskills.io)形式に沿っているため、多くのコーディングエージェントで読み込めます。次の1行で、パソコンにあるエージェントにまとめて導入できます(Node.js 22.20以降が必要)。

```bash
npx skills add shoka-jp/automotive-ai-skills
```

[skills CLI](https://github.com/vercel-labs/skills)が導入先のエージェントとスキルを尋ねます。今のプロジェクトではなくユーザー全体に入れるには `-g`、1つだけ入れるには `--skill obd2-diagnostic-assistant` を付けます。各スキルのフォルダは単体で完結しているので(`SKILL.md` とREADME)、1つだけでも使えます。このCLIは別のプロジェクトで、匿名の利用データを収集します。止めるには環境変数 `DISABLE_TELEMETRY=1` または `DO_NOT_TRACK=1` を設定します([収集される内容](https://github.com/vercel-labs/skills/blob/main/docs/troubleshooting.md#telemetry)、英語)。

- **OpenAI Codex：** 上のコマンド(`-a codex`)を使うか、スキルのフォルダを `~/.agents/skills/` にコピーします。クローン内で `codex` を起動すると `AGENTS.md` も読み込まれます。詳しくは[Codexガイド](./integrations/codex.md)(英語)。
- **Gemini CLI：** `gemini skills install https://github.com/shoka-jp/automotive-ai-skills.git --path skills`

### 実車を読む: obd2-mcp 🔌

このスキル集は「知識」レイヤーです。姉妹プロジェクトの [**obd2-mcp**](https://github.com/shoka-jp/obd2-mcp) は「道具」レイヤー — 安価なELM327アダプタ経由で、AIが実車の故障コード・ライブデータ・フリーズフレームを直接読めるMCPサーバーです(モック車両同梱なのでハードウェアなしでも試せます):

**Claude Desktop：** [obd2-mcpの最新リリース](https://github.com/shoka-jp/obd2-mcp/releases/latest)から `.mcpb` ファイルをダウンロードして開くだけで導入できます。**Claude Code：** `/plugin install obd2-mcp --marketplace shoka-jp/obd2-mcp` と入力します（Claude Code 2.1.275以降。GitとNode.js 22または24も必要です）。**その他のMCPクライアント：** [始め方を選ぶ](https://github.com/shoka-jp/obd2-mcp/blob/main/README.ja.md#始め方を選ぶ) — `npx` でリリースパッケージを登録（Git不要）するか、ソースからビルドします。ガイド付きプロンプト `check_engine_light` は[OBD-II診断アシスタント](./skills/obd2-diagnostic-assistant/README.ja.md)と、`used_car_check` は[Used Car Inspector](./skills/used-car-inspector/README.ja.md)と組み合わせて使えます（[使い方](https://github.com/shoka-jp/obd2-mcp/blob/main/docs/used-car-check.md#日本語)）。

**実車で使うとき：** アダプタを挿してイグニッションをONにし、Claudeに「つないで」と頼むだけです。ポート名は不要です。先に[アダプタの選び方](https://github.com/shoka-jp/obd2-mcp/blob/main/docs/adapters.md#日本語)を確認してください。iPhone用として売られていることが多いBluetooth LE専用品は、Claude Desktopの拡張機能でもClaude Codeのプラグインでも使えません。

### コマンドでチェックリストを作る

Node.js 22以降と本リポジトリがあれば、コマンドから同じチェックリストをオフラインで作成できます。

```sh
node scripts/vehicle_brief.mjs --vehicle JF3 --market Japan --year 2019 --lang ja --format checklist --omit-notes > checklist.txt
```

`--omit-notes` は履歴・相談内容を省略した旨の表示に置き換えます。車種や型式などは残ります。出力形式を指定しない場合は従来どおりAI質問文です。[CLIの使い方とオプション](./docs/vehicle-brief-cli.ja.md)。

### その他

```bash
git clone https://github.com/shoka-jp/automotive-ai-skills.git
```

- **Claude Projects / カスタムGPT:** スキルのREADMEを指示欄に貼り付け([テンプレート](./integrations/claude-project-template.md))
- **APIアプリケーション / エージェントフレームワーク:** ルーティングには各スキルの`skill.yaml`、知識本体にはREADMEを利用

## 使い方

1. 状況に合った**スキルを選ぶ**（上の一覧を参照）
2. スキルの**推奨ワークフローを読む** — 集めるべき情報（車両情報、症状、測定値）が書かれています
3. **プロンプト例をコピー**し、自分の車両情報に合わせて修正する
4. **対話的に進める** — 一問一答ではなく、結果を報告しながら絞り込む設計です
5. **Limitations（限界）の節を尊重する** — 安全に関わる数値は必ず純正資料で確認し、リスクの高い作業は専門家に依頼してください

## リポジトリ構成

```text
automotive-ai-skills/
├── README.md                 # 英語版README
├── README.ja.md              # このファイル
├── LICENSE                   # MITライセンス
├── CONTRIBUTING.md           # コントリビューションガイド
├── CODE_OF_CONDUCT.md        # 行動規範
├── CHANGELOG.md              # 変更履歴
├── SECURITY.md               # セキュリティポリシー
├── docs/                     # ガイド・FAQ・免責事項
│   └── ja/                   # 日本向け: 車検チェックリスト、日本ユーザーガイド
├── data/known-issues/        # 車種別の既知問題データベース（コミュニティ投稿）
├── cars/                     # 車種ごとのページ（data/ から自動作成）
├── examples/                 # 会話例（日英）
├── integrations/             # Claude Projectテンプレート、統合システムプロンプト
└── skills/                   # 20スキル（各フォルダに README.md / README.ja.md / SKILL.md / skill.yaml）
```

## ロードマップ

- [x] ディーゼル専門スキル（コモンレール、DPF/EGR/SCR）
- [x] 旧車レストアスキル（ポイント点火、キャブレター、錆診断）
- [x] フリート管理スキル（複数車両のスケジュール・コスト管理）
- [x] タイヤ＆ホイールアドバイザースキル
- [x] スキル本文の日本語翻訳（全20スキル完了）
- [x] エージェントフレームワーク向けの構造化スキル定義（各スキルの `skill.yaml`）
- [x] 会話例（examples/）の日本語翻訳
- [x] 車種別既知問題データベースの受け皿（[`data/known-issues/`](./data/known-issues/)、テンプレート+初回エントリ。**投稿募集中!**）
- [x] 連携サンプル（[`integrations/`](./integrations/)：Claude Projectテンプレート、統合システムプロンプト）
- [x] 商用車・トラックスキル（エアブレーキ、運行前点検、固縛）
- [x] 板金・塗装スキル（へこみ評価、色合わせ、DIYの限界）
- [x] 既知問題データベースの拡充（BMW・トヨタ・スバル・ホンダ・日産・マツダ・三菱・スズキ・ダイハツ）、すべて日英対応・拡充中。**投稿は継続募集中**
- [x] 他言語への展開開始 — スペイン語README（[README.es.md](./README.es.md)）。スキル本文の翻訳はコミュニティ主導
- [x] 牽引・トレーラースキル（ヒッチ、垂直荷重、配線、蛇行予防）
- [x] カーオーディオ・電装スキル（ヘッドユニット、12V配線の規律、CANの基礎）
- [x] スキル本文のスペイン語翻訳を開始 — 全20スキル完了。訳の修正はコントリビューター歓迎
- [x] 既知問題データの構造化フォーマット（[`data/known-issues/index.yaml`](./data/known-issues/index.yaml)）
- [x] 全スキルのスペイン語対応完了
- [ ] キャンピングカー居住設備スキル（水回り、ガス、サブバッテリー、ソーラー）
- [ ] 溶接・製作基礎スキル（安全第一、外注すべき境界）

## コントリビューション

新スキルの追加、既存スキルの改善、誤りの修正、翻訳、会話例の追加を歓迎します。

**開発に参加する：** [初めての方向けIssue](https://github.com/shoka-jp/automotive-ai-skills/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22)から選べます。[貢献ガイド](./CONTRIBUTING.md)もご覧ください。ドキュメント修正・テスト・質問を日本語でも歓迎します。スペイン語での質問や訳の修正も歓迎します。質問や使い方の共有は[Discussions](https://github.com/shoka-jp/automotive-ai-skills/discussions)へどうぞ。[感想・質問を送る](https://github.com/shoka-jp/automotive-ai-skills/issues/new?template=first-experience.yml)（GitHub上で公開されます）。

- [CONTRIBUTING.md](./CONTRIBUTING.md) — 手順、スタイルガイド、PRチェックリスト
- [スキル作成ガイド](./docs/skill-authoring-guide.md) — 新スキルに必要な構成
- [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)

## 安全に関する免責事項

これらのスキルは一般的な自動車情報を提供するものであり、**専門的な助言ではありません**。車両の作業は安全に直結するシステムを含みます。数値・仕様は必ず純正整備書で確認し、ブレーキ・ステアリング・エアバッグ（SRS）・燃料・高電圧系の作業は、少しでも不安があれば資格を持つ専門家に依頼してください。詳細は[安全免責事項](./docs/safety-disclaimer.ja.md)を参照してください。

## プロジェクトを応援する

役立った方は、次の方法で開発を応援していただけます。

- [開発者をフォロー](https://github.com/shoka-jp)して、自動車 × AIの開発をチェックする。
- リポジトリをStarして保存したり、必要としている人に紹介する。
- [Issue](https://github.com/shoka-jp/automotive-ai-skills/issues)で、試した手順・期待した結果・実際の結果を共有する。ログから車台番号などの個人情報を取り除いてください。
- [GitHub Sponsors](https://github.com/sponsors/shoka-jp)でオープンソース活動を支援する。

## ライセンス

[MIT](https://github.com/shoka-jp/automotive-ai-skills/blob/main/LICENSE) © 2026 Sho Kamakura

> **注:** 本翻訳は英語版READMEを基にしています。内容に差異がある場合は英語版が優先されます。
