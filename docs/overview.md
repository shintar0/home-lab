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

## 関連ドキュメント

- [アーキテクチャ詳細](./architecture.md)
- [開発ガイド](./dev.md)
- [デプロイ手順](./deploy.md)
- [セキュリティ・Secrets](./security.md)
- [API設計](./api.md)
- [DB設計](./db.md)
- [Web（フロントエンド）設計](./web.md)
