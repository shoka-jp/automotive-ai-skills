---
title: ほかの自動車向けAIスキル集との違い
description: Automotive AI Skillsと、公開されているほかの自動車向けスキル集を、各プロジェクトの自己説明だけをもとに日付付きで比べ、用途に合うものを選べるようにしたページ。
lang: ja
locale: ja_JP
---
# ほかの自動車向けスキル集との違い

[English](./alternatives.md) | **日本語** | [Español](./alternatives.es.md)

このリポジトリは、車を所有する人、整備する人、売買する人、修理する人のためのものです。「自動車向けスキル」を名乗る公開プロジェクトはほかにもありますが、その多くは想定する読み手が違います。自動車メーカーや部品メーカーの技術者、あるいは車両データを必要とする開発者です。このページは、どれを選ぶかの参考にしてください。

> **このページの書き方について。** 下の表は、各プロジェクトのREADMEやスキルファイル、GitHubのリポジトリ情報（2026年12月3日時点）の自己説明だけをもとにしています。ほかのプロジェクトはどれもインストールも実行もしていないため、品質の評価ではありません。スター数は変わるので目安としてご覧ください。誤りや古い記述があれば[issue](https://github.com/shoka-jp/automotive-ai-skills/issues)でお知らせください。

## 一覧

| プロジェクト | 想定する利用者（自己説明） | 内容 | アカウントやキー | ライセンス |
|---|---|---|---|---|
| **Automotive AI Skills**（このリポジトリ） | 車の持ち主、DIYをする人、売買する人、整備士、車両管理者 | 診断・メンテナンス・修理・購入・EVなどの20スキル。英語・日本語・スペイン語 | 不要 | MIT |
| [jherrodthomas/automotive-skills-suite](https://github.com/jherrodthomas/automotive-skills-suite)（約2,900スター） | 自動車の開発チーム | 152スキル（作成用76と、それぞれに対応する確認用76）。ISO 26262、ISO/SAE 21434、SOTIF、AIAG-VDAの品質手法、Automotive SPICE、AUTOSAR、UDS診断の設計などで求められる表計算形式の成果物を作る | READMEに記載なし | MIT |
| [shawnsehy/AutomotiveClaudeSkills](https://github.com/shawnsehy/AutomotiveClaudeSkills)（5スター） | 自動車メーカー、Tier 1・Tier 2の部品メーカー、AWSパートナー、基盤エンジニア | AWSの自動車・製造業向け7分野（コネクテッド、製造、サプライチェーンなど）に沿ったスキル定義、エージェント設計、ワークフロー | AWSのサービスを前提とした設計 | MIT |
| [drivly/auto-dev-skill](https://github.com/drivly/auto-dev-skill)（20スター） | 車両データを必要とする開発者やエージェント | Auto.devのデータAPI（販売中の車両、VINの解析、写真、諸元、リコール、支払い計算）を使うスキルと、CLI・MCPサーバー・SDK | 必要。READMEには無料プラン（VIN解析・販売車両・写真、月1,000回まで）と、その他のAPI向けの有料プランが記載されている | MIT |
| [personamanagmentlayer/pcl](https://github.com/personamanagmentlayer/pcl) の `automotive-expert`（リポジトリ全体で47スター） | 自動車向けソフトウェアの開発者 | 大きなライブラリの中の1スキル。コネクテッドカー、車両管理、テレマティクス、ADAS、車載ソフトウェアを扱う | スキルファイルに記載なし | Apache-2.0 |
| [a5c-ai/babysitter](https://github.com/a5c-ai/babysitter/tree/main/library/specializations/domains/science/automotive-engineering) の `automotive-engineering`（リポジトリ全体で約1,950スター。2026-12-04 に確認） | 車両とそのサブシステムを開発するエンジニア | エージェントを統制するツールのプロセス集に含まれる1分野。プロセス定義が25本（ISO 26262 の機能安全、AUTOSAR の実装、ADAS 機能の開発、バッテリーシステムの設計、型式認証など）、エージェント定義が15、スキルファイルが25 | この分野の README に記載なし | MIT |

## 汎用のスキル集に含まれる、持ち主向けのスキル

大きな汎用スキル集の中には、車の持ち主向けのスキルをいくつか含むものがあります。上の表のプロジェクトよりも、このリポジトリの題材に近いものです。確認の方法は同じで、スキルファイルとリポジトリ情報（2026年12月3日時点）だけを読み、インストールも実行もしていません。

| スキル集 | 車に関する部分 | ライセンス |
|---|---|---|
| [jeffreytse/grimoire-core](https://github.com/jeffreytse/grimoire-core/tree/main/skills/automotive)（9スター） | `automotive` という分野に16スキル（購入、EV、メンテナンス、故障診断）。例：`diagnose-check-engine-light`、`diagnose-brake-system-problem`、`run-pre-purchase-inspection`、`design-ev-charging-setup`。READMEは、grimoireというツールの公式スキルパッケージで、多くの分野にわたる1,000以上のスキルがあると説明している。このページのために読んだ1つのスキルファイル（エンジン警告灯のもの）には、根拠とする規格や団体の名前が書かれている | MIT |
| [clawic/skills](https://github.com/clawic/skills/tree/main/skills/car) の `car`（リポジトリ全体で23スター） | 「Car」という1スキル。説明文によると購入、メンテナンス、車のトラブル時の対応を扱い、警告灯の一覧表と長距離運転前のチェックリストがある。リポジトリはOpenClaw向けのスキル集と自己説明している | MIT |
| [mohitagw15856/pm-claude-skills](https://github.com/mohitagw15856/pm-claude-skills)（約1,600スター） | リポジトリの説明にある約1,300スキルのうち、車に関するものが数個。主にお金と書類の話題：`auto-repair-estimate-decoder`、`mechanic-quote-decoder`、`used-car-decoder`、`car-lease-decoder`、`car-buying-negotiation`、`car-tco`、`vehicle-maintenance-schedule`。見積もり用スキルのファイルには、見積もりの文面をもとに作業し、車の診断はしないと書かれている | MIT |

## どれを選ぶか

- **目の前の車について相談したい**（警告灯、異音、整備計画、中古車の確認、修理見積もりの確認など）：このリポジトリが向いています。[はじめに](./getting-started.ja.md)からどうぞ。
- **上の汎用スキル集をすでに使っていて、車の話題は1つだけ必要**：そのスキル集に入っている車向けスキルで足りるかもしれません。そこに無い話題は、このリポジトリのスキルを足して補えます。どれを使う場合も、安全に関わる作業（ブレーキ、エアバッグ、ステアリング、EVの高電圧系）はメーカーの整備書や資格のある整備士に確認してください。
- **自動車メーカーや部品メーカーで、安全論証、FMEA、サイバーセキュリティ分析などの開発成果物を作る**：上の開発者向けスキル集がその用途のために作られています。このリポジトリは扱っていません。
- **販売車両やVIN、価格のデータをAPIで取得するアプリを作る**：Auto.devのようなデータAPI型のスキルが合います。このリポジトリのスキルは外部サービスを呼び出しません。あなたが伝えた内容と、あなた自身が調べた資料をもとに進めます。
- **自分の車の故障コードやライブデータをAIに読ませたい**：スキルだけでなく道具が必要です。一度だけ故障コードを見て、好きなAIに貼り付けるなら、アダプタとChromeかEdgeがあれば、[ブラウザーのページ](../tools/obd2-reader.ja.html)で読めます（本物のアダプタでは、まだだれも試していません）。AIに車を直接読ませるなら、姉妹プロジェクトの[obd2-mcp](https://github.com/shoka-jp/obd2-mcp/blob/main/README.ja.md)と、その[OBD-IIのMCPサーバーの選び方](https://github.com/shoka-jp/obd2-mcp/blob/main/docs/alternatives.md#日本語)をご覧ください。

これらは併用できます。スキルは文章による指示なので、仕事用に開発者向けのスキル集を入れ、自分の車にはこのスキル集を使う、という使い分けができます。

## このリポジトリがしないこと

- スキルは、車、診断機、リコールのデータベースには接続しません。故障コード、症状、記録はあなたが用意します。
- メーカーの整備書、公式のリコール照会、資格のある整備士の代わりにはなりません。[安全に関する注意](./safety-disclaimer.ja.md)をご覧ください。
- 車両開発の規格、認証、製造は扱いません。

## 掲載していないもの

第三者のカタログにだけ掲載されていて、2026年12月3日に元のリポジトリを開けなかったスキルや、カタログに書かれたスキルファイルがリポジトリ内に見つからなかったスキルは、一次資料で内容を確認できないため載せていません。
