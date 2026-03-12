# デプロイ

## 概要

本番デプロイ手順

## 構成

| レイヤー | サービス | 備考 |
| ---- | ---- | ---- |
| DB | Supabase (PostgreSQL) | 無料枠 |
| API + WEB | Fly.io (コンテナ 1 台) | 無料枠 / 256MB RAM |

バックエンド (Express) がフロントエンド (Vue) の静的ファイルも配信する構成。

---

## 通常リリース（GitHub Actions による自動デプロイ）

`v*` タグの push をトリガーに GitHub Actions が自動で以下を実行する。

1. DB マイグレーション（`pnpm db:migrate:ci`）
2. Fly.io へのデプロイ（`flyctl deploy --ha=false --remote-only`）

### 手順

1. `package.json` の `version` を更新する
2. `pnpm release` を実行する

```bash
# package.json の version を変更してから実行
pnpm release
```

`pnpm release` は [scripts/release.sh](../scripts/release.sh) を実行し、以下を自動で行う。

- `git add -A` → `git commit -m "🔖 v{version}"` → `git push origin main`
- `git tag v{version}` → `git push origin v{version}`

タグの push をトリガーに [.github/workflows/deploy.yaml](../.github/workflows/deploy.yaml) が起動し、デプロイが完了する。

---

## 手動リリース（hotfix など GitHub Actions を使わないローカルデプロイ）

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
pnpm db:migrate:prod
```

2. Fly.io にデプロイする

```bash
pnpm deploy:prod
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
