# 外部連携を有効にする場合

GitHub Pages では無効です。以下は別途承認後の Vercel 環境用です。

1. Supabase の匿名サインインを有効化し、[SQL](../supabase/migrations/202612150001_train.sql) を新規の対象環境に一度適用します。
2. Vercel のプロジェクトルートをリポジトリ直下とし、VITE_SUPABASE_URL と VITE_SUPABASE_PUBLISHABLE_KEY を登録します。公開可能なキーだけを使用します。ビルドは npm run build、出力は dist です。
3. AI も使う場合は ADAPTION_API_KEY と利用契約で有効な ADAPTION_MODEL をサーバー環境変数に設定し、VITE_AI_ENABLED を true にして再ビルドします。秘密鍵に VITE_ を付けないでください。費用上限と匿名登録の悪用対策もサービス側で設定します。
4. プレビューで保存、復元、別ブラウザの分離を確認します。乗車帳でAIをオンにし、扉のヒントで「小鳥のAIヒント」が表示されること、通信を止めた場合は「通常ヒント」になることを確認します。

クラウド保存は手動で1件です。匿名セッションを失うと復元できません。別端末との同期には対応していません。保存先は本人だけが読み書きできる train_saves です。

扉の最初の2回だけ、同一サイトの /api/hint から [Adaption Responses API](https://docs.adaptionlabs.ai/api/resources/responses/methods/create) に誤答の種類・回数区分・ヒント段階・前回の候補と許可候補を送ります。実際の入力、正解、セーブ、認証トークンは Adaption に渡しません。許可したIDを固定の日本語に変換し、失敗時は固定ヒントに戻します。3回目は端末で答えを表示します。

上限はUTCの分ごとに匿名IDあたり6回、日ごとに全体200回です。失敗もカウントします。train_limit の古い集計行の保持期間は運用時に決めてください。サービスの実料金を保証する制限ではありません。
