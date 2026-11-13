# Architecture（アーキテクチャ詳細）

## システム構成図

```
┌─────────────────────────────────────────────────┐
│                   Fly.io                        │
│                                                 │
│  ┌──────────────────────────────────────────┐   │
│  │  Dockerコンテナ（256MB RAM / 共有CPU）    │   │
│  │                                          │   │
│  │  ┌────────────┐    ┌────────────────┐   │   │
│  │  │  Express   │───▶│  dist-frontend  │   │   │
│  │  │  (API)     │    │  (Vue SPA)      │   │   │
│  │  └─────┬──────┘    └────────────────┘   │   │
│  │        │                                │   │
│  └────────┼────────────────────────────────┘   │
│           │                                     │
└───────────┼─────────────────────────────────────┘
            │
            ▼
┌───────────────────┐     ┌───────────────────────┐
│  Supabase         │     │  Cloudflare           │
│  - PostgreSQL DB  │     │  - R2 (ストレージ)    │
│  - 認証 (Auth)    │     │  - DNS / CDN          │
└───────────────────┘     └───────────────────────┘
```

## 各コンポーネントの役割

### Fly.io（コンテナ実行環境）

- Express + Vue SPA をひとつのコンテナで実行
- `fly.toml` で設定管理
- 環境変数（Secrets）は `flyctl secrets set` で登録
- 無料枠（256MB RAM）で動作

> 自宅サーバへの段階移行を進めています。コンテナイメージは GHCR にも公開しており、
> 将来的に自宅サーバのコンテナへ切り替える予定です。
> 外部公開の方法は別issueで検討します。
> 詳細は [自宅サーバでの運用](./self-hosting.md) を参照してください。

### Supabase

- **PostgreSQL**: アプリのメインデータベース
- **Auth**: 将来的な認証機能の拡張用（現状は顔認証を自前実装）
- スキーマはアプリ側（Drizzle）で管理し、Supabase の予約スキーマ名（`auth`, `storage` など）とは被らないようにする

### Cloudflare

- **R2**: 画像・ファイルのオブジェクトストレージ
- **DNS**: ドメイン管理
- 各機能で必要に応じて利用

## ディレクトリ構成

```
/
├── server/         # Express バックエンド
│   ├── routes/     # ルーティング定義
│   ├── controllers/# リクエスト・レスポンス処理
│   ├── services/   # ビジネスロジック
│   └── index.ts    # エントリポイント
├── src/            # Vue 3 フロントエンド
│   ├── views/      # ページコンポーネント
│   ├── components/ # 共通コンポーネント
│   ├── router/     # Vue Router 設定
│   └── utils/      # ユーティリティ（api.ts など）
├── db/
│   ├── schema/     # Drizzle テーブル定義
│   ├── migrations/ # 自動生成マイグレーション SQL
│   └── seeds/      # 初期データ SQL
├── types/          # DB / API 共有型定義
├── validations/    # バリデーション定義
├── dist-frontend/  # Vite ビルド成果物（自動生成）
└── dist-backend/   # tsc ビルド成果物（自動生成）
```

## API と Web の関係

- Vue SPA はブラウザで動作し、`/api/*` エンドポイントに fetch でリクエストを送る
- Express は `/api/*` を API として処理し、それ以外は `dist-frontend/index.html` を返す（SPA フォールバック）
- 開発時は Vite Dev Server（フロント）と bun --watch（バックエンド）を concurrently で同時起動

```
開発環境:
  [Vite Dev Server :5173] ←(プロキシ)→ [bun --watch :3000]

本番環境:
  [Express :3000] → /api/*        → API ハンドラ
                 → それ以外       → dist-frontend/index.html
```

## データフロー（例: レシピ取得）

```
1. ブラウザ: GET /api/recipes
2. Express router → controller → service
3. Drizzle ORM → Supabase PostgreSQL
4. PostgreSQL → Drizzle → service → controller
5. Express: JSON レスポンス返却
6. Vue: データを受け取りコンポーネントを更新
```

## デプロイフロー

```
main ブランチへの push → GitHub Actions
    ↓
1. semantic-release       # バージョン・CHANGELOG・Release の自動生成
2. bun run db:migrate:ci  # Supabase へのマイグレーション
3. GHCR へイメージを push  # ghcr.io/shintar0/home-lab
4. fly deploy             # Fly.io へのコンテナデプロイ（移行完了まで）
```

詳細は [デプロイ手順](./deploy.md) を参照。
