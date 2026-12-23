# 既知問題データベース

[English](./README.md) | **日本語**

**車種別の既知問題と確認事項**を収録しています。対象の型式・製作時期・仕向けを確認し、AIへの質問や購入前の確認に使うための資料です。

各エントリは「1つのプラットフォーム(車種/世代/エンジン)の1つの問題」を1つのMarkdownファイルで記述します。AIとの会話にスキルと一緒に貼り付けて使うことも、購入検討者・オーナーがそのまま読むこともできます。

## 使い方

1. 自分の車両に合うエントリを探します(ファイル名は `<メーカー>-<型式または車種>-<問題>.md`)。
2. 質問と一緒にエントリをAIとの会話に貼り付けます — 例:現車確認の前に [Used Car Inspector](../../skills/used-car-inspector/README.ja.md) と組み合わせる。
3. エントリは**検証すべき手がかり**であって判決ではありません。生産時期による仕様変更や仕向け差により、個々の車両では状況が異なることがあります。

## エントリの投稿方法

[`TEMPLATE.ja.md`](./TEMPLATE.ja.md)(英語で書く場合は [`TEMPLATE.md`](./TEMPLATE.md))をコピーし、全セクションを埋めてPRを出してください。要件:

- **1ファイル1問題。** 複数の問題はファイルを分けてください。
- **範囲を正確に。** 年式、エンジン型式、仕向け。「BMWのタイミングチェーン」では広すぎ、「2015年頃以前に生産されたN20エンジン」が適切です。
- **症状は観察可能な形で。** 壊れる部品名だけでなく、オーナーが聞ける・見える・測れることを書いてください。
- **頻度は正直に。** 届出台数は故障台数ではありません。裏付けがなければ発生率は不明と明記し、全車が故障すると断定しません。
- **修理内容と費用の根拠を明記。** 検証できる見積りがあれば地域・通貨・時点を添えます。なければ不明とし、金額を作らず見積り取得を案内してください。リコールと保証延長を区別し、個別適用を確認します。
- **一次資料を優先。** メーカー・行政のURL、届出番号、確認日を記載し、対象範囲の限定や訂正も反映します。体験談は公表済みの事実と区別し、著作物を転載しません。
- **排ガス装置・安全装置の無効化に関するエントリは受け付けません**([CONTRIBUTING.md](../../CONTRIBUTING.md) 参照)。

日本語エントリはファイル名を `.ja.md` にしてください。日本市場固有の車種(軽自動車、国内専売車)のエントリは特に歓迎です — 海外にデータが少なく、価値が高い領域です。

## 現在のエントリ

1台の車について知りたいときは、[車種別のリコールと購入前の確認点](../../cars/README.ja.md)が便利です（日本仕様の車を1車種1ページ）。

| エントリ | 対象車両 | 深刻度 |
|---|---|---|
| [BMW N20 タイミングチェーン](./bmw-n20-timing-chain.ja.md)([EN](./bmw-n20-timing-chain.md)) | BMW N20/N26 2.0ターボ(〜2015年頃生産) | 致命的 |
| [トヨタ 2AZ-FE オイル消費](./toyota-2az-fe-oil-consumption.ja.md)([EN](./toyota-2az-fe-oil-consumption.md)) | 2AZ-FE 2.4L(〜2006〜2011年頃) | 重大 |
| [スバル EJ25 ヘッドガスケット](./subaru-ej25-head-gasket.ja.md)([EN](./subaru-ej25-head-gasket.md)) | SOHC EJ25(〜1999〜2011年頃) | 重大 |
| [ホンダ フィット・ヴェゼルのハイブリッド車（i-DCD、2014年10月までに製作） — 変速機・クラッチ・エンジンのリコール（発進できない、急に発進する、エンジンが止まるおそれ）](./honda-idcd-dct-judder.ja.md)([EN](./honda-idcd-dct-judder.md)) | 日本仕様：フィット GP5 / GP6、ヴェゼル RU3 / RU4 のハイブリッド車（2013年7月〜2014年10月製。正確な製作範囲は本文参照） | 致命的 |
| [日産(ジヤトコ)CVT 早期故障](./nissan-jatco-cvt-failure.ja.md)([EN](./nissan-jatco-cvt-failure.md)) | ジヤトコ製CVT搭載日産車(〜2003〜2018年頃) | 重大 |
| [トヨタ 30プリウス EGR詰まり・ヘッドガスケット](./toyota-zvw30-prius-egr-head-gasket.ja.md)([EN](./toyota-zvw30-prius-egr-head-gasket.md)) | ZVW30プリウス / 2ZR-FXE(2009〜2015年) | 重大 |
| [マツダ FD3S 13B-REW 圧縮低下](./mazda-fd3s-13b-rew-compression-loss.ja.md)([EN](./mazda-fd3s-13b-rew-compression-loss.md)) | RX-7 FD3S(1991〜2002年、全年式) | 重大 |
| [スバル EJ系ターボ リングランド割れ・メタル](./subaru-ej20t-ringland-bearing.ja.md)([EN](./subaru-ej20t-ringland-bearing.md)) | WRX/STI GC8/GDB/GRB、EJ255/257 | 重大 |
| [日産 RB26 オイルポンプドライブ破損](./nissan-rb26-oil-pump-drive.ja.md)([EN](./nissan-rb26-oil-pump-drive.md)) | スカイラインGT-R BNR32/33/34 | 致命的 |
| [日産 SR20 チェーンガイドのラトル音](./nissan-sr20det-chain-guide-rattle.ja.md)([EN](./nissan-sr20det-chain-guide-rattle.md)) | S13/S14/S15系ほか(1989〜2002年) | 軽微 |
| [ホンダ RK系ステップワゴン 変速機の特定・振動の確認](./honda-rk-stepwgn-cvt-judder.ja.md)([EN](./honda-rk-stepwgn-cvt-judder.md)) | RK1/2/5/6（2009〜2015年、4WDは途中で5ATからCVTへ変更） | 重大（故障確認時） |
| [トヨタ 86／スバル BRZ — バルブスプリングのリコール（走行中にエンストのおそれ）](./toyota-86-subaru-brz-valve-spring.ja.md)([EN](./toyota-86-subaru-brz-valve-spring.md)) | 日本仕様・86 ZN6／BRZ ZC6（2012〜2013年の指定製作範囲） | 致命的 |
| [ホンダ N-BOX JF3/JF4 — 低圧燃料ポンプのリコール（走行中にエンストのおそれ）](./honda-nbox-jf3-jf4-fuel-pump.ja.md)([EN](./honda-nbox-jf3-jf4-fuel-pump.md)) | 日本仕様・JF3/JF4（2017〜2020年の指定製作範囲） | 致命的 |
| [スズキ ワゴンR MH23S — エアコンのエバポレータの保証期間延長（冷媒漏れ・冷え不良のおそれ）](./suzuki-wagon-r-mh23s-evaporator-leak.ja.md)([EN](./suzuki-wagon-r-mh23s-evaporator-leak.md)) | 日本仕様・MH23S（2008〜2012年の指定製作範囲） | 重大 |
| [ダイハツ タント LA600S/LA610S — ブレーキブースタの腐食のリコール（ブレーキの補助が弱まり、制動距離が延びるおそれ）](./daihatsu-tanto-la600s-brake-booster-corrosion.ja.md)([EN](./daihatsu-tanto-la600s-brake-booster-corrosion.md)) | 日本仕様・LA600S/LA610S（2013〜2016年の指定製作範囲） | 致命的 |
| [日産 セレナ C26/FC26/NC26/FNC26 — ECOモーターのベアリングのリコール（エンジン停止・火災のおそれ）](./nissan-serena-c26-eco-motor-bearing.ja.md)([EN](./nissan-serena-c26-eco-motor-bearing.md)) | 日本仕様・C26/FC26/NC26/FNC26（2010〜2016年、型式別に異なる） | 致命的 |
| [マツダ CX-5 KE2系（ディーゼル車） — インジェクタの密封不良とオイルストレーナの詰まりのリコール（エンジンの焼き付き・エンストのおそれ）](./mazda-cx5-ke2-injector-seal-oil-strainer.ja.md)([EN](./mazda-cx5-ke2-injector-seal-oil-strainer.md)) | 日本仕様・KE2FW/KE2AW（2012〜2016年、届出3997の不具合(1)該当車） | 致命的 |
| [トヨタ アクア、ヴォクシー・ノア・エスクァイア・シエンタのハイブリッド車 — ブレーキアクチュエータのサービスキャンペーン（ブレーキの補助が弱まるおそれ）](./toyota-aqua-nhp10-brake-actuator.ja.md)([EN](./toyota-aqua-nhp10-brake-actuator.md)) | 日本仕様：アクアのNHP10 / NHP10H、ヴォクシー・ノア・エスクァイアのハイブリッド車のZWR80G・ZWR80W、シエンタ ハイブリッドのNHP170G（2011〜2022年製。ほかのトヨタのハイブリッド車も載っている。正確な製作範囲は本文参照） | 致命的 |
| [トヨタ プリウス ZVW50/ZVW51/ZVW55 — 駐車ブレーキケーブルのリコール（駐車ブレーキが働かなくなるおそれ）](./toyota-prius-zvw50-parking-brake.ja.md)([EN](./toyota-prius-zvw50-parking-brake.md)) | 日本仕様：ZVW50 / ZVW51 / ZVW55（正確な製作範囲は本文参照） | 致命的 |
| [ホンダ フィット GK3〜GK6／GP5〜GP6 — 低圧燃料ポンプのリコール（走行中にエンストのおそれ）](./honda-fit-gk-gp-fuel-pump.ja.md)([EN](./honda-fit-gk-gp-fuel-pump.md)) | 日本仕様：GK3 / GK4 / GK5 / GK6 / GP5 / GP6（正確な製作範囲は本文参照） | 致命的 |
| [ホンダ フリード／フリード+ GB5〜GB8 — 低圧燃料ポンプのリコール（走行中にエンストのおそれ）](./honda-freed-gb5-gb8-fuel-pump.ja.md)([EN](./honda-freed-gb5-gb8-fuel-pump.md)) | 日本仕様：GB5 / GB6 / GB7 / GB8（正確な製作範囲は本文参照） | 致命的 |
| [ホンダ ヴェゼル RU1〜RU4 — 低圧燃料ポンプのリコール（走行中にエンストのおそれ）](./honda-vezel-ru-fuel-pump.ja.md)([EN](./honda-vezel-ru-fuel-pump.md)) | 日本仕様：RU1 / RU2 / RU3 / RU4（正確な製作範囲は本文参照） | 致命的 |
| [ホンダ N-WGN JH1〜JH4 — 低圧燃料ポンプのリコール（走行中にエンストのおそれ）](./honda-nwgn-jh-fuel-pump.ja.md)([EN](./honda-nwgn-jh-fuel-pump.md)) | 日本仕様：JH1 / JH2（2017年7〜8月製のみ）／ JH3 / JH4（2019〜2020年）（正確な製作範囲は本文参照） | 致命的 |
| [ホンダ ステップワゴン RP1〜RP5 — 低圧燃料ポンプのリコール（走行中にエンストのおそれ）](./honda-stepwgn-rp-fuel-pump.ja.md)([EN](./honda-stepwgn-rp-fuel-pump.md)) | 日本仕様：RP1 / RP2 / RP3 / RP4 / RP5（正確な製作範囲は本文参照） | 致命的 |
| [トヨタ シエンタ 170系 — パーキングブレーキのボルトとピラーのクリップのリコール（パーキングブレーキが使えなくなる・走行中に電動スライドドアが開くおそれ）](./toyota-sienta-170-parking-brake-pillar-clip.ja.md)([EN](./toyota-sienta-170-parking-brake-pillar-clip.md)) | 日本仕様：NSP170G / NSP172G / NCP175G / NHP170G（2015〜2021年、(2)は2019年6月まで。正確な製作範囲は本文参照） | 致命的 |
| [スズキ スペーシア／スペーシア ベース／ハスラー — クランクプーリボルトのリコール（エンストのおそれ）](./suzuki-spacia-hustler-crank-pulley-bolt.ja.md)([EN](./suzuki-spacia-hustler-crank-pulley-bolt.md)) | 日本仕様：MK53S / MK54S / MK33V / MR52S（2019〜2020年、2022〜2025年。正確な製作範囲は本文参照） | 致命的 |
| [スズキ スペーシア MK54S／MK94S — ボディコントロールモジュールのリコール（エンジンがかからなくなるおそれ）](./suzuki-spacia-mk54s-mk94s-body-control-module.ja.md)([EN](./suzuki-spacia-mk54s-mk94s-body-control-module.md)) | 日本仕様：MK54S / MK94S（2024年12月製のみ。正確な製作範囲は本文参照） | 重大 |
| [スズキ スペーシア MK54S／MK94S — 全方位モニター用制御コントローラのソフトウェアのリコール（バージョン情報が基準に適合しない）](./suzuki-spacia-mk54s-mk94s-360-monitor-software.ja.md)([EN](./suzuki-spacia-mk54s-mk94s-360-monitor-software.md)) | 日本仕様：MK54S / MK94S（2024年2月製のみ。MK54Sは全方位モニター装着車。正確な製作範囲は本文参照） | 軽微 |
| [日産 ノート e-POWER（E12）、セレナ e-POWER（C27）、キックス（P15） — ブローバイホースのリコール（走行中にモーターが止まるおそれ）](./nissan-epower-blowby-hose.ja.md)([EN](./nissan-epower-blowby-hose.md)) | 日本仕様：HE12 / SNE12 / HC27 / HFC27 / P15（2016〜2022年。正確な製作範囲は本文参照） | 致命的 |
| [日産 セレナ e-POWER（C27） — エンジンルームハーネスのリコール（走行中にモーターが止まるおそれ）](./nissan-serena-c27-epower-engine-harness.ja.md)([EN](./nissan-serena-c27-epower-engine-harness.md)) | 日本仕様：HC27 / HFC27（e-POWER、2017〜2021年。正確な製作範囲は本文参照） | 致命的 |
| [日産 e-POWER車・リーフ — ビークルコントロールモジュールのリコール（クルーズコントロール終了直後に意図せず加速するおそれ）](./nissan-epower-vcm-cruise-control.ja.md)([EN](./nissan-epower-vcm-cruise-control.md)) | 日本仕様：HE12 / SNE12 / E13 / SNE13 / FE13 / FSNE13 / HC27 / HFC27 / ZE1 / P15（2017〜2023年。型式・装備ごとの範囲は本文参照） | 致命的 |
| [ホンダ N-BOX・N-WGN・N-VAN・N-ONE — 排気ガス再循環装置（EGR）のリコール（走行中にエンストのおそれ）](./honda-n-series-egr-pipe.ja.md)([EN](./honda-n-series-egr-pipe.md)) | 日本仕様：JF3 / JF4 / JF5 / JF6 / JH3 / JH4 / JJ1 / JJ2 / JG3 / JG4（2017〜2024年。正確な製作範囲は本文参照） | 致命的 |
| [ホンダ N-BOX・フィット・フリード・N-WGN・ヴェゼル・ステップワゴンほか — 低圧燃料ポンプのリコール作業のやり直し（ガソリン漏れのおそれ）](./honda-fuel-pump-recall-rework.ja.md)([EN](./honda-fuel-pump-recall-rework.md)) | 日本仕様：JF3 / JF4 / GK3〜GK5 / GP5 / GP6 / GB5〜GB8 / JH1〜JH4 / RU1〜RU4 / RP1〜RP5 ほか（2017〜2020年。以前の燃料ポンプのリコール作業を受けた車。正確な製作範囲は本文参照） | 致命的 |
| [ホンダ オデッセイ・N-BOX JF4・N-WGN JH4ほか — 燃料ポンプのリコール作業で異品のパッキン（満タン時に燃料漏れのおそれ）](./honda-fuel-pump-wrong-packing.ja.md)([EN](./honda-fuel-pump-wrong-packing.md)) | 日本仕様：JF4 / JH4 / RC1 / RC4 / FR4 / JJ2（2017〜2020年。以前の燃料ポンプのリコール作業を受けた車。正確な製作範囲は本文参照） | 致命的 |
| [スバル BRZ ZC6・トヨタ 86 ZN6・XV・インプレッサ・フォレスターほか — 低圧燃料ポンプのリコール（走行中にエンストのおそれ）](./subaru-low-pressure-fuel-pump.ja.md)([EN](./subaru-low-pressure-fuel-pump.md)) | 日本仕様：ZC6 / ZN6 / GT2 / GT3 / GT6 / GT7 / GTE / GK2 / GK3 / GK6 / GK7 / SK9 / SKE / SJ5 / SJG / VM4 / VMG / BS9 / BN9 / VAG（2017〜2020年。対象の交換修理用部品が付いた古い車も含む。正確な製作範囲は本文参照） | 致命的 |
| [ホンダ N-BOX・N-WGN・N-ONE の4WD — リヤアクスルビーム溶接部のリコール（右後輪が傾くおそれ）](./honda-n-series-rear-axle-beam.ja.md)([EN](./honda-n-series-rear-axle-beam.md)) | 日本仕様：JF6 / JH4 / JG4の四輪駆動車（2026年2〜6月製。対象の交換修理用部品13個が付いた車も含む。正確な製作範囲は本文参照） | 致命的 |
| [三菱 eKワゴン・日産 デイズ（ハイブリッドシステム非搭載車） — オルタネータープーリーのリコール（エンジン停止・プーリー脱落のおそれ）](./mitsubishi-ek-nissan-dayz-alternator-pulley.ja.md)([EN](./mitsubishi-ek-nissan-dayz-alternator-pulley.md)) | 日本仕様：B33W / B36W / B43W / B46Wのハイブリッドシステム非搭載車（2019〜2024年。正確な製作範囲は本文参照） | 致命的 |
| [スバル フォレスター・クロストレック・インプレッサ・XVのe-BOXER搭載車 — ベルトテンショナーのリコール（エンジンが止まり再始動できなくなるおそれ）](./subaru-e-boxer-belt-tensioner.ja.md)([EN](./subaru-e-boxer-belt-tensioner.md)) | 日本仕様：SKE / GUE / GUD / GTEのe-BOXER搭載車（2018〜2026年。2020年6月中旬より前の車は、対象の交換部品が付いた可能性のある車のみ。対象の交換部品462個が付いた車も含む。正確な製作範囲は本文参照） | 致命的 |
| [マツダ RX-8・アテンザ・CX-7 — 交換済みの助手席エアバッグ用インフレータの再リコール（容器が壊れるおそれ）](./mazda-rx8-atenza-cx7-airbag-inflator.ja.md)([EN](./mazda-rx8-atenza-cx7-airbag-inflator.md)) | 日本仕様：SE3P / ER3P / GG3P / GG3S / GGEP / GGES / GY3W / GYEW / GH5AP / GH5AS / GH5AW / GH5FP / GH5FS / GH5FW / GHEFP / GHEFS / GHEFW（2002〜2012年。過去のリコールでタカタ製の乾燥剤入りインフレータに取り替えた車。正確な製作範囲は本文参照） | 致命的 |
| [三菱 eKワゴン・日産 デイズ — エンジン制御プログラムのリコール2件（ブレーキの補助が弱まる・遅れるおそれ）](./mitsubishi-ek-nissan-dayz-brake-booster-vacuum.ja.md)([EN](./mitsubishi-ek-nissan-dayz-brake-booster-vacuum.md)) | 日本仕様：B33W / B36W / B43W / B46W（2019〜2020年。届出4735と4956の2件で、eK・デイズ・ルークスのほかの16型式も載っている。正確な製作範囲は本文参照） | 致命的 |
| [トヨタ プリウス ZVW50/ZVW51/ZVW55 — エンジンルーム配線のリコール（ショートによる火災のおそれ）](./toyota-prius-zvw50-engine-wiring.ja.md)([EN](./toyota-prius-zvw50-engine-wiring.md)) | 日本仕様：ZVW50 / ZVW51 / ZVW55（2015〜2018年。プリウスPHV ZVW52とC-HR ZYX10も載っている。正確な製作範囲は本文参照） | 致命的 |
| [日産 セレナC26系 — バックドアのガスステーのリコール（さびて破裂するおそれ）](./nissan-serena-c26-back-door-gas-stay.ja.md)([EN](./nissan-serena-c26-back-door-gas-stay.md)) | 日本仕様：セレナ C26 / FC26 / NC26 / FNC26 / HC26 / HFC26 / FPC26 / FNPC26（2010〜2016年。日産のほかの車種と、スズキ・マツダ・三菱の車も載っている。正確な製作範囲は本文参照） | 致命的 |
| [マツダ CX-5 KE2・アテンザ GH — リアゲートのガスステーのリコール（さびて破裂するおそれ）](./mazda-cx5-atenza-gh-rear-gate-gas-stay.ja.md)([EN](./mazda-cx5-atenza-gh-rear-gate-gas-stay.md)) | 日本仕様：CX-5 KE2FW / KE2AWのディーゼル車（2012〜2015年）、アテンザ GH5AS / GH5AW / GH5FS / GH5FW / GHEFS / GHEFW（2007〜2012年）。ガソリンのCX-5、マツダのほかの車種、日産 ラフェスタも載っている。正確な製作範囲は本文参照 | 致命的 |
| [日産 セレナC26系（アイドリングストップなし） — オルタネータープーリーのリコール（エンジン停止・火災のおそれ）](./nissan-serena-c26-alternator-pulley.ja.md)([EN](./nissan-serena-c26-alternator-pulley.md)) | 日本仕様：C26 / FC26 / NC26 / FNC26 / FPC26 / FNPC26のアイドリングストップがない車（2010〜2016年。スズキ ランディのSC26・SNC26も載っている。正確な製作範囲は本文参照） | 致命的 |
| [マツダ RX-8 SE3P — 燃料ポンプのパイプと前輪ロアアームのボールジョイントのリコール（火災・走行不能のおそれ）](./mazda-rx8-se3p-fuel-pump-ball-joint.ja.md)([EN](./mazda-rx8-se3p-fuel-pump-ball-joint.md)) | 日本仕様：SE3P（LA-・ABA-。2003〜2008年。燃料ポンプは2008年2月製まで、ボールジョイントは2004年5月製まで。正確な製作範囲は本文参照） | 致命的 |
| [スズキ ワゴンR MH23S（四輪駆動車） — ドライブシャフトのリコール（走れなくなる・駐車中に動き出すおそれ）](./suzuki-wagon-r-mh23s-4wd-drive-shaft.ja.md)([EN](./suzuki-wagon-r-mh23s-4wd-drive-shaft.md)) | 日本仕様：MH23Sの四輪駆動車（2008年9月〜2009年10月製。パレット・アルト・アルト ラパン・MRワゴン・Kei・セルボ、日産のモコ・ピノ、マツダのAZ-ワゴン・キャロル・スピアーノも載っている。正確な製作範囲は本文参照） | 致命的 |
| [ホンダ N-BOX JF5/JF6 — ブレーキ制御プログラムの改善対策（始動直後にペダルが重くなるおそれ）](./honda-nbox-jf5-jf6-vsa-brake-program.ja.md)([EN](./honda-nbox-jf5-jf6-vsa-brake-program.md)) | 日本仕様：JF5 / JF6（2023年9月〜2024年11月製。対象の交換修理用部品11個が付いた車を含む。正確な製作範囲は本文参照） | 致命的 |
| [日産 セレナ C26系 スマートシンプルハイブリッド車（HC26/HFC26） — ECOモーターのリコール（エンジン停止のおそれ）](./nissan-serena-c26-hybrid-eco-motor-bearing.ja.md)([EN](./nissan-serena-c26-hybrid-eco-motor-bearing.md)) | 日本仕様：セレナ HC26 / HFC26（2012年6月〜2016年6月製。スズキ ランディ SHC26も載っている。正確な製作範囲は本文参照） | 致命的 |
| [マツダ RX-8 SE3P・アテンザ（四輪駆動車） — 燃料タンクのポンプリングのリコール（燃料漏れ・火災のおそれ）](./mazda-rx8-atenza-fuel-tank-pump-ring.ja.md)([EN](./mazda-rx8-atenza-fuel-tank-pump-ring.md)) | 日本仕様：RX-8 SE3P（2003〜2012年）、四輪駆動のアテンザ GG3P（2005〜2007年）・GH5AP / GH5AS / GH5AW（2008〜2012年）。リコール3916は2008年2月製までのRX-8、5013はその後のRX-8とアテンザ。正確な製作範囲は本文参照 | 致命的 |
| [スズキ ワゴンR MH23S — エアコンのリコール（コンプレッサーの焼き付き・エンストのおそれ）](./suzuki-wagon-r-mh23s-ac-compressor-evaporator.ja.md)([EN](./suzuki-wagon-r-mh23s-ac-compressor-evaporator.md)) | 日本仕様：MH23S（2008〜2012年。届出3765は2008年9月〜2012年8月製、届出3162は2008年10月製まで。パレット・アルト ラパン、日産のルークス、マツダのAZ-ワゴン・フレアワゴンも載っている。正確な製作範囲は本文参照） | 致命的 |
| [スズキ ワゴンR MH23S（2010年1月〜5月製） — バックドアラッチのリコール（走行中にドアが開くおそれ）](./suzuki-wagon-r-mh23s-back-door-latch.ja.md)([EN](./suzuki-wagon-r-mh23s-back-door-latch.md)) | 日本仕様：MH23S（2010年1月8日〜5月12日製のみ。アルト・パレット・アルト ラパン、日産のルークス、マツダのAZ-ワゴン・キャロルも載っている。正確な製作範囲は本文参照） | 致命的 |
| [スズキ ワゴンR MH23S（四輪駆動車） — 後輪の車輪速センサーのリコール（ABSや速度計が働かなくなるおそれ）](./suzuki-wagon-r-mh23s-rear-wheel-speed-sensor.ja.md)([EN](./suzuki-wagon-r-mh23s-rear-wheel-speed-sensor.md)) | 日本仕様：MH23Sの四輪駆動車（2008年9月〜2010年11月製。パレット・アルト ラパン・アルト、日産のルークス、マツダのAZ-ワゴン・キャロルも載っている。正確な製作範囲は本文参照） | 重大 |
| [マツダ RX-8 SE3P・アテンザ（GG系・GY系） — 運転席または助手席のタカタ製エアバッグのリコール（インフレータが壊れるおそれ）](./mazda-rx8-atenza-gg-gy-takata-airbags.ja.md)([EN](./mazda-rx8-atenza-gg-gy-takata-airbags.md)) | 日本仕様：RX-8 SE3P（2003〜2008年）、アテンザのGG系・GY系（2002〜2007年）。運転席は3580・3585・3769、助手席の再交換は4594・4595。これらの車のタカタ製エアバッグのリコールを一覧表にまとめている。正確な製作範囲は本文参照 | 致命的 |
| [マツダ CX-7 ER3P・アテンザ（GH系） — 助手席のタカタ製エアバッグのリコール（インフレータが壊れるおそれ）](./mazda-cx7-atenza-gh-takata-passenger-airbag.ja.md)([EN](./mazda-cx7-atenza-gh-takata-passenger-airbag.md)) | 日本仕様：CX-7 ER3P（2006〜2009年）、アテンザのGH系（2007〜2009年）。3938と4291で、5920より前の1回目の交換。正確な製作範囲は本文参照 | 致命的 |
| [スバル フォレスター SKE・XV GTE — リヤスタビライザーのボルトのリコール（ボルトが抜け落ち、ブラケットがまわりの部品を傷つけるおそれ）](./subaru-forester-ske-xv-gte-rear-stabilizer-bolts.ja.md)([EN](./subaru-forester-ske-xv-gte-rear-stabilizer-bolts.md)) | 日本仕様：フォレスターの5AA-SKE、XVの5AA-GTE（2018年8月〜2019年5月製。フォレスターのSK9、XVのGT3・GT7も載っている。正確な製作範囲は本文参照） | 重大 |
| [ダイハツ タント LA600S/LA610S — 後輪ドラムブレーキの自動調整機構のリコール（働かなくなるおそれ）](./daihatsu-tanto-la600s-rear-brake-adjuster.ja.md)([EN](./daihatsu-tanto-la600s-rear-brake-adjuster.md)) | 日本仕様：LA600S・LA610S（リコール4470は2016年11月〜2017年5月製、4818は2017年10月〜2018年5月製。ダイハツのほかの車種と、トヨタ・スバルが売る同じ系統の車も載っている。正確な製作範囲は本文参照） | 重大 |
| [トヨタ アクア NHP10・シエンタ ハイブリッド NHP170G（2018年製） — DC-DCコンバーターのリコール（補機バッテリーが充電されず、走れなくなるおそれ）](./toyota-aqua-nhp10-sienta-nhp170g-dc-dc-converter.ja.md)([EN](./toyota-aqua-nhp10-sienta-nhp170g-dc-dc-converter.md)) | 日本仕様：アクアのNHP10・NHP10H、シエンタ ハイブリッドのNHP170G（2018年2月〜10月製。カローラアクシオとフィールダーのNKE165、ヴィッツのNHP130、JPN TAXIも載っている。正確な製作範囲は本文参照） | 致命的 |
| [スバル フォレスター SKE・XV GTE（2018年製） — PCVバルブのリコール（エンジンオイルが燃え、エンストするおそれ）](./subaru-forester-ske-xv-gte-pcv-valve.ja.md)([EN](./subaru-forester-ske-xv-gte-pcv-valve.md)) | 日本仕様：フォレスターの5AA-SKE、XVの5AA-GTE（2018年8月〜10月製。フォレスターのSK9も載っている。正確な製作範囲は本文参照） | 致命的 |
| [ホンダ フィット・フリード・ヴェゼル・ステップワゴンのハイブリッド車ほか — ブレーキオペレーティングシミュレーターの改善対策（ペダルが重くなるおそれ）](./honda-brake-operating-simulator.ja.md)([EN](./honda-brake-operating-simulator.md)) | 日本仕様：フィット GP5 / GP6（2018〜2019年製）、フリード GB7 / GB8（2018〜2022年製）、ヴェゼル RU3 / RU4 とステップワゴン RP5（2018〜2021年製）。対象の交換修理用部品6,391個が付いた車を含む。届出の対象は、フィットGR系、ヴェゼルRV系、シャトル、オデッセイ、CR-V、インサイト、グレイス、ジェイド、アコード、Honda e、クラリティも（正確な製作範囲は本文参照） | 致命的 |
| [日産 セレナ C26系 スマートシンプルハイブリッド車（HC26/HFC26） — CVTのリコール（走れなくなるおそれ）](./nissan-serena-c26-hybrid-cvt-belt.ja.md)([EN](./nissan-serena-c26-hybrid-cvt-belt.md)) | 日本仕様：セレナ HC26 / HFC26（2012年7月〜2013年12月初め製。スズキ ランディ SHC26も載っている。正確な製作範囲は本文参照） | 致命的 |
| [日産 セレナC26系 — 燃料装置のリコール（燃料漏れ、厳しい寒さでエンストのおそれ）](./nissan-serena-c26-fuel-sensor-pump.ja.md)([EN](./nissan-serena-c26-fuel-sensor-pump.md)) | 日本仕様：セレナ C26 / FC26 / NC26 / FNC26 / HC26 / HFC26（2010年11月〜2014年10月製。FC26は2012年6月まで、HC26とHFC26は2012年7月から。ジューク、エクストレイル、スズキ ランディも載っている。正確な製作範囲は本文参照） | 致命的 |
| [ホンダ ステップワゴン・フィット・ヴェゼル・シビック（2019年8月〜9月製作） — 後席シートベルトのリコール（ベルトがロックしないおそれ）](./honda-rear-seat-belt-retractor.ja.md)([EN](./honda-rear-seat-belt-retractor.md)) | 日本仕様：ステップワゴン RP1〜RP5、フィット GK3〜GK6 / GP5 / GP6、ヴェゼル RU1〜RU4、シビック FC1（2019年8月22日〜9月13日製。正確な製作範囲は本文参照） | 致命的 |
| [ホンダ ステップワゴン（RK系・RP系）・N-BOX+ — テールゲートを支えるステーの改善対策（後ろのドアが突然下がるおそれ）](./honda-stepwgn-nbox-plus-tailgate-stay.ja.md)([EN](./honda-stepwgn-nbox-plus-tailgate-stay.md)) | 日本仕様：ステップワゴン RK1〜RK7（2009〜2015年製）と RP1〜RP5（2015〜2018年製）、N-BOX+ JF1 / JF2（2012〜2017年製）。614は、2016年11月14日〜2018年8月22日に作られた RP1〜RP5 だけ（正確な製作範囲は本文参照） | 致命的 |
| [日産 セレナ C26系・ノート E12（2013年7月〜11月製作）ほか — エンジンのスタートボタンのリコール（走行中にエンジンが止まるおそれ）](./nissan-serena-c26-note-e12-start-button.ja.md)([EN](./nissan-serena-c26-note-e12-start-button.md)) | 日本仕様：セレナ C26 / NC26 / FNC26 / HC26 / HFC26、ノート E12 / NE12（2013年7月5日〜11月13日製）。ジューク、マーチ、キューブ、シルフィ、NV350キャラバン、リーフ、ラティオ、スズキ ランディも載っている（全体で2013年6月14日〜2014年4月10日製。正確な製作範囲は本文参照） | 致命的 |
| [ホンダ ステップワゴン RP1〜RP4・フリード GB5/GB6 — ブレーキマスターシリンダーのリコール（止まるまでの距離が延びるおそれ）](./honda-stepwgn-freed-brake-master-cylinder.ja.md)([EN](./honda-stepwgn-freed-brake-master-cylinder.md)) | 日本仕様：ステップワゴン RP1 / RP2 / RP3 / RP4（2015年4月1日〜2017年8月10日製）、フリード・フリード+ GB5 / GB6（2016年8月3日〜2018年2月19日製。正確な製作範囲は本文参照） | 致命的 |
| [ホンダ フィット・ヴェゼル・フリードのハイブリッド車（i-DCD） — 1速のサービスキャンペーンとクラッチの保証期間延長（発進できなくなるおそれ）](./honda-idcd-first-gear-clutch.ja.md)([EN](./honda-idcd-first-gear-clutch.md)) | 日本仕様：フィット GP5 / GP6（2013年8月〜2017年11月製）、ヴェゼル RU3 / RU4（2013年12月〜2018年1月製）、フリード GB7 / GB8（2016年9月〜2017年11月製、クラッチの保証期間延長のみ）。シャトル・グレイス・ジェイドも対象（正確な製作範囲は本文参照） | 重大 |
| [トヨタ シエンタ ハイブリッド NHP170G — カウルルーバーのリコール（激しい雨で水が入り、エンジンが壊れるおそれ）](./toyota-sienta-nhp170g-cowl-louver-water.ja.md)([EN](./toyota-sienta-nhp170g-cowl-louver-water.md)) | 日本仕様：シエンタ ハイブリッドのNHP170G（5131は2015年5月〜2022年3月製、その前の4521は2018年9月製まで。正確な製作範囲は本文参照） | 致命的 |
| [スバル BRZ ZC6・インプレッサ GVB・WRX VAB/VAG — リヤスポイラーのボルトのリコール（スポイラーが外れるおそれ）](./subaru-brz-zc6-rear-spoiler-bolts.ja.md)([EN](./subaru-brz-zc6-rear-spoiler-bolts.md)) | 日本仕様：BRZのZC6（2013年10月〜2014年4月製と、部品として出荷されたドライカーボン製リヤスポイラーを付けた各年式。インプレッサのGVB、WRXのVAB・VAGも載っている。正確な製作範囲は本文参照） | 致命的 |
| [トヨタ ヴォクシー・ノア・エスクァイア 80系 — 低圧燃料ポンプのリコール（走行中にエンストするおそれ）](./toyota-voxy-noah-esquire-80-fuel-pump.ja.md)([EN](./toyota-voxy-noah-esquire-80-fuel-pump.md)) | 日本仕様：ZRR80G・ZRR80W・ZRR85G・ZRR85W・ZWR80G・ZWR80W（2014年9月〜12月製と2017〜2019年製。対象の交換修理用ポンプが付いた、ほかの年の車も含む。アルファード、ヴェルファイア、クラウンなども載っている。正確な製作範囲は本文参照） | 致命的 |
| [トヨタ ヴォクシー・ノア・エスクァイア 80系 — ハイブリッド車の燃料ポンプと前席のリコール（エンストや、走行中に背もたれが倒れるおそれ）](./toyota-voxy-noah-esquire-80-hybrid-pump-front-seats.ja.md)([EN](./toyota-voxy-noah-esquire-80-hybrid-pump-front-seats.md)) | 日本仕様：ハイブリッド車のZWR80G・ZWR80W（2013〜2018年製、燃料ポンプ）と、80系の6型式（2017年4月〜2018年5月製、前席）。アルファードとヴェルファイアのハイブリッド車も載っている。正確な製作範囲は本文参照 | 致命的 |
| [トヨタ ヴォクシー・ノア・エスクァイア・シエンタ・プリウス（2015年製） — エアバッグのセンサーのリコール（エアバッグが正常に作動しないおそれ）](./toyota-voxy-noah-sienta-prius-airbag-sensors.ja.md)([EN](./toyota-voxy-noah-sienta-prius-airbag-sensors.md)) | 日本仕様：ヴォクシー・ノア・エスクァイアのZRR80G・ZRR80W・ZRR85G・ZRR85W・ZWR80G、シエンタのNHP170G・NSP170G・NSP172G・NCP175G、プリウスのZVW50・ZVW51・ZVW55（2015年5月〜12月製。4264はシエンタだけ。アルファード、ヴェルファイア、プロボックス、サクシード、レクサスも載っている。正確な製作範囲は本文参照） | 致命的 |
| [トヨタ アクア、ヴォクシー・ノア・エスクァイア・シエンタのハイブリッド車（2020〜2021年製） — 電力変換モジュールのリコール（一時的に動力を失うおそれ）](./toyota-aqua-voxy-sienta-hybrid-power-module.ja.md)([EN](./toyota-aqua-voxy-sienta-hybrid-power-module.md)) | 日本仕様：アクアのNHP10（Lグレード）、ヴォクシー・ノア・エスクァイアのハイブリッド車のZWR80G・ZWR80W、シエンタ ハイブリッドのNHP170G（2020年12月〜2021年4月製。プロボックスのハイブリッド車、JPN TAXI、プリウスα、レクサス CT200h、ダイハツ メビウスも載っている。正確な製作範囲は本文参照） | 致命的 |
| [トヨタ ヴォクシー・ノア・エスクァイア 80系のガソリン車（2019年8月〜9月製） — 後席シートベルトのリコール（ベルトがロックしないおそれ）](./toyota-voxy-noah-esquire-80-rear-seat-belts.ja.md)([EN](./toyota-voxy-noah-esquire-80-rear-seat-belts.md)) | 日本仕様：ZRR80G・ZRR80W・ZRR85G・ZRR85W（2019年8月21日〜9月9日製。アルファード、ヴェルファイア、カムリ、コースター、ダイハツ アルティス、日野 リエッセIIも載っている。正確な製作範囲は本文参照） | 致命的 |
| [日産 セレナ C26系（スマートシンプルハイブリッド車を除く） — 電源分配器のリコール（ショートによる火災のおそれ）](./nissan-serena-c26-power-distributor.ja.md)([EN](./nissan-serena-c26-power-distributor.md)) | 日本仕様：セレナのC26・FC26・NC26・FNC26・FPC26・FNPC26（2010年9月〜2016年6月製、型式により異なる。日産 キューブとNV200、スズキ ランディ、三菱 デリカD:3とデリカバンも載っている。正確な製作範囲は本文参照） | 致命的 |
| [トヨタ シエンタ NSP170G/NSP172G（2015〜2017年製）ほか — スターターのリコール（エンジンがかからなくなり、火災になるおそれ）](./toyota-sienta-nsp170g-starter.ja.md)([EN](./toyota-sienta-nsp170g-starter.md)) | 日本仕様：ガソリン車のシエンタNSP170G・NSP172G（2015年5月〜2017年8月製。ポルテ、スペイド、カローラ アクシオ、カローラ フィールダーも載っている。正確な製作範囲は本文参照） | 致命的 |
| [ダイハツ タント LA600S/LA610S（2014年4月までに製作） — シフトケーブルのリコール（意図せず車が動き出すおそれ）](./daihatsu-tanto-la600s-shift-cable.ja.md)([EN](./daihatsu-tanto-la600s-shift-cable.md)) | 日本仕様：タントのLA600S・LA610S（2013年9月〜2014年4月製。正確な製作範囲は本文参照） | 致命的 |
| [ダイハツ タント LA600S/LA610S（2014年1月〜5月製） — エアバッグのコンピューターのリコール（衝突していないのにエアバッグが開くおそれ）](./daihatsu-tanto-la600s-airbag-computer.ja.md)([EN](./daihatsu-tanto-la600s-airbag-computer.md)) | 日本仕様：タントのLA600S・LA610S（2014年1月9日〜5月27日製。正確な製作範囲は本文参照） | 致命的 |
| [ホンダ フリード・フリード+ GB5〜GB8（2016年9月〜11月製作） — 前席シートベルトのリコール（衝突のときにベルトが引き締まらないおそれ）](./honda-freed-gb5-gb8-front-seat-belt.ja.md)([EN](./honda-freed-gb5-gb8-front-seat-belt.md)) | 日本仕様：フリード・フリード+のGB5・GB6・GB7・GB8（2016年9月30日〜11月5日製。正確な製作範囲は本文参照） | 致命的 |
| [日産 ノート E12・ノート e-POWER（2019年初めまでに製作） — フロントのコイルスプリングのリコール（ばねが折れるおそれ）](./nissan-note-e12-front-coil-spring.ja.md)([EN](./nissan-note-e12-front-coil-spring.md)) | 日本仕様：ノート e-POWERのHE12・SNE12（2016年8月〜2019年1月製）と、e-POWERでないノートのE12・NE12（2012年7月〜2019年2月製。正確な製作範囲は本文参照） | 重大 |
| [ダイハツ タント LA600S/LA610S・ムーヴ（2014年10月〜2015年2月製） — 前輪ブレーキのキャリパー取り付けボルトのリコール（制動力が落ちるおそれ）](./daihatsu-tanto-la600s-front-caliper-bolts.ja.md)([EN](./daihatsu-tanto-la600s-front-caliper-bolts.md)) | 日本仕様：タントのLA600S・LA610S（2014年10月〜2015年2月製。ムーヴとスバル ステラも載っている。正確な製作範囲は本文参照） | 致命的 |
| [ホンダ N-WGN JH3/JH4（2019年7月〜2020年10月製作） — ステアリングジョイントのリコール（ハンドルが利かなくなるおそれ）](./honda-nwgn-jh3-jh4-steering-joint.ja.md)([EN](./honda-nwgn-jh3-jh4-steering-joint.md)) | 日本仕様：N-WGN・N-WGN CustomのJH3・JH4（2019年7月〜2020年10月製のうち445台だけ。正確な製作範囲は本文参照） | 致命的 |

*(この一覧は手動管理です — エントリ追加のPRでは同時にこの表にも行を追加してください。)*

## 機械可読インデックス

[`index.yaml`](./index.yaml) は上の表を構造化メタデータ(メーカー、プラットフォーム、年式、深刻度、タグ、言語別ファイルパス)としてミラーしたもので、プログラムからの利用を想定しています — 例:特定車種のエントリだけを抽出してAIセッションに注入する、など。エントリを投稿する際は、同じPRで `index.yaml` にも追加してください。

新規・再検証したエントリでは、`markets`（仕向け）、`evidence_type`（`recall`／`improvement_measure`／`service_campaign`／`warranty_extension`／`manufacturer_specification`）、`campaign_ids`、`source_urls`、`last_verified`（日本時間の確認日）も記録します。改善対策の番号はリコールとは別に付けられるため、`campaign_ids`には`改-`に続けて書きます。これらは任意の追加項目で、旧エントリに存在しない場合は未確認です。概要の年式だけで対象車と判定せず、本文とメーカーの個別照会を確認してください。

`campaign_ids`があるエントリには、届出ごとの届出日も`filed`に書きます（例：`'3765': '2016-03-03'`）。同じ日付を、本文でも番号のすぐ後ろに書きます。英語版は「3765 (filed 2016-03-03)」、日本語版は「3765（2016年3月3日届出）」の形です。修理の開始日や訂正日は、届出日とは別の日付です。`scripts/validate_repo.py`は、`filed`を両方の本文、および`source-facts.json`に保存した出典の内容と照合します。車両確認メモは、番号と一緒にこの日付を表示します。1つのエントリに届出が複数ある場合は、`data/vehicle-profiles.yaml`の`entry_windows`に、届出ごとの型式と年を書きます。その車に当てはまる可能性のある番号だけを表示するためです。
