# 既知問題データベース

[English](./README.md) | **日本語**

**車種別の既知問題と確認事項**を収録しています。対象の型式・製作時期・仕向けを確認し、AIへの質問や購入前の確認に使うための資料です。

各エントリは「1つのプラットフォーム(車種/世代/エンジン)の1つの問題」を1つのMarkdownファイルで記述します。AIとの会話にスキルと一緒に貼り付けて使うことも、購入検討者・オーナーがそのまま読むこともできます。

## 使い方

1. 自分の車両に合うエントリを探します(ファイル名は `<メーカー>-<型式または車種>-<問題>.md`)。
2. 質問と一緒にエントリをAIとの会話に貼り付けます — 例:現車確認の前に [Used Car Inspector](../../skills/used-car-inspector/README.ja.md) と組み合わせる。
3. エントリは**検証すべき手がかり**であって判決ではありません。生産時期による仕様変更や仕向け差により、個々の車両では状況が異なることがあります。

## エントリの投稿方法

[`TEMPLATE.ja.md`](./TEMPLATE.ja.md)(英語で書く場合は [`TEMPLATE.md`](./TEMPLATE.md))をコピーし、全セクションを埋めます。[`index.yaml`](./index.yaml) に行を追加し、出典を確認した資料は [`vehicle-profiles.yaml`](../vehicle-profiles.yaml) の対象車の `entry_ids` にも書きます。`python scripts/build_brief_data.py` を実行してからPRを出してください。要件:

- **1ファイル1問題。** 複数の問題はファイルを分けてください。
- **起こりうることから書き始める。**「問題の内容」の最初の文は、題名のすぐ下に来ます。乗る人に何が起こりうるかを先に書き、原因はその後に書きます。
- **範囲を正確に。** 年式、エンジン型式、仕向け。「BMWのタイミングチェーン」では広すぎ、「2015年頃以前に生産されたN20エンジン」が適切です。
- **症状は観察可能な形で。** 壊れる部品名だけでなく、オーナーが聞ける・見える・測れることを書いてください。
- **頻度は正直に。** 届出台数は故障台数ではありません。裏付けがなければ発生率は不明と明記し、全車が故障すると断定しません。
- **修理内容と費用の根拠を明記。** 検証できる見積りがあれば地域・通貨・時点を添えます。なければ不明とし、金額を作らず見積り取得を案内してください。リコールと保証延長を区別し、個別適用を確認します。
- **一次資料を優先。** メーカー・行政のURL、届出番号、確認日を記載し、対象範囲の限定や訂正も反映します。体験談は公表済みの事実と区別し、著作物を転載しません。
- **排ガス装置・安全装置の無効化に関するエントリは受け付けません**([CONTRIBUTING.md](../../CONTRIBUTING.md) 参照)。

日本語エントリはファイル名を `.ja.md` にしてください。日本市場固有の車種(軽自動車、国内専売車)のエントリは特に歓迎です — 海外にデータが少なく、価値が高い領域です。

## 現在のエントリ

1台の車について知りたいときは、[車種別のリコールと購入前の確認点](../../cars/README.ja.md)が便利です（日本仕様の車を1車種1ページ）。最後にある[コミュニティ資料](#コミュニティ資料)は、出典をまだ確認していません。

### 出典を確認した資料（メーカー別）

車種名の順に並べています。製造年と型式は、その行の車全体のものです。型式ごとの正確な製作期間は、各資料で確かめてください。届出には、ここにない車種や型式、対象の部品に交換した別の車も載っていることがあります。2つのメーカーの車が対象の届出は、両方の表に載せています。

<!-- Made by scripts/build_brief_data.py. Do not edit: change the entry or index.yaml, then run it again. -->

[トヨタ](#トヨタ) · [日産](#日産) · [ホンダ](#ホンダ) · [マツダ](#マツダ) · [スバル](#スバル) · [スズキ](#スズキ) · [三菱](#三菱) · [ダイハツ](#ダイハツ) · [ジープ](#ジープ)

#### トヨタ

| 車種 | 届出（届出年）と起こること |
|---|---|
| スバル BRZ ZC6・トヨタ 86 ZN6・XV・インプレッサ・フォレスターほか、2012〜2020年製<br>ZN6, ZC6, SKE, GTE | リコール 5434（2024年）、4994（2021年）：[低圧燃料ポンプのリコール（走行中にエンストのおそれ）](./subaru-low-pressure-fuel-pump.ja.md)([EN](./subaru-low-pressure-fuel-pump.md)) |
| 86／スバル BRZ、2012〜2013年製<br>ZN6, ZC6 | リコール 4361（2018年）：[バルブスプリングのリコール（走行中にエンストのおそれ）](./toyota-86-subaru-brz-valve-spring.ja.md)([EN](./toyota-86-subaru-brz-valve-spring.md)) |
| アクア NHP10・シエンタ ハイブリッド NHP170G（2018年製）<br>NHP10, NHP10H, NHP170G | リコール 4522（2019年）：[DC-DCコンバーターのリコール（補機バッテリーが充電されず、走れなくなるおそれ）](./toyota-aqua-nhp10-sienta-nhp170g-dc-dc-converter.ja.md)([EN](./toyota-aqua-nhp10-sienta-nhp170g-dc-dc-converter.md)) |
| アクア、ヴォクシー・ノア・エスクァイア・シエンタのハイブリッド車、2011〜2022年製<br>NHP10, NHP10H, NHP170G, ZWR80G, ZWR80W | サービスキャンペーン：[ブレーキアクチュエータのサービスキャンペーン（ブレーキの補助が弱まるおそれ）](./toyota-aqua-nhp10-brake-actuator.ja.md)([EN](./toyota-aqua-nhp10-brake-actuator.md)) |
| アクア、ヴォクシー・ノア・エスクァイア・シエンタのハイブリッド車（2020〜2021年製）<br>NHP10, NHP170G, ZWR80G, ZWR80W | リコール 4966（2021年）：[電力変換モジュールのリコール（一時的に動力を失うおそれ）](./toyota-aqua-voxy-sienta-hybrid-power-module.ja.md)([EN](./toyota-aqua-voxy-sienta-hybrid-power-module.md)) |
| シエンタ 170系、2015〜2021年製<br>NSP170G, NSP172G, NCP175G, NHP170G | リコール 5416（2023年）：[パーキングブレーキのボルトとピラーのクリップのリコール（パーキングブレーキが使えなくなる・走行中に電動スライドドアが開くおそれ）](./toyota-sienta-170-parking-brake-pillar-clip.ja.md)([EN](./toyota-sienta-170-parking-brake-pillar-clip.md)) |
| シエンタ ハイブリッド NHP170G、2015〜2022年製 | リコール 5131（2022年）、4521（2019年）：[カウルルーバーのリコール（激しい雨で水が入り、エンジンが壊れるおそれ）](./toyota-sienta-nhp170g-cowl-louver-water.ja.md)([EN](./toyota-sienta-nhp170g-cowl-louver-water.md)) |
| プリウス ZVW50/<wbr>ZVW51/<wbr>ZVW55、2015〜2018年製 | リコール 4327（2018年）：[エンジンルーム配線のリコール（ショートによる火災のおそれ）](./toyota-prius-zvw50-engine-wiring.ja.md)([EN](./toyota-prius-zvw50-engine-wiring.md)) |
| プリウス ZVW50/<wbr>ZVW51/<wbr>ZVW55、2015〜2016年製 | リコール 3905（2016年）：[駐車ブレーキケーブルのリコール（駐車ブレーキが働かなくなるおそれ）](./toyota-prius-zvw50-parking-brake.ja.md)([EN](./toyota-prius-zvw50-parking-brake.md)) |
| ヴォクシー・ノア・エスクァイア 80系、2013〜2021年製<br>ZRR80G, ZRR80W, ZRR85G, ZRR85W, ZWR80G, ZWR80W | リコール 5404（2023年）、4830・4683（2020年）：[低圧燃料ポンプのリコール（走行中にエンストするおそれ）](./toyota-voxy-noah-esquire-80-fuel-pump.ja.md)([EN](./toyota-voxy-noah-esquire-80-fuel-pump.md)) |
| ヴォクシー・ノア・エスクァイア 80系、2013〜2018年製<br>ZWR80G, ZWR80W, ZRR80G, ZRR80W, ZRR85G, ZRR85W | リコール 4567（2019年）：[ハイブリッド車の燃料ポンプと前席のリコール（エンストや、走行中に背もたれが倒れるおそれ）](./toyota-voxy-noah-esquire-80-hybrid-pump-front-seats.ja.md)([EN](./toyota-voxy-noah-esquire-80-hybrid-pump-front-seats.md)) |
| ヴォクシー・ノア・エスクァイア 80系のガソリン車（2019年8月〜9月製）<br>ZRR80G, ZRR80W, ZRR85G, ZRR85W | リコール 4625（2019年）：[後席シートベルトのリコール（ベルトがロックしないおそれ）](./toyota-voxy-noah-esquire-80-rear-seat-belts.ja.md)([EN](./toyota-voxy-noah-esquire-80-rear-seat-belts.md)) |
| ヴォクシー・ノア・エスクァイア・シエンタ・プリウス（2015年製）<br>ZVW50, ZVW51, ZVW55, NSP170G, NSP172G, NCP175G, NHP170G, ZRR80G, ZRR80W, ZRR85G, ZRR85W, ZWR80G | リコール 4264・4185（2018年）：[エアバッグのセンサーのリコール（エアバッグが正常に作動しないおそれ）](./toyota-voxy-noah-sienta-prius-airbag-sensors.ja.md)([EN](./toyota-voxy-noah-sienta-prius-airbag-sensors.md)) |

#### 日産

| 車種 | 届出（届出年）と起こること |
|---|---|
| e-POWER車・リーフ、2017〜2023年製<br>HE12, SNE12, HC27, HFC27, P15 | リコール 5352（2023年）：[ビークルコントロールモジュールのリコール（クルーズコントロール終了直後に意図せず加速するおそれ）](./nissan-epower-vcm-cruise-control.ja.md)([EN](./nissan-epower-vcm-cruise-control.md)) |
| セレナ C26/<wbr>FC26/<wbr>NC26/<wbr>FNC26、2010〜2016年製 | リコール 5268（2023年）：[ECOモーターのベアリングのリコール（エンジン停止・火災のおそれ）](./nissan-serena-c26-eco-motor-bearing.ja.md)([EN](./nissan-serena-c26-eco-motor-bearing.md)) |
| セレナ C26系 スマートシンプルハイブリッド車（HC26/<wbr>HFC26）、2012〜2016年製 | リコール 5269（2023年）：[ECOモーターのリコール（エンジン停止のおそれ）](./nissan-serena-c26-hybrid-eco-motor-bearing.ja.md)([EN](./nissan-serena-c26-hybrid-eco-motor-bearing.md)) |
| セレナ C26系 スマートシンプルハイブリッド車（HC26/<wbr>HFC26）、2012〜2013年製 | リコール 4770（2020年）：[CVTのリコール（走れなくなるおそれ）](./nissan-serena-c26-hybrid-cvt-belt.ja.md)([EN](./nissan-serena-c26-hybrid-cvt-belt.md)) |
| セレナ C26系・ノート E12（2013年7月〜11月製作）ほか<br>C26, NC26, FNC26, HC26, HFC26 | リコール 3595（2015年）：[エンジンのスタートボタンのリコール（走行中にエンジンが止まるおそれ）](./nissan-serena-c26-note-e12-start-button.ja.md)([EN](./nissan-serena-c26-note-e12-start-button.md)) |
| セレナ C26系（スマートシンプルハイブリッド車を除く）、2010〜2016年製<br>C26, NC26, FNC26, FC26, FPC26, FNPC26 | リコール 4517（2019年）、4164（2017年）：[電源分配器のリコール（ショートによる火災のおそれ）](./nissan-serena-c26-power-distributor.ja.md)([EN](./nissan-serena-c26-power-distributor.md)) |
| セレナ e-POWER（C27）、2017〜2021年製<br>HC27, HFC27 | リコール 5351（2023年）：[エンジンルームハーネスのリコール（走行中にモーターが止まるおそれ）](./nissan-serena-c27-epower-engine-harness.ja.md)([EN](./nissan-serena-c27-epower-engine-harness.md)) |
| セレナC26系、2010〜2016年製<br>C26, FC26, NC26, FNC26, HC26, HFC26, FPC26, FNPC26 | リコール 3803（2016年）：[バックドアのガスステーのリコール（さびて破裂するおそれ）](./nissan-serena-c26-back-door-gas-stay.ja.md)([EN](./nissan-serena-c26-back-door-gas-stay.md)) |
| セレナC26系、2010〜2014年製<br>NC26, FNC26, C26, FC26, HC26, HFC26 | リコール 3476（2014年）、3248（2013年）、2897（2012年）：[燃料装置のリコール（燃料漏れ、厳しい寒さでエンストのおそれ）](./nissan-serena-c26-fuel-sensor-pump.ja.md)([EN](./nissan-serena-c26-fuel-sensor-pump.md)) |
| セレナC26系（アイドリングストップなし）、2010〜2016年製<br>C26, FC26, NC26, FNC26, FPC26, FNPC26 | リコール 5379（2023年）：[オルタネータープーリーのリコール（エンジン停止・火災のおそれ）](./nissan-serena-c26-alternator-pulley.ja.md)([EN](./nissan-serena-c26-alternator-pulley.md)) |
| 三菱 eKワゴン・日産 デイズ、2019〜2020年製<br>B33W, B36W, B43W, B46W | リコール 4956（2021年）、4735（2020年）：[エンジン制御プログラムのリコール2件（ブレーキの補助が弱まる・遅れるおそれ）](./mitsubishi-ek-nissan-dayz-brake-booster-vacuum.ja.md)([EN](./mitsubishi-ek-nissan-dayz-brake-booster-vacuum.md)) |
| 三菱 eKワゴン・日産 デイズ（ハイブリッドシステム非搭載車）、2019〜2024年製<br>B33W, B36W, B43W, B46W | リコール 5912（2026年）：[オルタネータープーリーのリコール（エンジン停止・プーリー脱落のおそれ）](./mitsubishi-ek-nissan-dayz-alternator-pulley.ja.md)([EN](./mitsubishi-ek-nissan-dayz-alternator-pulley.md)) |
| ノート e-POWER（E12）、セレナ e-POWER（C27）、キックス（P15）、2016〜2022年製<br>HE12, SNE12, HC27, HFC27, P15 | リコール 5350（2023年）：[ブローバイホースのリコール（走行中にモーターが止まるおそれ）](./nissan-epower-blowby-hose.ja.md)([EN](./nissan-epower-blowby-hose.md)) |

#### ホンダ

| 車種 | 届出（届出年）と起こること |
|---|---|
| N-BOX JF3/<wbr>JF4、2017〜2020年製 | リコール 5423（2023年）：[低圧燃料ポンプのリコール（走行中にエンストのおそれ）](./honda-nbox-jf3-jf4-fuel-pump.ja.md)([EN](./honda-nbox-jf3-jf4-fuel-pump.md)) |
| N-BOX JF5/<wbr>JF6、2023〜2024年製 | 改善対策 711（2025年）：[ブレーキ制御プログラムの改善対策（始動直後にペダルが重くなるおそれ）](./honda-nbox-jf5-jf6-vsa-brake-program.ja.md)([EN](./honda-nbox-jf5-jf6-vsa-brake-program.md)) |
| N-BOX・N-WGN・N-ONE の4WD、2026年製<br>JF6, JH4 | リコール 5927（2026年）：[リヤアクスルビーム溶接部のリコール（右後輪が傾くおそれ）](./honda-n-series-rear-axle-beam.ja.md)([EN](./honda-n-series-rear-axle-beam.md)) |
| N-BOX・N-WGN・N-VAN・N-ONE、2017〜2024年製<br>JF3, JF4, JF5, JF6, JH3, JH4 | リコール 5613（2025年）：[排気ガス再循環装置（EGR）のリコール（走行中にエンストのおそれ）](./honda-n-series-egr-pipe.ja.md)([EN](./honda-n-series-egr-pipe.md)) |
| N-BOX・フィット・フリード・N-WGN・ヴェゼル・ステップワゴンほか、2017〜2020年製<br>JF3, JF4, GK3, GK4, GK5, GP5, GP6, GB5, GB6, GB7, GB8, RU1, RU2, RU3, RU4, JH1, JH2, JH3, JH4, RP1, RP2, RP3, RP4, RP5 | リコール 5823（2026年）：[低圧燃料ポンプのリコール作業のやり直し（ガソリン漏れのおそれ）](./honda-fuel-pump-recall-rework.ja.md)([EN](./honda-fuel-pump-recall-rework.md)) |
| N-WGN JH1〜JH4、2017、2019〜2020年製<br>JH1, JH2, JH3, JH4 | リコール 5423（2023年）：[低圧燃料ポンプのリコール（走行中にエンストのおそれ）](./honda-nwgn-jh-fuel-pump.ja.md)([EN](./honda-nwgn-jh-fuel-pump.md)) |
| オデッセイ・N-BOX JF4・N-WGN JH4ほか、2017〜2020年製<br>JF4, JH4 | リコール 5667（2025年）：[燃料ポンプのリコール作業で異品のパッキン（満タン時に燃料漏れのおそれ）](./honda-fuel-pump-wrong-packing.ja.md)([EN](./honda-fuel-pump-wrong-packing.md)) |
| ステップワゴン RK系、2009〜2015年製<br>RK1, RK2, RK5, RK6 | メーカー資料：[振動の診断前に変速機を特定する](./honda-rk-stepwgn-cvt-judder.ja.md)([EN](./honda-rk-stepwgn-cvt-judder.md)) |
| ステップワゴン RP1〜RP4・フリード GB5/<wbr>GB6、2015〜2018年製<br>GB5, GB6, RP1, RP2, RP3, RP4 | リコール 4274（2018年）：[ブレーキマスターシリンダーのリコール（止まるまでの距離が延びるおそれ）](./honda-stepwgn-freed-brake-master-cylinder.ja.md)([EN](./honda-stepwgn-freed-brake-master-cylinder.md)) |
| ステップワゴン RP1〜RP5、2017〜2019年製<br>RP1, RP2, RP3, RP4, RP5 | リコール 5423（2023年）：[低圧燃料ポンプのリコール（走行中にエンストのおそれ）](./honda-stepwgn-rp-fuel-pump.ja.md)([EN](./honda-stepwgn-rp-fuel-pump.md)) |
| ステップワゴン・フィット・ヴェゼル・シビック（2019年8月〜9月製作）<br>GK3, GK4, GK5, GK6, GP5, GP6, RU1, RU2, RU3, RU4, RP1, RP2, RP3, RP4, RP5 | リコール 4755（2020年）：[後席シートベルトのリコール（ベルトがロックしないおそれ）](./honda-rear-seat-belt-retractor.ja.md)([EN](./honda-rear-seat-belt-retractor.md)) |
| ステップワゴン（RK系・RP系）・N-BOX+、2009〜2018年製<br>RK1, RK2, RK5, RK6, RP1, RP2, RP3, RP4, RP5 | 改善対策 614（2021年）、558（2018年）：[テールゲートを支えるステーの改善対策（後ろのドアが突然下がるおそれ）](./honda-stepwgn-nbox-plus-tailgate-stay.ja.md)([EN](./honda-stepwgn-nbox-plus-tailgate-stay.md)) |
| フィット GK3〜GK6／GP5〜GP6、2017〜2019年製<br>GK3, GK4, GK5, GK6, GP5, GP6 | リコール 5423（2023年）：[低圧燃料ポンプのリコール（走行中にエンストのおそれ）](./honda-fit-gk-gp-fuel-pump.ja.md)([EN](./honda-fit-gk-gp-fuel-pump.md)) |
| フィット・フリード・ヴェゼル・ステップワゴンのハイブリッド車ほか、2013〜2022年製<br>GP5, GP6, GB7, GB8, RU3, RU4, RP5 | 改善対策 693（2024年）、683・684・661・662（2023年）：[ブレーキオペレーティングシミュレーターの改善対策（ペダルが重くなるおそれ）](./honda-brake-operating-simulator.ja.md)([EN](./honda-brake-operating-simulator.md)) |
| フィット・ヴェゼルのハイブリッド車（i-DCD、2014年10月までに製作）<br>GP5, GP6, RU3, RU4 | リコール 3630（2015年）、3457・3391・3312（2014年）、3278・3254（2013年）：[変速機・クラッチ・エンジンのリコール（発進できない、急に発進する、エンジンが止まるおそれ）](./honda-idcd-dct-judder.ja.md)([EN](./honda-idcd-dct-judder.md)) |
| フィット・ヴェゼル・フリードのハイブリッド車（i-DCD）、2013〜2018年製<br>GP5, GP6, GB7, GB8, RU3, RU4 | サービスキャンペーン：[1速のサービスキャンペーンとクラッチの保証期間延長（発進できなくなるおそれ）](./honda-idcd-first-gear-clutch.ja.md)([EN](./honda-idcd-first-gear-clutch.md)) |
| フリード／フリード+ GB5〜GB8、2017〜2019年製<br>GB5, GB6, GB7, GB8 | リコール 5423（2023年）：[低圧燃料ポンプのリコール（走行中にエンストのおそれ）](./honda-freed-gb5-gb8-fuel-pump.ja.md)([EN](./honda-freed-gb5-gb8-fuel-pump.md)) |
| ヴェゼル RU1〜RU4、2017〜2019年製<br>RU1, RU2, RU3, RU4 | リコール 5423（2023年）：[低圧燃料ポンプのリコール（走行中にエンストのおそれ）](./honda-vezel-ru-fuel-pump.ja.md)([EN](./honda-vezel-ru-fuel-pump.md)) |

#### マツダ

| 車種 | 届出（届出年）と起こること |
|---|---|
| CX-5 KE2・アテンザ GH、2007〜2015年製<br>KE2FW, KE2AW, GH5AS, GH5AW, GH5FS, GH5FW, GHEFS, GHEFW | リコール 3877（2016年）：[リアゲートのガスステーのリコール（さびて破裂するおそれ）](./mazda-cx5-atenza-gh-rear-gate-gas-stay.ja.md)([EN](./mazda-cx5-atenza-gh-rear-gate-gas-stay.md)) |
| CX-5 KE2系（ディーゼル車）、2012〜2016年製<br>KE2FW, KE2AW | リコール 3997（2017年）：[インジェクタの密封不良とオイルストレーナの詰まりのリコール（エンジンの焼き付き・エンストのおそれ）](./mazda-cx5-ke2-injector-seal-oil-strainer.ja.md)([EN](./mazda-cx5-ke2-injector-seal-oil-strainer.md)) |
| CX-7 ER3P・アテンザ（GH系）、2006〜2009年製<br>ER3P, GH5FP, GH5FS, GH5FW, GHEFP, GHEFS, GHEFW, GH5AP, GH5AS, GH5AW | リコール 4291（2018年）、3938（2016年）：[助手席のタカタ製エアバッグのリコール（インフレータが壊れるおそれ）](./mazda-cx7-atenza-gh-takata-passenger-airbag.ja.md)([EN](./mazda-cx7-atenza-gh-takata-passenger-airbag.md)) |
| RX-8 SE3P、2003〜2008年製 | リコール 4045（2017年）：[燃料ポンプのパイプと前輪ロアアームのボールジョイントのリコール（火災・走行不能のおそれ）](./mazda-rx8-se3p-fuel-pump-ball-joint.ja.md)([EN](./mazda-rx8-se3p-fuel-pump-ball-joint.md)) |
| RX-8 SE3P・アテンザ（GG系・GY系）、2002〜2008年製<br>SE3P, GG3P, GG3S, GGEP, GGES, GY3W, GYEW | リコール 4594・4595（2019年）、3769（2016年）、3585・3580（2015年）：[運転席または助手席のタカタ製エアバッグのリコール（インフレータが壊れるおそれ）](./mazda-rx8-atenza-gg-gy-takata-airbags.ja.md)([EN](./mazda-rx8-atenza-gg-gy-takata-airbags.md)) |
| RX-8 SE3P・アテンザ（四輪駆動車）、2003〜2012年製<br>SE3P, GG3P, GH5AP, GH5AS, GH5AW | リコール 5013（2021年）、3916（2016年）：[燃料タンクのポンプリングのリコール（燃料漏れ・火災のおそれ）](./mazda-rx8-atenza-fuel-tank-pump-ring.ja.md)([EN](./mazda-rx8-atenza-fuel-tank-pump-ring.md)) |
| RX-8・アテンザ・CX-7、2002〜2012年製<br>SE3P, ER3P, GG3P, GG3S, GGEP, GGES, GY3W, GYEW, GH5AP, GH5AS, GH5AW, GH5FP, GH5FS, GH5FW, GHEFP, GHEFS, GHEFW | リコール 5920（2026年）：[交換済みの助手席エアバッグ用インフレータの再リコール（容器が壊れるおそれ）](./mazda-rx8-atenza-cx7-airbag-inflator.ja.md)([EN](./mazda-rx8-atenza-cx7-airbag-inflator.md)) |

#### スバル

| 車種 | 届出（届出年）と起こること |
|---|---|
| トヨタ 86／スバル BRZ、2012〜2013年製<br>ZN6, ZC6 | リコール 4361（2018年）：[バルブスプリングのリコール（走行中にエンストのおそれ）](./toyota-86-subaru-brz-valve-spring.ja.md)([EN](./toyota-86-subaru-brz-valve-spring.md)) |
| BRZ ZC6・インプレッサ GVB・WRX VAB/<wbr>VAG、2012〜2020年製 | リコール 5376（2023年）：[リヤスポイラーのボルトのリコール（スポイラーが外れるおそれ）](./subaru-brz-zc6-rear-spoiler-bolts.ja.md)([EN](./subaru-brz-zc6-rear-spoiler-bolts.md)) |
| BRZ ZC6・トヨタ 86 ZN6・XV・インプレッサ・フォレスターほか、2012〜2020年製<br>ZN6, ZC6, SKE, GTE | リコール 5434（2024年）、4994（2021年）：[低圧燃料ポンプのリコール（走行中にエンストのおそれ）](./subaru-low-pressure-fuel-pump.ja.md)([EN](./subaru-low-pressure-fuel-pump.md)) |
| フォレスター SKE・XV GTE、2018〜2019年製 | リコール 4937（2021年）：[リヤスタビライザーのボルトのリコール（ボルトが抜け落ち、ブラケットがまわりの部品を傷つけるおそれ）](./subaru-forester-ske-xv-gte-rear-stabilizer-bolts.ja.md)([EN](./subaru-forester-ske-xv-gte-rear-stabilizer-bolts.md)) |
| フォレスター SKE・XV GTE（2018年製） | リコール 4612（2019年）：[PCVバルブのリコール（エンジンオイルが燃え、エンストするおそれ）](./subaru-forester-ske-xv-gte-pcv-valve.ja.md)([EN](./subaru-forester-ske-xv-gte-pcv-valve.md)) |
| フォレスター・クロストレック・インプレッサ・XVのe-BOXER搭載車、2018〜2026年製<br>SKE, GTE, GUD, GUE | リコール 5910（2026年）：[ベルトテンショナーのリコール（エンジンが止まり再始動できなくなるおそれ）](./subaru-e-boxer-belt-tensioner.ja.md)([EN](./subaru-e-boxer-belt-tensioner.md)) |

#### スズキ

| 車種 | 届出（届出年）と起こること |
|---|---|
| スペーシア MK54S／MK94S、2024年製 | リコール 5635（2025年）：[ボディコントロールモジュールのリコール（エンジンがかからなくなるおそれ）](./suzuki-spacia-mk54s-mk94s-body-control-module.ja.md)([EN](./suzuki-spacia-mk54s-mk94s-body-control-module.md)) |
| スペーシア MK54S／MK94S、2024年製 | リコール 5491（2024年）：[全方位モニター用制御コントローラのソフトウェアのリコール（バージョン情報が基準に適合しない）](./suzuki-spacia-mk54s-mk94s-360-monitor-software.ja.md)([EN](./suzuki-spacia-mk54s-mk94s-360-monitor-software.md)) |
| スペーシア／スペーシア ベース／ハスラー、2019〜2020、2022〜2025年製<br>MK53S, MK54S, MK33V, MR52S | リコール 5843（2026年）：[クランクプーリボルトのリコール（エンストのおそれ）](./suzuki-spacia-hustler-crank-pulley-bolt.ja.md)([EN](./suzuki-spacia-hustler-crank-pulley-bolt.md)) |
| ワゴンR MH23S、2008〜2012年製 | リコール 3765（2016年）、3162（2013年）：[エアコンのリコール（コンプレッサーの焼き付き・エンストのおそれ）](./suzuki-wagon-r-mh23s-ac-compressor-evaporator.ja.md)([EN](./suzuki-wagon-r-mh23s-ac-compressor-evaporator.md)) |
| ワゴンR MH23S、2008〜2012年製 | 保証期間延長：[エアコンのエバポレータの保証期間延長（冷媒漏れ・冷え不良のおそれ）](./suzuki-wagon-r-mh23s-evaporator-leak.ja.md)([EN](./suzuki-wagon-r-mh23s-evaporator-leak.md)) |
| ワゴンR MH23S（2010年1月〜5月製） | リコール 2673（2010年）：[バックドアラッチのリコール（走行中にドアが開くおそれ）](./suzuki-wagon-r-mh23s-back-door-latch.ja.md)([EN](./suzuki-wagon-r-mh23s-back-door-latch.md)) |
| ワゴンR MH23S（四輪駆動車）、2008〜2010年製 | リコール 4154（2018年）：[後輪の車輪速センサーのリコール（ABSや速度計が働かなくなるおそれ）](./suzuki-wagon-r-mh23s-rear-wheel-speed-sensor.ja.md)([EN](./suzuki-wagon-r-mh23s-rear-wheel-speed-sensor.md)) |
| ワゴンR MH23S（四輪駆動車）、2008〜2009年製 | リコール 3992（2017年）：[ドライブシャフトのリコール（走れなくなる・駐車中に動き出すおそれ）](./suzuki-wagon-r-mh23s-4wd-drive-shaft.ja.md)([EN](./suzuki-wagon-r-mh23s-4wd-drive-shaft.md)) |

#### 三菱

| 車種 | 届出（届出年）と起こること |
|---|---|
| eKワゴン・日産 デイズ、2019〜2020年製<br>B33W, B36W, B43W, B46W | リコール 4956（2021年）、4735（2020年）：[エンジン制御プログラムのリコール2件（ブレーキの補助が弱まる・遅れるおそれ）](./mitsubishi-ek-nissan-dayz-brake-booster-vacuum.ja.md)([EN](./mitsubishi-ek-nissan-dayz-brake-booster-vacuum.md)) |
| eKワゴン・日産 デイズ（ハイブリッドシステム非搭載車）、2019〜2024年製<br>B33W, B36W, B43W, B46W | リコール 5912（2026年）：[オルタネータープーリーのリコール（エンジン停止・プーリー脱落のおそれ）](./mitsubishi-ek-nissan-dayz-alternator-pulley.ja.md)([EN](./mitsubishi-ek-nissan-dayz-alternator-pulley.md)) |

#### ダイハツ

| 車種 | 届出（届出年）と起こること |
|---|---|
| タント LA600S/<wbr>LA610S、2016〜2017年製 | リコール 4470（2019年）：[後輪ドラムブレーキの自動調整機構のリコール（自動調整が働かなくなるおそれ）](./daihatsu-tanto-la600s-rear-brake-adjuster.ja.md)([EN](./daihatsu-tanto-la600s-rear-brake-adjuster.md)) |
| タント LA600S/<wbr>LA610S、2013〜2016年製 | リコール 4471（2019年）：[ブレーキブースタの腐食のリコール（ブレーキの補助が弱まり、制動距離が延びるおそれ）](./daihatsu-tanto-la600s-brake-booster-corrosion.ja.md)([EN](./daihatsu-tanto-la600s-brake-booster-corrosion.md)) |

#### ジープ

| 車種 | 届出（届出年）と起こること |
|---|---|
| ラングラー JL・グラディエーター JT（2020〜2025年輸入）<br>JL20L, JL20S, JL36L, JL36S, JT36 | リコール 外-4285（2026年）：[パワーステアリングポンプのリコール（コネクターの過熱による火災のおそれ）](./jeep-wrangler-jl-gladiator-power-steering-pump.ja.md)([EN](./jeep-wrangler-jl-gladiator-power-steering-pump.md)) |

<!-- End of the tables made by scripts/build_brief_data.py -->

*(メーカー別の表は、`index.yaml`と各資料の見出しから自動で作ります。変更したら、表を直さずに`python scripts/build_brief_data.py`を実行してください。手で行を加えるのは、コミュニティ資料の表だけです。)*

### コミュニティ資料

出典と対象範囲をまだ確認していない、以前からの資料です。手がかりとして使ってください。[チェックリスト](../../tools/vehicle-brief.ja.html)では使いません。

| エントリ | 対象車両 | 深刻度 |
|---|---|---|
| [BMW N20 タイミングチェーン](./bmw-n20-timing-chain.ja.md)([EN](./bmw-n20-timing-chain.md)) | BMW N20/N26 2.0ターボ(〜2015年頃生産) | 致命的 |
| [トヨタ 2AZ-FE オイル消費](./toyota-2az-fe-oil-consumption.ja.md)([EN](./toyota-2az-fe-oil-consumption.md)) | 2AZ-FE 2.4L(〜2006〜2011年頃) | 重大 |
| [スバル EJ25 ヘッドガスケット](./subaru-ej25-head-gasket.ja.md)([EN](./subaru-ej25-head-gasket.md)) | SOHC EJ25(〜1999〜2011年頃) | 重大 |
| [日産(ジヤトコ)CVT 早期故障](./nissan-jatco-cvt-failure.ja.md)([EN](./nissan-jatco-cvt-failure.md)) | ジヤトコ製CVT搭載日産車(〜2003〜2018年頃) | 重大 |
| [トヨタ 30プリウス EGR詰まり・ヘッドガスケット](./toyota-zvw30-prius-egr-head-gasket.ja.md)([EN](./toyota-zvw30-prius-egr-head-gasket.md)) | ZVW30プリウス / 2ZR-FXE(2009〜2015年) | 重大 |
| [マツダ FD3S 13B-REW 圧縮低下](./mazda-fd3s-13b-rew-compression-loss.ja.md)([EN](./mazda-fd3s-13b-rew-compression-loss.md)) | RX-7 FD3S(1991〜2002年、全年式) | 重大 |
| [スバル EJ系ターボ リングランド割れ・メタル](./subaru-ej20t-ringland-bearing.ja.md)([EN](./subaru-ej20t-ringland-bearing.md)) | WRX/STI GC8/GDB/GRB、EJ255/257 | 重大 |
| [日産 RB26 オイルポンプドライブ破損](./nissan-rb26-oil-pump-drive.ja.md)([EN](./nissan-rb26-oil-pump-drive.md)) | スカイラインGT-R BNR32/33/34 | 致命的 |
| [日産 SR20 チェーンガイドのラトル音](./nissan-sr20det-chain-guide-rattle.ja.md)([EN](./nissan-sr20det-chain-guide-rattle.md)) | S13/S14/S15系ほか(1989〜2002年) | 軽微 |

## 機械可読インデックス

[`index.yaml`](./index.yaml) には、エントリごとの構造化メタデータ(メーカー、プラットフォーム、年式、深刻度、タグ、言語別ファイルパス)があります。プログラムからの利用を想定しています — 例:特定車種のエントリだけを抽出してAIセッションに注入する、など。エントリを投稿する際は、同じPRで `index.yaml` にも追加してください。`years`は製造年で書き始め、補足はその後ろに書きます（例：`2017-2020`、`2017 and 2019-2020`）。表には、車種別のページが対象にしている年（対象の部品に交換した古い車など）も合わせて載ります。`title`は英語版の見出しです（古い資料の一部は短い題名）。2つのメーカーの車が対象のときは、`make`に両方を書きます（例：`Toyota / Subaru`）。

新規・再検証したエントリでは、`markets`（仕向け）、`evidence_type`（`recall`／`improvement_measure`／`service_campaign`／`warranty_extension`／`manufacturer_specification`）、`campaign_ids`、`source_urls`、`last_verified`（日本時間の確認日）も記録します。改善対策の番号はリコールとは別に付けられるため、`campaign_ids`には`改-`に続けて書きます。これらは任意の追加項目で、旧エントリに存在しない場合は未確認です。概要の年式だけで対象車と判定せず、本文とメーカーの個別照会を確認してください。

`campaign_ids`があるエントリには、届出ごとの届出日も`filed`に書きます（例：`'3765': '2016-03-03'`）。同じ日付を、本文でも番号のすぐ後ろに書きます。英語版は「3765 (filed 2016-03-03)」、日本語版は「3765（2016年3月3日届出）」の形です。修理の開始日や訂正日は、届出日とは別の日付です。`scripts/validate_repo.py`は、`filed`を両方の本文、および`source-facts.json`に保存した出典の内容と照合します。チェックリストは、番号と一緒にこの日付を表示します。1つのエントリに届出が複数ある場合は、`data/vehicle-profiles.yaml`の`entry_windows`に、届出ごとの型式と年を書きます。その車に当てはまる可能性のある番号だけを表示するためです。
