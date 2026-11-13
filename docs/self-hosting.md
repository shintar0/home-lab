# 自宅サーバでの運用（準備中）

Fly.io から自宅サーバへ段階的に移行するための手順です。  
現時点では Fly.io へのデプロイも残しており、自宅サーバで動作確認できた後に Fly.io 側を削除します。

## 方針

- アプリのコンテナイメージを GitHub Container Registry (GHCR) に公開する
- 自宅サーバでは `docker compose pull` / `docker compose up -d` で手動更新する
- インターネット公開は Cloudflare Tunnel を使う（ポート開放不要）
- DB (Supabase) とストレージ (Cloudflare R2) は引き続き外部サービスを利用する
- cron（通知・バックアップ）はアプリ内で実行するため、コンテナは1台のみ動かす

## 構成

```
[ブラウザ]
    │ HTTPS
    ▼
[Cloudflare]
    │ Cloudflare Tunnel
    ▼
[自宅サーバ]
  ├─ cloudflared
  └─ home-lab コンテナ (Express + Vue SPA)
        ├─ Supabase (PostgreSQL)
        └─ Cloudflare R2
```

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
- `GMAIL_*`, `R2_*`, `SLACK_WEBHOOK_URL`: 各機能の認証情報
- `TUNNEL_TOKEN`: Compose 内で cloudflared を動かす場合のみ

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

## Cloudflare Tunnel

### ホスト側で cloudflared を動かす場合

Cloudflare のダッシュボードでトンネルを作成し、公開ホスト名の転送先を以下に設定します。

```
http://localhost:3000
```

### Compose 内で cloudflared を動かす場合

`.env.prod` に `TUNNEL_TOKEN` を設定し、`tunnel` プロファイルを有効にします。

```bash
docker compose --profile tunnel up -d
```

Cloudflare 側の転送先は以下に設定します。

```
http://app:3000
```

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

## WebAuthn（パスキー）の注意

パスキーは `RP_ID` に紐づきます。Fly.io の `home-lab.fly.dev` から別ドメインへ移行すると、既存のパスキーは利用できません。

移行後に各端末でパスキーを再登録してください。必要に応じて、旧ドメイン用のパスキーをDBから削除します。

## 注意事項

- アプリの cron はコンテナ内で動作するため、複数台で起動しないこと
- `3000` 番ポートは `127.0.0.1` にのみ公開し、直接インターネットへ出さないこと
- `.env.prod` は Git にコミットしないこと
- 自宅サーバのIPが変動しても Cloudflare Tunnel なら影響を受けない
- 自宅サーバの停止・再起動に備えて `restart: unless-stopped` を設定済み
