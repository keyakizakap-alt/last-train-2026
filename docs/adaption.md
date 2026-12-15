# 小鳥の車掌に Adaption API を組み込む

[作品紹介](../README.md) ／ [開発ガイド](development.md)

**状態：導入設計。** 現在の main は固定ヒントで動作し、外部推論を呼び出しません。以下の API、設定項目、制限値は実装予定の仕様です。環境変数を追加するだけでは有効になりません。

## 同じ問題でも、迷い方によって声をかけ分ける

たとえば第1便の到着時刻を考えている人が、切符に印刷された時刻をそのまま入力したとき。車掌が「それは出発の時刻だよ。列車に乗っている時間は何分かな？」と尋ねる。分の繰り上がりで迷った人には「長い針が一周すると、短い針はどう動くかな？」と尋ねる。

初版は**扉の錠のヒント1・2段目**に限定します。AI は状況を読んで次に注目する点を選びます。表示する日本語はゲーム側で検証済みの文面を使います。3段目は従来の答えを表示し、正誤判定と結末も従来どおりゲームが決めます。

## 構成

```mermaid
flowchart TD
  A["扉でヒントを押す"] --> B{"AI利用がオンで1・2段目？"}
  B -->|いいえ| F["固定ヒント"]
  B -->|はい| C["ヒントAPIで入力と残枠を確認"]
  C -->|利用可能| D["Adaption Responses API"]
  C -->|上限・設定不足| F
  D --> E{"許可した候補IDか？"}
  E -->|はい| G["対応する車掌の台詞を表示"]
  E -->|失敗・時間切れ| F
```

現行の GitHub Pages はそのまま静的版として運用できます。AI 版は別途、サーバー側で動く窓口を用意します。推奨案は同じオリジンでゲームと Vercel Functions の `POST /api/hint` を配信する構成です。Pages をフロントに残す場合は API の絶対URLを指定し、許可するブラウザのオリジンを `https://keyakizakap-alt.github.io` に限定します。旧版も同じオリジンなので、CORSだけで利用者やリポジトリを識別できません。

## ゲームから送るデータ

ヒント利用は初期オフ。オンにする前に、迷い方の分類とヒント段階などが外部処理されることを伝えます。誤答は `unlock()` 内で分類し、入力した数字は送信しません。

```json
{"level":1,"mistake":"departure","attempts":"one","previous":"none"}
```

| 項目 | 許可する値 |
| --- | --- |
| level | 整数 1、2 |
| mistake | none、departure、carry、other |
| attempts | zero、one、many |
| previous | none、reading、duration、rollover |

未回答は none、発車時刻と一致したら departure、分が60以上なら carry、その他は other。正解時は呼びません。便番号、人物名、正解、自由入力、保存データ、ユーザー識別子を推論先に渡しません。

## サーバーでの処理

1. JSON の POST のみ受け付け、上限を1 KiBにする。未定義キー、範囲外、型違いを拒否する。本文をそのままプロンプトに連結しない。
2. 共有ストアで利用者ごとに毎分6回、全体で日次200回を初期上限案とし、呼び出し前に枠を確保する。上限管理が停止した場合も固定ヒントに戻す。実際の費用上限はモデル単価と予算の確認後に別途決める。
3. 検証した分類から入力文を組み立てる。前回選んだ候補を除き、残る候補IDから一つ選ばせる。出力形式はIDのみ。ツール呼び出しや会話履歴は使わない。
4. 下記の公式エンドポイントへサーバーからだけ送る。設定名は `ADAPTION_API_KEY` と `ADAPTION_MODEL`。モデルIDは利用可能な一覧で確認する。キーをHTML、Git、公開用環境変数、ログに含めない。

```http
POST https://api.prod.adaptionlabs.ai/api/v1/responses
Authorization: Bearer <サーバー側の ADAPTION_API_KEY>
Content-Type: application/json
```

```json
{
  "model": "<ADAPTION_MODEL の値に置換>",
  "instructions": "到着時刻の謎で次に注目させる点を選ぶ。reading は時刻表、duration は所要時間、rollover は繰り上がり。候補からIDを一つだけ返す。",
  "input": "1段目。発車時刻をそのまま入力。誤答1回。候補 reading, duration, rollover",
  "max_output_tokens": 64,
  "store": false
}
```

5. 完了した応答の `output_text` を前後の空白だけ除いて照合する。候補と完全一致した場合だけ次の形式を返す。説明文、HTML、未知のID、前回と同じIDは不採用。生の応答は画面に渡さない。

```json
{"source":"adaption","hintId":"duration"}
```

| ID | 1段目の台詞例 | 2段目の台詞例 |
| --- | --- | --- |
| reading | 時刻表の「発」はどんな意味かな？ | 扉に入れるのは、列車が着くほうの時刻だよ。 |
| duration | 列車に乗っている時間は何分かな？ | 発車時刻に、所要時間を足してみよう。 |
| rollover | 長い針が一周すると、短い針はどう動くかな？ | 60分で次の時間。日付が変わったら時は00だよ。 |

## 画面と失敗時の動き

- `tip()` は固定文の計算を先に行う。AI が有効な場合だけ問い合わせ、応答待ちの間はヒントの連打を防ぐ。解錠と戻る操作は止めない。
- サーバーは4秒、画面は5秒で打ち切る。未設定、上限超過、通信失敗、応答不正では同じ段階の固定文を表示する。1回の操作で2段階進めない。
- 画面を離れた場合は通信を中断する。便・区間・画面・要求番号が変わったら古い結果を捨てる。台詞は `textContent` で表示する。
- 記録は処理時間、成否区分、回数だけに絞る。APIキーや入力本文を記録しない。`store: false` だけで事業者側の保存方針全体を保証しない。

## 受け入れ確認

| 状況 | 期待する結果 |
| --- | --- |
| AIオフ、鍵以外の謎、3段目 | 外部呼び出しは0回 |
| 正しいID、未知のID、時間切れを模擬 | 正しいIDだけ採用し、残りは固定文 |
| ヒント連打、直後の降車、2026号で次の区間へ移動 | 二重送信や古い台詞の混入がない |
| API停止、上限到達 | 全便を固定ヒントで完走できる |

公開判断の前に、固定版とAI版で「ヒント直後に同じ誤答を繰り返した回数」と「待ち時間」を試遊で比較します。現時点で効果の検証や実APIへの送信は行っていません。

## 参照先

- [Adaption公式 Responses API](https://docs.adaptionlabs.ai/api/resources/responses/methods/create)
- [Adaption公式 APIリファレンス](https://docs.adaptionlabs.ai/api/)
- [旧開発版のサーバー処理](https://github.com/keyakizakap-alt/da-syutsu-game/blob/main/server/adaption.ts) と [旧仕様の変更記録](https://github.com/keyakizakap-alt/da-syutsu-game/blob/main/docs/SPEC_CHANGES.md) は設計の参考。現行リポジトリには移植していません。
