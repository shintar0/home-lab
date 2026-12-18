# 自宅サーバでの運用

Fly.io / Supabase / Cloudflare R2 から自宅サーバへ移行済みの構成です。  
DB とストレージも自宅サーバ内のコンテナで動かします。

## 方針

- アプリのコンテナイメージを GitHub Container Registry (GHCR) に公開する
- 自宅サーバでは `docker compose pull` / `docker compose up -d` で手動更新する
- 自動デプロイは行わない
- 外部公開は行わず、LAN 内からのみ利用する
- DB（PostgreSQL）とストレージ（SeaweedFS）も自宅サーバ内で動かす
- cron（通知・バックアップ）はアプリ内で実行するため、コンテナは1台のみ動かす

## 構成

```
[自宅サーバ]
  ├─ home-lab コンテナ (Express + Vue SPA)
  ├─ PostgreSQL 17 コンテナ
  └─ SeaweedFS コンテナ（S3 互換）
```

実行用の compose と環境変数は `~/Documents/home-lab-runtime/` に置きます。
`compose.yaml` は `192.168.11.33:3100` で受ける構成です。

## コンテナイメージ

`main` ブランチへの push 時に GitHub Actions がイメージをビルドし、GHCR へ push します。

| タグ | 用途 |
| ---- | ---- |
| `ghcr.io/shintar0/home-lab:latest` | 最新版 |
| `ghcr.io/shintar0/home-lab:<version>` | リリースバージョン固定 |
| `ghcr.io/shintar0/home-lab:sha-<commit>` | コミット固定・ロールバック用 |

コミットメッセージに `[no-deploy]` が含まれる場合は、リリースとイメージ push をスキップします。

> パッケージが private の場合、自宅サーバで `docker login ghcr.io` が必要です。  
> `read:packages` 権限を持つ Personal Access Token を使用してください。

## 初回セットアップ

### 1. Docker を用意する

自宅サーバに Docker / Docker Compose v2 をインストールします。

### 2. リポジトリを配置する

`compose.yaml` と `.env.prod` を自宅サーバの任意のディレクトリに配置します。  
Git から clone しても構いません。

### 3. GHCR にログインする

```bash
echo "<GitHub PAT>" | docker login ghcr.io -u <GitHubユーザー名> --password-stdin
```

### 4. 環境変数を設定する

```bash
cp .env.prod.example .env.prod
chmod 600 .env.prod
```

`.env.prod` の値を実際の環境に合わせて編集します。特に以下は必須です。

- `APP_BASE_URL`: 通知に記載する公開URL
- `RP_ID` / `RP_ORIGIN`: WebAuthn の公開ドメイン（HTTPS必須）
- `POSTGRES_*`: 自宅サーバの Postgres 接続情報（`home-lab-runtime/.env` の `LOCAL_DB_*` で上書き）
- `R2_*`: SeaweedFS（S3 互換）の接続情報
- `SLACK_WEBHOOK_URL`: Slack 通知の Webhook

### 5. コンテナを起動する

```bash
docker compose pull
docker compose up -d
docker compose ps
```

ヘルスチェック:

```bash
curl http://192.168.11.33:3100/api/health
# => {"status":"ok"}
```

## LAN 内からのアクセス

自宅サーバの LAN IP にのみバインドするため、外部からは直接アクセスできません。  
`http://192.168.11.33:3100/` を開いて利用します。

## 更新手順

```bash
docker compose pull
docker compose up -d
docker compose ps
```

特定バージョンに固定する場合:

```bash
IMAGE_TAG=7.7.0 docker compose pull
IMAGE_TAG=7.7.0 docker compose up -d
```

ロールバックする場合は、`IMAGE_TAG` に `sha-<commit>` を指定して同じ手順を実行します。

## 認証を無効にする（LAN 内専用）

自宅サーバを LAN 内だけで使う場合は、認証を無効にしてビルドできる。

```bash
docker build --build-arg VITE_AUTH_BYPASS=true -t ghcr.io/shintar0/home-lab:local .
```

`.env.prod` に `AUTH_BYPASS=true` を設定する。起動時に警告ログが出る。

- 認証を無効にすると、URL を知っていれば誰でも操作できる。**外部公開する構成では使わないこと**
- GHCR に公開するイメージは従来どおり認証ありでビルドされる

## WebAuthn（パスキー）の注意

パスキーは `RP_ID` に紐づきます。旧ドメインから移行した場合は、各端末でパスキーを再登録してください。  
必要に応じて、旧ドメイン用のパスキーを DB から削除します。

## 注意事項

- アプリの cron はコンテナ内で動作するため、複数台で起動しないこと
- `3100` 番ポートは自宅サーバの LAN IP にのみ公開し、直接インターネットへ出さないこと
- `.env.prod` は Git にコミットしないこと
- 自宅サーバの停止・再起動に備えて `restart: unless-stopped` を設定済み
