# 開発と公開

編集するのは web 以下のソースです。ルートの index.html と assets、day.webp、night.webp は GitHub Pages 用のビルド結果です。公開元は main のルートです。.nojekyll を維持してください。

| ファイル | 役割 |
| --- | --- |
| web/main.tsx | 起動処理 |
| web/App.tsx | 車内、場面遷移、物語と自由乗車の進行、保存 |
| web/game.ts | 便の生成、時刻、謎、自由乗車の保存データ検証 |
| web/story.ts | 物語モードの7駅、章ごとの3便、分岐、結末、保存データ検証 |
| web/adapt.ts | 解き方の記録、難しさの提案、区分化、車掌の一言 |
| web/hints.ts | 誤答の分類、ヒントの着眼点と文言 |
| web/advisor.ts | /api/adapt の呼び出しと許可IDの確認 |
| web/components/Puzzles.tsx | 手紙・時計・検札、ダイヤル、段階別の手がかりとヒント |
| web/components/Scenes.tsx | 序章、章の始まり、章の終わり、物語の結末 |
| web/components/RouteMap.tsx | 路線図 |
| web/components/Menu.tsx | 乗車帳、旅の調子、記録 |
| web/components/Artifact.tsx | 操作時に読み込む3Dモデル |
| web/cloud.ts | 匿名認証と本人のセーブ |
| vite.config.ts | ビルド時の CSP の書き込み |
| api/adapt.ts | Vercel Functions。入力の検査、回数制限、Adaption 呼び出し |
| supabase/migrations | 保存先と回数制限の SQL |
| tests | ゲーム判定、物語、適応、APIのモックテスト |

## 更新手順

1. 外部連携の環境変数や web/.env ファイルのない作業環境で npm ci、npm test、npm run build を実行します。
2. npm run preview で序章から第1章、路線図、自由乗車の第1便と特別便、リロード、スマホの下部ボタンを確認します。Vite 単体ではサーバー関数は動きません。ビルドした index.html の CSP で、コンソールに違反が出ないことも確認します。
3. dist の中身をルートにコピーします。例は `cp -R dist/. ./` です。新しい assets と index.html、画像を同じコミットに入れ、承認後に main に反映します。古いハッシュ付きファイルはキャッシュ利用者に配慮して扱います。
4. 公開URLで画面と操作を再確認します。切り戻す場合は移行コミットの revert をレビューして反映します。

## 旧版からの移行

端末内のキー train26.v3 と便番号の計算を維持しています。同じオリジン・同じブラウザの有効な記録が対象です。物語モードの進み具合は train26.story.v1、解き方の記録は train26.profile.v1 に別に保存します。旧版で忘れ物を拾ったあとの人や結末まで進んだ人は、序章を飛ばしてその場面から再開します。物語モードには路線図から乗れます。サイトデータを消した場合や Vercel の別ドメインには自動移行できません。クリア状態や結末の記録は端末で編集できるため、賞品判定には使えません。

## セキュリティの前提

- 画面の文章は固定の文字列だけを React で描画します。innerHTML や eval は使いません。
- 端末内の保存データとクラウド保存は、読み込むときに形と範囲を検証します。壊れたデータは初期状態に戻します。
- ビルド時に CSP を meta タグで書き込みます。接続先は自サイトと、設定した Supabase の1件だけです。
- AI には列挙値だけを送り、許可したIDだけを受け取ります。詳しくは [外部連携](adaption.md) を参照してください。
