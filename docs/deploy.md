# デプロイ

## 概要

本番デプロイ手順

## 構成

| レイヤー | サービス | 備考 |
| ---- | ---- | ---- |
| DB | Supabase (PostgreSQL) | 無料枠 |
| API + WEB | Fly.io (コンテナ 1 台) | 無料枠 / 256MB RAM |

バックエンド (Express) がフロントエンド (Vue) の静的ファイルも配信する構成。

## CD

基本的には[GitHub Actions](.github/workflows/deploy.yaml)で自動デプロイ

## 1. 事前準備

### インストール

> 一度実施すればOKですでに実施済み

必要なツールの`Fly.io CLI`は[.devcontainer/Dockerfile](.devcontainer/Dockerfile)でインストール済み

### ログイン

```bash
fly auth login
```

## 2. Supabase の設定（DB）

### 接続情報の記載

> 一度実施すればOKですでに実施済み

[.env.prod](.env.prod)に接続情報を記載済み

- Supabase への接続は SSL が必須（検証スキップ）。`server/db.ts` は `NODE_ENV=production` のとき自動で SSL を有効化する。
- Supabase への接続は IPV4 にするため、 Direct connection ではなく Session pooler にする必要あり。

### マイグレーションの実行

```bash
pnpm db:migrate:prod
```

## 3. Fly.io の設定（API + WEB）

### アプリの作成

> 一度実施すればOKですでに実施済み

```bash
node@7dfa74c7c9ca:/workspace$ fly apps create home-lab
$ automatically selected personal organization: Matsui Shintaro
$ New app created: home-lab
```

### Secrets（環境変数）の設定

> 一度実施すればOKですでに実施済み

DB 接続情報などの機密情報は `flyctl secrets` で登録する。

```bash
node@7dfa74c7c9ca:/workspace$ flyctl secrets set \
  POSTGRES_HOST="<session-pooler-host>" \
  POSTGRES_PORT="5432" \
  POSTGRES_USER="<supabase-user>" \
  POSTGRES_PASSWORD="<your-password>" \
  POSTGRES_DB="postgres" \
  POSTGRES_SSL="true"
Secrets are staged for the first deployment
```

> `NODE_ENV=production` と `PORT=3000` は `fly.toml` の `[env]` セクションに記載済みのため secrets 登録不要。

## 4. デプロイ

```bash
# ソースコードを Fly.io のリモートビルダーに送信してデプロイ
# --remote-only により、ローカルに Docker が不要
# --ha=false: 「High Availability（高可用性）」の拒否
# 内部で実行されるのは: fly deploy --ha=false --remote-only
pnpm deploy:prod
```

デプロイが成功すると `https://home-lab.fly.dev` でアクセス可能になる。

## 5. 動作確認

```bash
# ヘルスチェック
curl https://<your-app-name>.fly.dev/api/health
# => {"status":"ok"}

# ログの確認
fly logs
```

## 6. 再デプロイ（更新時）

```bash
pnpm deploy:prod
```

マイグレーションが必要な場合は先にローカルから実行する（手順 2 参照）。

## その他

fly.ioに登録したsecretsを取得するコマンド

```bash
fly secrets list --app home-lab
```