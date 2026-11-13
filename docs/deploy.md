# デプロイ

## 概要

本番デプロイ手順

## 構成

| レイヤー | サービス | 備考 |
| ---- | ---- | ---- |
| DB | Supabase (PostgreSQL) | 無料枠 |
| API + WEB | Fly.io (コンテナ 1 台) | 無料枠 / 256MB RAM |
| コンテナイメージ | GitHub Container Registry (GHCR) | 自宅サーバ移行用 |

バックエンド (Express) がフロントエンド (Vue) の静的ファイルも配信する構成。

> 自宅サーバへの移行を段階的に進めています。詳細は [自宅サーバでの運用](./self-hosting.md) を参照してください。

---

## 通常リリース（GitHub Actions による自動デプロイ）

`main` ブランチへの push をトリガーに GitHub Actions が自動で以下を実行する。

1. **Semantic Release**（コミットメッセージを解析してバージョン管理・CHANGELOG・GitHub Release を自動生成）
2. DB マイグレーション（`bun run db:migrate:ci`）
3. GHCR へのコンテナイメージ push（`ghcr.io/shintar0/home-lab`）
4. Fly.io へのデプロイ（`flyctl deploy --ha=false --remote-only`）

GHCR には `latest`、リリースバージョン、`sha-<commit>` のタグが push されます。
自宅サーバではこのイメージを `docker compose pull` で取得して更新します。

### 手順

1. PR を作成して `main` ブランチにマージする
2. GitHub Actions が自動で上記の処理を実行する

バージョン・タグ・CHANGELOG・GitHub Release はすべて自動生成されるため、手動での操作は不要。

### Semantic Release のコミットルール

コミットメッセージの先頭の絵文字によってバージョンが自動決定される。

| 絵文字 | 意味 | バージョン |
|--------|------|----------|
| 💥 | 破壊的変更 | major (x.0.0) |
| ✨ | 新機能 | minor (0.x.0) |
| 🐛 | バグ修正 | patch (0.0.x) |
| 🩹 | 簡易修正 | patch |
| 💄 | UI改善 | patch |
| 🚀 | 改善 | patch |
| 🔒 | セキュリティ修正 | patch |
| 🔥 | コード削除 | patch |
| 🚑 | 緊急修正 | patch |
| ♻️ 📝 🔧 など | リファクタリング・ドキュメント・設定変更 | バージョン更新なし（デプロイは実行） |

> バージョン更新なしのコミット（♻️ 📝 など）でも main にマージされれば**デプロイは実行される**。

---

## 手動デプロイ（hotfix など GitHub Actions を使わないローカルデプロイ）

GitHub Actions を経由せず、ローカルから直接デプロイする手順。

### 事前準備（初回のみ）

#### Fly.io CLI ログイン

`.devcontainer/Dockerfile` に Fly.io CLI がインストール済み。

```bash
fly auth login
```

#### Secrets（環境変数）の設定

DB 接続情報などの機密情報は `flyctl secrets` で登録する。

```bash
flyctl secrets set \
  POSTGRES_HOST="<session-pooler-host>" \
  POSTGRES_PORT="5432" \
  POSTGRES_USER="<supabase-user>" \
  POSTGRES_PASSWORD="<your-password>" \
  POSTGRES_DB="postgres" \
  POSTGRES_SSL="true"
```

> `NODE_ENV=production` と `PORT=3000` は `fly.toml` の `[env]` セクションに記載済みのため secrets 登録不要。

登録済み secrets の確認：

```bash
fly secrets list --app home-lab
```

### 手順

1. DB マイグレーションを実行する（スキーマ変更がある場合のみ）

```bash
bun run db:migrate:prod
```

2. Fly.io にデプロイする

```bash
bun run deploy:prod
```

デプロイが成功すると `https://home-lab.fly.dev` でアクセス可能になる。

### 動作確認

```bash
# ヘルスチェック
curl https://home-lab.fly.dev/api/health
# => {"status":"ok"}

# ログの確認
fly logs
```

---

## 自宅サーバへのデプロイ（準備中）

自宅サーバでは GHCR のイメージを手動で取得して更新します。

```bash
docker compose pull
docker compose up -d
```

初回セットアップ、Cloudflare Tunnel、WebAuthn の注意点などは
[自宅サーバでの運用](./self-hosting.md) を参照してください。
