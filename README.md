# [home-lab](https://home-lab.fly.dev/)

![Node.js](https://img.shields.io/badge/Node.js-24-green?logo=node.js)
![pnpm](https://img.shields.io/badge/pnpm-10.33.0-F69220?logo=pnpm)
![Vue](https://img.shields.io/badge/Vue-3.5.31-42b883?logo=vue.js)
![Express](https://img.shields.io/badge/Express-5.2.1-000000?logo=express)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-4.2.2-38B2AC?logo=tailwind-css)
![daisyUI](https://img.shields.io/badge/daisyUI-5.5.19-5A0EF8?logo=daisyui)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-336791?logo=postgresql)
![drizzle](https://img.shields.io/badge/drizzle-0.45.1-0A7EA4)
![Biome](https://img.shields.io/badge/Biome-2.4.9-60A5FA)
![Lefthook](https://img.shields.io/badge/Lefthook-2.1.4-orange)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9.3-3178C6?logo=typescript)
![Vite](https://img.shields.io/badge/Vite-8.0.2-646CFF?logo=vite)
![VSCode](https://img.shields.io/badge/VSCode-IDE-007ACC?logo=visualstudiocode)
![DevContainer](https://img.shields.io/badge/DevContainer-Node%2020-blue?logo=docker)
![Fly.io](https://img.shields.io/badge/Fly.io-0.4.27-240579?logo=flydotio)
![Supabase](https://img.shields.io/badge/Supabase-Database-3ECF8E?logo=supabase)
![Cloudflare](https://img.shields.io/badge/Cloudflare-Storage-F6821F?logo=cloudflare)

![top-image](public/sample/image.png)

## Feature

- Anniversary: 記念日管理
- Authentication: 顔認証
- Bookmark: ブックマーク
- Golf: ゴルフスコア管理
- Growth: 成長曲線
- Mahjong: 麻雀スコア管理
- Mail: メール
- Manga: 漫画
- Money: 家計簿管理
- Movie: 動画
- Notify: 通知機能
- Recipe: レシピ管理
- Password: パスワード管理
- Spot: スポット管理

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
- `script/`
    - `release.sh`: リリースの自動実行スクリプト
    - `get_token.ts`: GoogleAPIのリフレッシュトークン取得スクリプト
- `server/`: Expressのコード
- `src/`: Vue3のコード
- `types/`: DB/APIのインターフェースの型定義
- `validations/`: パラメータのバリデーション定義
- `versions/`: バージョンごとの変更履歴
- `.dockerignore`: dockerビルド時にコピーしない
- `.env.dev`: 検証用環境変数
- `.env.prod`: 本番用環境変数（.git管理無し、手動でprodのDBにデプロイするときのみ利用想定）
- `.env.test`: UT用環境変数
- `.gitignore`: git（管理対象外ファイル指定）設定
- `AGENTS.md`: AIエージェントへの指示書
- `biome.json`: biome（フォーマッター）設定
- `CLAUDE.md`: Claudeへの指示書（`AGENTS.md`へのシンボリックリンク）
- `Dockerfile`: 本番デプロイ用Dockrefile
- `drizzle.config.ts`: Drizzle（ORM）設定
- `fly.toml`: fly（本番用コンテナ実行環境）設定
- `index.html`: エントリポイント
- `lefthook.yaml`: lefthook（githook）用設定
- `package.json`: 依存パッケージ・スクリプト定義
- `pnpm-lock.yaml`: pnpmの依存関係ロックファイル
- `pnpm-workspace.yaml`: pnpmワークスペース設定
- `postcss.config.js`: PostCSS設定（TailwindCSS・Autoprefixer）
- `README.md`: 説明
- `tailwind.config.js`: tailwind（CSSフレームワーク）設定
- `tsconfig.backend.json`: バックエンド用Typescript設定
- `tsconfig.frontend.json`: フロントエンド用Typescript設定
- `tsconfig.node.json`: vite.config.ts用TypeScript設定
- `vite.config.ts`: vite（ビルドツール）設定
- `vitest.config.ts`: vitest（UT）設定