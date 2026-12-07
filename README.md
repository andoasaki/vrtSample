# vrtSample — Next.js テスト自動化サンプル

Next.js の Todo アプリを題材に、**関数の単体テスト / UI・コンポーネントテスト / 実ブラウザE2E / 画像回帰（VRT）** を1つのプロジェクトにまとめたサンプルです。
E2E の各操作はスクリーンショットとして保存され、実行後に **Excel エビデンス（.xlsx）へ自動で埋め込まれます**。

## 技術スタック

| 用途 | 技術 |
| --- | --- |
| フレームワーク | Next.js 16（App Router / Turbopack）、React 19、TypeScript |
| スタイル | Tailwind CSS 4 |
| 単体・コンポーネントテスト | Vitest 5、Testing Library、jsdom |
| E2E・VRT | Playwright（Chromium） |
| エビデンスExcel | ExcelJS（画像をセルへ埋め込み） |

## セットアップ

前提: **Node.js 24.15 以上**（Vitest 5 / jsdom 31 の要件）。

```bash
npm install
npx playwright install --with-deps chromium
```

> Linux で日本語が □（豆腐）になる場合は `fonts-noto-cjk` をインストールしてください。
> `sudo apt-get install -y fonts-noto-cjk`

## コマンド

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバー起動 |
| `npm run build` | 本番ビルド（型チェック含む） |
| `npm run lint` | ESLint |
| `npm test` | 単体テスト＋コンポーネントテスト（Vitest） |
| `npm run test:watch` | Vitest のウォッチ実行 |
| `npm run test:coverage` | カバレッジ付き実行（`coverage/` に出力） |
| `npm run test:e2e` | E2E＋VRT を実行し、Excel エビデンスを生成 |
| `npm run test:vrt` | 画像回帰テストのみ実行 |
| `npm run test:e2e:update` | VRT の基準画像を更新 |
| `npm run evidence:build` | 保存済みの実行結果から Excel を再生成 |
| `npm run verify:evidence` | 生成された Excel のシート数・画像枚数を検証 |
| `npm run test:all` | 単体＋E2E＋エビデンス検証を一括実行 |

E2E は `next build && next start`（本番ビルド）をポート **3100** で自動起動します。
開発用オーバーレイなどが写り込まないため、VRT が安定します。

## ディレクトリ構成

```
src/
├─ app/                        # 画面（page.tsx / layout.tsx / globals.css）
├─ lib/
│  ├─ todos.ts                 # 純粋関数（検証・追加・削除・絞り込み）
│  └─ todos.test.ts            # ① 関数の単体テスト
└─ components/
   ├─ TodoApp.tsx              # 状態管理と画面全体
   ├─ TodoForm.tsx             # 入力・バリデーション
   ├─ TodoFilterBar.tsx        # 絞り込みタブ
   ├─ TodoList.tsx / TodoItem.tsx
   └─ __tests__/               # ② UI・コンポーネントテスト
e2e/
├─ todo.spec.ts                # ③ 実操作E2E（6シナリオ）
├─ visual.spec.ts              # ④ 画像回帰（VRT / 5画面）
├─ visual.spec.ts-snapshots/   # VRT の基準画像（コミット対象）
└─ support/
   ├─ evidence.ts              # ステップ記録＋スクリーンショット収集
   ├─ evidence-files.ts        # 保存先・型定義
   ├─ excel.ts                 # Excel エビデンス生成
   ├─ global-setup.ts          # 実行前のクリーンアップ
   ├─ global-teardown.ts       # 実行後の Excel 生成
   └─ actions.ts               # 画面操作の共通ヘルパー
scripts/
└─ verify-evidence.mjs         # 生成物の機械検証
evidence/                      # 実行時に生成（gitignore 対象）
├─ e2e-evidence.xlsx           # 最新のエビデンス
├─ e2e-evidence-YYYYMMDD-HHmmss.xlsx
├─ screenshots/                # ステップごとの PNG
└─ .raw/                       # テスト結果の JSON（Excel 生成用）
```

## アプリ仕様

- タスクの追加（前後空白はトリム、空文字と50文字超はエラー）
- 完了 / 未完了の切り替え
- すべて / 未完了 / 完了 の絞り込み
- タスクの削除、未完了件数の表示
- アクセシブルなロール（`form` / `alert` / `checkbox` / `status`）を付与し、
  テストは `getByRole` / `getByLabel` を基本にしている

## テストの構成

### ① 関数テスト（`src/lib/todos.test.ts`）

正常系・境界値・異常系を網羅します。

- `validateTitle`: 空文字 / 空白のみ / 50文字ちょうど / 51文字 / トリム
- `createTodo` / `addTodo`: 生成内容、配列の非破壊性、不正入力の例外
- `toggleTodo` / `removeTodo`: 対象のみ変更、存在しないIDは no-op
- `filterTodos` / `countRemaining` / `countCompleted`
- カバレッジしきい値: statements / lines / functions 90%、branches 85%

### ② コンポーネントテスト（`src/components/__tests__/`）

jsdom 上で実際にレンダリングし、ユーザー操作を再現します。

- `TodoForm`: 入力→送信、Enter送信、空入力・文字数超過のエラー、エラー解除
- `TodoList`: 一覧描画、空状態、チェック・削除コールバック
- `TodoApp`: 追加→完了→絞り込み→削除の一連の流れ

### ③ E2E（`e2e/todo.spec.ts`）

本番ビルドのアプリを実ブラウザで操作します。

1. タスクを2件追加できる
2. 完了状態を切り替えられる
3. 未完了・完了で絞り込める
4. タスクを削除できる
5. 空入力ではエラーが表示される
6. 50文字を超えるとエラーが表示される

各操作は `evidence.step("ステップ名", "期待結果", async () => { ... })` で記録し、
**操作後の画面**をスクリーンショットとして保存します。

### ④ 画像回帰テスト（`e2e/visual.spec.ts`）

`toHaveScreenshot()` で基準画像と比較します（初期表示 / 追加後 / 完了 / 絞り込み / エラー）。

- 基準画像: `e2e/visual.spec.ts-snapshots/*-chromium-linux.png`
- 許容差: `maxDiffPixelRatio: 0.01`
- 決定性のため、フォーカスとマウスホバーを解除し、フォント読込完了を待ってから撮影
- 基準画像は **実行環境（OS・フォント・Chromiumバージョン）に依存** します。
  別環境で差分が出る場合は、その環境で `npm run test:e2e:update` を実行して更新してください

## Excel エビデンスの仕組み

```
E2E 実行
  └─ evidence.step()
       ├─ 操作を実行
       ├─ 画面を PNG 保存（evidence/screenshots/<testId>/step-01.png）
       └─ ステップ情報を JSON 保存（evidence/.raw/<testId>.json）
  └─ globalTeardown
       └─ JSON を集約して e2e-evidence.xlsx を生成
```

- **テストごとに JSON を書き出す**ため、並列実行でも取りこぼしません
- **失敗時もエビデンスが残ります**。失敗したステップには赤背景でエラー内容を追記し、
  ステップ外で失敗した場合も「失敗時の画面」を自動追加します
- リトライした場合は最後の実行結果で上書きされます

### シート構成

| シート | 内容 |
| --- | --- |
| サマリー | 実行日時・環境・ケース数・成功/失敗・ステップ数・画像枚数・合計時間・失敗理由。テスト名は詳細シートへのリンク |
| ケース別シート | ステップごとに「No / ステップ / 確認内容・期待結果 / 結果 / 実行時刻」とスクリーンショットを埋め込み |

- 画像は外部参照ではなく **xlsx 内に埋め込まれる**ため、ファイル単体で配布できます
- 画像は幅 720px（高さ最大 520px）に縮小し、行の高さを自動調整します
- iBizOffice など一部のビューア向けに、画像の `xdr:spPr/a:xfrm/a:ext` を実サイズへ補正して出力します
- 結果セルは成功=緑、失敗=赤で色分けします

### 生成物の検証

```bash
npm run verify:evidence
```

サマリーの件数と実際のシート数・画像枚数が一致するか、各シートに画像があるかを検査します。

## VRT（画像回帰）の運用

```bash
# 基準画像を更新（意図した UI 変更のときだけ実行）
npm run test:e2e:update

# 比較のみ
npm run test:vrt
```

- 差分が出た場合は `playwright-report/` の HTML レポートで expected / actual / diff を確認できます
- CI で運用する場合は、基準画像を生成した環境と同じ Docker イメージ・フォント・
  Playwright バージョンを使うと安定します

## トラブルシューティング

| 症状 | 対処 |
| --- | --- |
| E2E でポート 3100 が使用中 | 起動中のサーバーを停止してください（`reuseExistingServer` は無効です） |
| VRT が全画面で差分になる | フォント差異が原因のことが多いです。環境を揃えるか基準画像を更新してください |
| 日本語が □ になる | `fonts-noto-cjk` を導入してください |
| iBizOffice で画像が表示されない | 現行版は生成時に画像サイズを補正済みです。古いファイルは `npm run evidence:build` で再生成してください |
| Excel を作り直したい | `npm run evidence:build`（`evidence/.raw` から再生成） |
