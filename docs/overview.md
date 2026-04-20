# Overview（全体像）

## プロジェクト概要

home-lab は家庭内で利用する複数の管理機能を一つのアプリにまとめたプライベートウェブアプリです。  
バックエンドとフロントエンドをひとつの Express アプリとして提供し、Fly.io にデプロイされます。

## 主要機能

| 機能 | 概要 |
|------|------|
| Anniversary | 記念日の登録・管理 |
| Authentication | 顔認証によるログイン |
| Bookmark | ブックマーク管理（ブックマークレット連携） |
| Golf | ゴルフスコア管理 |
| Growth | 子どもの成長曲線（身長・体重） |
| Karaoke | カラオケ持ち曲管理 |
| Mahjong | 麻雀スコア管理 |
| Mail | メール送受信 |
| Manga | 漫画管理 |
| Money | 家計簿管理 |
| Movie | 動画管理 |
| Notify | プッシュ通知 |
| Recipe | レシピ管理 |
| Password | パスワード管理 |
| Spot | スポット（場所）管理 |

## 技術スタック

| レイヤー | 技術 | バージョン |
|----------|------|----------|
| 言語 | TypeScript | 5.x |
| ランタイム | Node.js | 24 |
| パッケージマネージャ | pnpm | 10.x |
| バックエンドフレームワーク | Express | 5.x |
| フロントエンドフレームワーク | Vue 3 | 3.x |
| CSS フレームワーク | TailwindCSS + daisyUI | 4.x / 5.x |
| ビルドツール | Vite | 8.x |
| ORM | Drizzle | 0.x |
| DB | PostgreSQL（Supabase） | 17 |
| Linter / Formatter | Biome | 2.x |
| Git フック | Lefthook | 2.x |
| コンテナ実行環境 | Fly.io | - |
| ストレージ | Cloudflare R2 など | - |

## モノリシック構成

バックエンドとフロントエンドは同一リポジトリで管理されています。  
Express サーバーがフロントエンドのビルド成果物（`dist-frontend/`）を静的ファイルとして配信します。

```
[ブラウザ] ←→ [Express + Vue SPA] ←→ [Supabase (PostgreSQL)]
                    ↕
             [Cloudflare / 外部サービス]
```

## Directories & Files

- `.devcontainer`
    - `compose.yaml`: DevContainer起動用のDocker Compose設定
    - `devcontainer.json`: DevContainerの定義（VSCode拡張機能・マウント設定など）
    - `Dockerfile`: DevContainer用のDockerイメージ定義
- `.github`
    - `workflows/deploy.yaml`: GitHubActionsを利用したCD設定ファイル
    - `copilot-instructions.md`: GitHubCopilotへの指示書（`../AGENTS.md`へのシンボリックリンク）
- `.local`: git管理しないメモ
- `.pnpm-store`: pnpmのパッケージキャッシュ
- `.vscode/settings.json`: VSCodeの環境設定
- `db/`: DB関連
    - `migrations/`: Drizzle Kitが自動生成するマイグレーションSQL
    - `schema/`: DBのスキーマ・テーブル定義
    - `seeds/`: 初期データ・マスタデータのSQL
- `dist-backend/`: サーバ側の成果物（tscが自動生成）
- `dist-frontend/`: フロント側の成果物（viteが自動生成）
- `docs/`: ドキュメント
    - `overview.md`: プロジェクト全体像・技術スタック
    - `architecture.md`: システムアーキテクチャ詳細
    - `dev.md`: 開発ガイド（起動・テスト・DB操作など）
    - `deploy.md`: デプロイ手順
    - `security.md`: セキュリティ・Secrets管理
    - `api.md`: API設計
    - `db.md`: DB設計
    - `web.md`: Web（フロントエンド）設計
- `node_modules/`: 依存パッケージ（pnpm管理）
- `public/`: ファビコン・Web App Manifestなどのフロント静的ファイル
- `scripts/`
    - `get_token.ts`: GoogleAPIのリフレッシュトークン取得スクリプト
- `server/`: Expressのコード
- `src/`: Vue3のコード
- `types/`: DB/APIのインターフェースの型定義
- `validations/`: パラメータのバリデーション定義
- `.dockerignore`: dockerビルド時にコピーしない
- `.env.dev`: 検証用環境変数
- `.env.prod`: 本番用環境変数（.git管理無し、手動でprodのDBにデプロイするときのみ利用想定）
- `.env.test`: UT用環境変数
- `.gitignore`: git管理対象外ファイル指定
- `AGENTS.md`: AIエージェントへの指示書
- `biome.json`: biome（フォーマッター）設定
- `CLAUDE.md`: Claudeへの指示書（`AGENTS.md`へのシンボリックリンク）
- `Dockerfile`: 本番デプロイ用Dockerfile
- `drizzle.config.ts`: Drizzle（ORM）設定
- `fly.toml`: fly（本番用コンテナ実行環境）設定
- `index.html`: エントリポイント
- `lefthook.yaml`: lefthook（githook）用設定
- `package.json`: 依存パッケージ・スクリプト定義
- `pnpm-lock.yaml`: pnpmの依存関係ロックファイル
- `pnpm-workspace.yaml`: pnpmワークスペース設定
- `postcss.config.js`: PostCSS設定（TailwindCSS・Autoprefixer）
- `README.md`: 説明
- `tsconfig.backend.json`: バックエンド用TypeScript設定
- `tsconfig.frontend.json`: フロントエンド用TypeScript設定
- `tsconfig.node.json`: vite.config.ts用TypeScript設定
- `vite.config.ts`: vite（ビルドツール）設定
- `vitest.config.ts`: vitest（UT）設定

## 関連ドキュメント

- [アーキテクチャ詳細](./architecture.md)
- [開発ガイド](./dev.md)
- [デプロイ手順](./deploy.md)
- [セキュリティ・Secrets](./security.md)
- [API設計](./api.md)
- [DB設計](./db.md)
- [Web（フロントエンド）設計](./web.md)
