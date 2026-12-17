# デプロイ

## 概要

自宅サーバ（envy）で Docker Compose により運用する。CI はリリースとイメージ公開のみを担当する。

## 構成

| レイヤー | サービス | 備考 |
| ---- | ---- | ---- |
| DB | Postgres 17（ローカル） | `home-lab-postgres` |
| ストレージ | SeaweedFS（S3 互換、ローカル） | `home-lab-storage` |
| API + WEB | 自宅サーバのコンテナ | `home-lab-app` |
| コンテナイメージ | GitHub Container Registry (GHCR) | CI が push |
| 認証 | なし（LAN 内専用） | `AUTH_BYPASS=true` で起動 |

バックエンド (Express) がフロントエンド (Vue) の静的ファイルも配信する構成。

詳細は [自宅サーバでの運用](./self-hosting.md) を参照。

---

## 自動パイプライン（main ブランチへの push）

GitHub Actions が以下を実行する。

1. **Semantic Release**（バージョン・CHANGELOG・GitHub Release の自動生成）
2. GHCR へのコンテナイメージ push（`ghcr.io/shintar0/home-lab`、`latest` / バージョン / `sha-<commit>`）

> DB マイグレーションとサーバへの反映は CI では行わない。
> 本番 DB が LAN 内にあるため、GitHub Actions からは到達できない。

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
| ♻️ 📝 🔧 など | リファクタリング・ドキュメント・設定変更 | バージョン更新なし（イメージは push） |

---

## 自宅サーバへの反映

```bash
# 1. スキーマ変更があるときだけマイグレーション
~/Documents/server-ops/scripts/migrate.sh

# 2. イメージをビルドして入れ替え
cd ~/Documents/home-lab
docker build --build-arg VITE_AUTH_BYPASS=true -t ghcr.io/shintar0/home-lab:local .

cd ~/Documents/home-lab-runtime
docker compose up -d --force-recreate app
```

GHCR のイメージを使う場合は `docker login ghcr.io`（`read:packages` 権限）が必要。
プライベートパッケージのため、匿名では取得できない。

## 動作確認

```bash
curl http://192.168.11.33:3100/api/health
# => {"status":"ok"}

docker logs --tail 20 home-lab-app
```

## ロールバック

* 直前のコミットに戻して再ビルドする
* GHCR の `sha-<commit>` タグを使う場合は `IMAGE_TAG` を指定して `docker compose up -d`

## 注意

* 認証を無効にしたイメージを外部公開しないこと
* cron（通知・バックアップ）がコンテナ内で動くため、**1 台だけ**起動する
* WebAuthn（パスキー）を有効にする場合は HTTPS とドメインが必要
