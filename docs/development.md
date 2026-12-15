# 開発と公開

編集するのは web 以下のソースです。ルートの index.html と assets、day.webp、night.webp は GitHub Pages 用のビルド結果です。公開元は main のルートです。.nojekyll を維持してください。

| ファイル | 役割 |
| --- | --- |
| web/main.tsx | 車内、場面遷移、乗車帳と保存 |
| web/game.ts | 便の生成、時刻、謎、保存データ検証 |
| web/Puzzles.tsx | 手紙・時計・検札、ダイヤルとヒント |
| web/Artifact.tsx | 操作時に読み込む3Dモデル |
| web/cloud.ts | 匿名認証と本人のセーブ |
| api/hint.ts | Vercel Functions のヒント選択 |
| tests | ゲーム判定とAPIのモックテスト |

## 更新手順

1. 外部連携の環境変数や web/.env ファイルのない作業環境で npm ci、npm test、npm run build を実行します。
2. npm run preview で第1便、特別便、リロード、スマホの下部ボタンを確認します。Vite 単体ではサーバー関数は動きません。
3. dist の中身をルートにコピーします。例は `cp -R dist/. ./` です。新しい assets と index.html、画像を同じコミットに入れ、承認後に main に反映します。古いハッシュ付きファイルはキャッシュ利用者に配慮して扱います。
4. 公開URLで画面と操作を再確認します。切り戻す場合は移行コミットの revert をレビューして反映します。

## 旧版からの移行

端末内のキー train26.v3 と便番号の計算を維持しています。同じオリジン・同じブラウザの有効な記録が対象です。サイトデータを消した場合や Vercel の別ドメインには自動移行できません。クリア状態や結末の記録は端末で編集できるため、賞品判定には使えません。
