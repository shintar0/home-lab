# 自宅サーバでの運用（準備中）

Fly.io から自宅サーバへ段階的に移行するための手順です。  
現時点では Fly.io へのデプロイも残しており、自宅サーバで動作確認できた後に Fly.io 側を削除します。

## 方針

- アプリのコンテナイメージを GitHub Container Registry (GHCR) に公開する
- 自宅サーバでは `docker compose pull` / `docker compose up -d` で手動更新する
- 自動デプロイは行わない
- インターネットへの公開方法は別issueで対応する
- DB (Supabase) とストレージ (Cloudflare R2) は引き続き外部サービスを利用する
- cron（通知・バックアップ）はアプリ内で実行するため、コンテナは1台のみ動かす

## 構成

```
[自宅サーバ]
  └─ home-lab コンテナ (Express + Vue SPA)
        ├─ Supabase (PostgreSQL)
        └─ Cloudflare R2
```

外部公開時は、自宅サーバ内のリバースプロキシ等から
`http://127.0.0.1:3000` へ転送する想定です。

## コンテナイメージ

`main` ブランチへの push 時に GitHub Actions がイメージをビルドし、GHCR へ push します。

| タグ | 用途 |
| ---- | ---- |
| `ghcr.io/shintar0/home-lab:latest` | 最新版 |
| `ghcr.io/shintar0/home-lab:<version>` | リリースバージョン固定 |
| `ghcr.io/shintar0/home-lab:sha-<commit>` | コミット固定・ロールバック用 |

コミットメッセージに `[no-deploy]` が含まれる場合は、リリース・イメージ push・Fly.io デプロイをすべてスキップします。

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
- `POSTGRES_*`: Supabase の接続情報
- `R2_*`, `SLACK_WEBHOOK_URL`: 各機能の認証情報

### 5. コンテナを起動する

```bash
docker compose pull
docker compose up -d
docker compose ps
```

ヘルスチェック:

```bash
curl http://127.0.0.1:3000/api/health
# => {"status":"ok"}
```

## 外部公開

外部公開の方法（Cloudflare Tunnel 等）は別issueで対応します。  
公開時は `127.0.0.1:3000` へ転送するように設定してください。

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
- GHCR に公開するイメージは従来どおり認証ありでビルドされる（Fly.io 用）

## WebAuthn（パスキー）の注意

パスキーは `RP_ID` に紐づきます。Fly.io の `home-lab.fly.dev` から別ドメインへ移行すると、既存のパスキーは利用できません。

移行後に各端末でパスキーを再登録してください。必要に応じて、旧ドメイン用のパスキーをDBから削除します。

## 注意事項

- アプリの cron はコンテナ内で動作するため、複数台で起動しないこと
- `3000` 番ポートは `127.0.0.1` にのみ公開し、直接インターネットへ出さないこと
- `.env.prod` は Git にコミットしないこと
- 自宅サーバの停止・再起動に備えて `restart: unless-stopped` を設定済み
