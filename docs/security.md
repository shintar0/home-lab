# セキュリティ・Secrets 管理

## 環境変数ファイル

| ファイル | 用途 | git 管理 |
|----------|------|---------|
| `.env.dev` | ローカル開発用 | ✅ 管理あり（機密情報なし） |
| `.env.prod` | 本番用（ローカルから直接デプロイ時のみ使用） | ❌ `.gitignore` 対象 |

## 本番環境の Secrets 管理（Fly.io）

本番環境の機密情報は `flyctl secrets` で Fly.io に登録します。  
`.env.prod` ファイルはローカルの手動デプロイ時にのみ使用し、**git には絶対にコミットしないこと**。

### Secrets の登録

```bash
flyctl secrets set \
  POSTGRES_HOST="<session-pooler-host>" \
  POSTGRES_PORT="5432" \
  POSTGRES_USER="<supabase-user>" \
  POSTGRES_PASSWORD="<your-password>" \
  POSTGRES_DB="postgres" \
  POSTGRES_SSL="true"
```

### 登録済み Secrets の確認

```bash
fly secrets list --app home-lab
```

> `NODE_ENV=production` と `PORT=3000` は `fly.toml` の `[env]` セクションに記載済みのため、  
> secrets 登録は不要です。

## 自宅サーバの Secrets 管理

自宅サーバでは `.env.prod` に環境変数をまとめて管理し、Docker Compose の `env_file` で読み込みます。

```bash
cp .env.prod.example .env.prod
chmod 600 .env.prod
```

- `.env.prod` は **Git にコミットしないこと**
- `APP_BASE_URL`、`RP_ID`、`RP_ORIGIN` は公開ドメインに合わせて設定する
- コンテナイメージ取得のため、`read:packages` 権限の Personal Access Token で GHCR にログインする

```bash
echo "<GitHub PAT>" | docker login ghcr.io -u <GitHubユーザー名> --password-stdin
```

詳細は [自宅サーバでの運用](./self-hosting.md) を参照してください。

## CI/CD の Secrets 管理（GitHub Actions）

GitHub Actions ワークフロー（`.github/workflows/deploy.yaml`）で使用する Secrets は  
GitHub リポジトリの Settings → Secrets and variables → Actions で管理します。

## 認証の仕組み

- 顔認証による独自認証を実装（`server/` 配下の認証関連コード参照）
- Supabase Auth は現状メインの認証には使用していないが、将来的な拡張で利用可能

## セキュリティ上の注意事項

- API キーや DB パスワードをソースコードにハードコーディングしないこと
- `.env.prod` を誤って git add しないよう `.gitignore` を定期的に確認すること
- 外部からのリクエストに対するバリデーションは `validations/` で定義し、必ずサーバー側でも実施すること
- SQL インジェクション対策として、クエリは Drizzle ORM 経由で発行し、生 SQL は最小限に留めること
