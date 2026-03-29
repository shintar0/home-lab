## !/bin/bash
set -e
# 依存関係のインストール
pnpm install

# データベースのマイグレーション
pnpm db:migrate:dev
