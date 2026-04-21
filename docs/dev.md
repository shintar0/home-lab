# 開発ガイド

## 前提

- DevContainer（VSCode + Docker）を利用した開発を推奨
- `.devcontainer/` に設定があるため、VSCode の「Reopen in Container」で起動

## ローカル開発の起動

```bash
# バックエンド・フロントエンドを同時起動（推奨）
bun run dev

# 個別起動
bun run dev:backend    # Express (tsx watch) → :3000
bun run dev:frontend   # Vite Dev Server → :5173
```

> フロントエンドの Vite は `/api/*` を `:3000` にプロキシします。  
> ブラウザは `:5173` でアクセスします。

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

> DB スキーマを変更した場合は、テスト前に以下を実行してください：
> ```bash
> bun run db:migrate:test
> ```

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
bun run db:migrate:test    # テスト DB
bun run db:migrate:prod    # 本番 DB（慎重に）
bun run db:migrate:ci      # CI 環境（GitHub Actions）

# Drizzle Studio（GUI でDB閲覧・編集）
bun run db:studio
```

## DB への直接接続（psql）

```bash
# 開発 DB
PGPASSWORD=postgres psql -U postgres -d postgres -h postgres

# テスト DB
PGPASSWORD=test_password psql -U test_user -d test_db -h test-postgres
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
