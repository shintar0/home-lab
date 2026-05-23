# 開発ガイド

## 前提

- DevContainer（VSCode + Docker）を利用した開発を推奨
- `.devcontainer/` に設定があるため、VSCode の「Reopen in Container」で起動

## ローカル開発の起動

```bash
# バックエンド・フロントエンドを同時起動（推奨）
bun run dev

# 個別起動
bun run dev:backend    # Express (bun --watch) → :3000
bun run dev:frontend   # Vite Dev Server → :5173
```

> フロントエンドの Vite は `/api/*` を `:3000` にプロキシします。  
> ブラウザは `:5173` でアクセスします。

### 検証用の認証スキップ

パスキー登録が難しい検証環境では、`.env.dev` の下記フラグで認証をスキップできます。

```env
AUTH_BYPASS=true
VITE_AUTH_BYPASS=true
```

- `AUTH_BYPASS`: バックエンドの CUD セッション認証をスキップ
- `VITE_AUTH_BYPASS`: フロントの画面遷移ガードをスキップ

注意:

- 検証専用の一時設定として使用し、不要になったら `false` に戻してください
- どちらか片方だけ `true` にすると挙動が不整合になります

## ビルド

```bash
bun run build            # フロント + バックエンド両方ビルド
bun run build:frontend   # Vite ビルド → dist-frontend/
bun run build:backend    # tsc ビルド → dist-backend/
```

## テスト

```bash
bun run test                        # 全テスト実行（vitest run）
bun run test:watch                  # ウォッチモードで実行
bun run test:project <project名>    # 特定プロジェクトのみ実行
bun run test:coverage               # カバレッジ付きで実行
```

> すべてのテストはMock化されており、外部のDBインスタンスには依存しません。

## 型チェック

```bash
bun run typecheck             # フロント + バックエンド両方
bun run typecheck:frontend    # Vue / フロントエンドのみ
bun run typecheck:backend     # Express / バックエンドのみ
```

## Lint / Format

```bash
bun run format       # Biome によるフォーマット（自動修正）
bun run lint         # Biome による静的解析
bun run lint:fix     # Biome による静的解析 + 自動修正
```

## コミット前の一括チェック

```bash
bun run precommit
# 内部では: format → lint:fix → typecheck → test
```

> Lefthook による git フックも設定済みですが、手動実行も可能です。

## DB 操作

```bash
# マイグレーションファイルの生成（スキーマ変更後）
bun run db:generate <migration名>

# カスタムマイグレーションファイルの生成（データ移行など）
bun run db:generate:custom <migration名>

# マイグレーションの実行
bun run db:migrate:dev     # 開発 DB
bun run db:migrate:prod    # 本番 DB（慎重に）
bun run db:migrate:ci      # CI 環境（GitHub Actions）

# Drizzle Studio（GUI でDB閲覧・編集）
bun run db:studio
```

## DB への直接接続（psql）

```bash
# 開発 DB
PGPASSWORD=postgres psql -U postgres -d postgres -h postgres
```

詳細は [DB設計](./db.md) を参照。

## リリース

```bash
# package.json の version を更新してから実行
bun run release
```

`scripts/release.sh` を実行し、コミット・プッシュ・タグ付けを自動で行います。  
詳細は [デプロイ手順](./deploy.md) を参照。

## デバッグ・トラブルシューティング

## Cloudflare Tunnel（スマホ向けHTTPSアクセス）

パスキー登録・認証は `https://` か `localhost` でのみ動作するため、
スマホ実機で確認する場合は Cloudflare Tunnel の利用を推奨します。

### どのURLをトンネルするか

- DevContainer を使っている場合: ホストで開ける `http://localhost:10110`
- DevContainer を使っていない場合: Vite の `http://localhost:5173`

### 1. まずは一時URL（最速）で試す

ホストOS側のターミナルで実行:

```bash
cloudflared tunnel --url http://localhost:10110
```

実行後に `https://xxxx.trycloudflare.com` が表示されるので、
そのURLをスマホで開いてパスキー登録を実施します。

### 2. 固定URLに近づける（Named Tunnel + 独自ドメイン）

`trycloudflare.com` は起動ごとにURLが変わるため、
実運用に近づける場合は Named Tunnel を使います。

前提:

- Cloudflare 管理下の独自ドメインがあること
- `cloudflared` がホストOSにインストール済みであること
- Cloudflare にログイン済みであること

```bash
# 初回ログイン（ブラウザが開く）
cloudflared tunnel login

# トンネル作成
cloudflared tunnel create homelab-dev

# DNS ルーティング作成（例: dev.example.com）
cloudflared tunnel route dns homelab-dev dev.example.com
```

設定ファイル `~/.cloudflared/config.yml` を作成:

```yaml
tunnel: homelab-dev
credentials-file: /Users/<you>/.cloudflared/<tunnel-uuid>.json

ingress:
	- hostname: dev.example.com
		service: http://localhost:10110
	- service: http_status:404
```

起動:

```bash
cloudflared tunnel run homelab-dev
```

これで `https://dev.example.com` を固定URLとして利用できます。

### 3. よくあるハマりどころ

- `http://192.168.x.x` のままではパスキーは失敗する
- `ERR_NGROK_...` / `tunnel not found` は認証や設定ファイルパス不整合の可能性
- RP ID 不一致を避けるため、登録時と認証時は同じドメインを使う

### ZombieProcess の確認

```bash
ps aux | grep ' Z'
```

### ポートが使用中の場合

```bash
lsof -i :3000   # バックエンドポート
lsof -i :5173   # フロントエンドポート
```

### DB パスワード認証に失敗する場合

DevContainer のボリュームにデータが残っている場合、パスワードが更新されないことがあります。  
ホスト側から以下を実行してリセットしてください（Unixソケット経由のため認証不要）：

```bash
# コンテナ名は docker ps で確認してから実行
docker ps --format '{{.Names}}' | grep postgres
docker exec <コンテナ名> psql -U postgres -c "ALTER USER postgres WITH PASSWORD 'postgres';"
```
