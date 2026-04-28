# ========================================
# ビルドステージ: フロントエンド・バックエンドをコンパイル
# ========================================
FROM oven/bun:1 AS builder

WORKDIR /app

# lefthookのprepareスクリプトがgitを必要とするため、builderステージにのみインストール
RUN apt-get update && apt-get install -y --no-install-recommends git && rm -rf /var/lib/apt/lists/*

# 依存関係ファイルを先にコピーしてキャッシュを活用
# bunfig.toml は trustedDependencies（sharp等）の設定を含むため、bun install 前にコピーが必要
COPY package.json bun.lock bunfig.toml ./

# lefthook installはgitリポジトリが必要なため、ダミーで初期化してからインストール
RUN git init

# BuildKitキャッシュマウントを使用してbunストアを永続化
# package.jsonのversionフィールド変更でDockerレイヤーキャッシュが壊れても高速を維持
RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile

# ソースコードをコピー
COPY . .

# フロントエンド（→ dist-frontend/）とバックエンド（→ dist-backend/）をビルド
RUN bun run build

# ========================================
# 本番ステージ: 最小限のファイルのみ含む軽量イメージ
# ========================================
FROM oven/bun:1 AS production

# BuildKitキャッシュマウントでaptキャッシュを永続化（ffmpegのフルインストールを回避）
RUN --mount=type=cache,target=/var/cache/apt,sharing=locked \
    --mount=type=cache,target=/var/lib/apt,sharing=locked \
    apt-get update && apt-get install -y --no-install-recommends ffmpeg

WORKDIR /app

# 依存関係ファイルをコピー
# bunfig.toml は trustedDependencies（sharp等）の設定を含むため、bun install 前にコピーが必要
COPY package.json bun.lock bunfig.toml ./

# BuildKitキャッシュマウントを使用してbunストアを永続化
# --ignore-scripts: productionインストールではprepare等のライフサイクルスクリプト不要
RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile --production --ignore-scripts

# ビルド成果物をコピー
# dist-backend/server/index.js が dist-frontend/ を ../../dist-frontend として参照するため、
# 両者をワークディレクトリ直下に配置する
COPY --from=builder /app/dist-backend ./dist-backend
COPY --from=builder /app/dist-frontend ./dist-frontend

ENV NODE_ENV=production
ENV PORT=3000
ENV TZ=Asia/Tokyo

EXPOSE 3000

CMD ["bun", "dist-backend/server/index.js"]
