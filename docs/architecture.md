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
│  Postgres         │     │  SeaweedFS            │
│  - ローカル DB    │     │  - S3 互換ストレージ  │
└───────────────────┘     └───────────────────────┘
```

## 各コンポーネントの役割

### 自宅サーバ（コンテナ実行環境）

- Express + Vue SPA をひとつのコンテナで実行
- Docker Compose で管理（`home-lab-runtime/compose.yaml`）
- 環境変数は `.env.prod` で管理
- LAN 内専用のため認証は無効（`AUTH_BYPASS=true`）

> Fly.io からの移行は 2026-12-17 に完了し、Fly のアプリは削除済み。
> 詳細は [自宅サーバでの運用](./self-hosting.md) を参照してください。

### PostgreSQL（自宅サーバ）

- **PostgreSQL**: アプリのメインデータベース（`home-lab-postgres` コンテナ）
- 認証はアプリ内で実装しており（顔認証・パスキー）、外部の認証サービスは使わない
- スキーマはアプリ側（Drizzle）で管理する

### SeaweedFS（自宅サーバ）

- **S3 互換ストレージ**: 画像・ファイルのオブジェクトストレージ（`home-lab-storage` コンテナ）
- メディアとバックアップを保存する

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
3. Drizzle ORM → PostgreSQL（自宅サーバ）
4. PostgreSQL → Drizzle → service → controller
5. Express: JSON レスポンス返却
6. Vue: データを受け取りコンポーネントを更新
```

## デプロイフロー

```
main ブランチへの push → GitHub Actions
    ↓
1. semantic-release       # バージョン・CHANGELOG・Release の自動生成
2. GHCR へイメージを push  # ghcr.io/shintar0/home-lab
```

詳細は [デプロイ手順](./deploy.md) を参照。
