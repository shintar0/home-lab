# ========================================
# ビルドステージ: フロントエンド・バックエンドをコンパイル
# ========================================
FROM oven/bun:1 AS builder

WORKDIR /app

# 依存関係ファイルを先にコピーしてキャッシュを活用
# bunfig.toml は trustedDependencies（sharp等）の設定を含むため、bun install 前にコピーが必要
COPY package.json bun.lock bunfig.toml ./

# lefthookのprepareスクリプトがgit rev-parseを呼び出すため、
# ダミーのgitバイナリとリポジトリ構造を作成（gitパッケージのインストール・--ignore-scripts不要）
RUN mkdir -p .git/hooks .git/info && \
    printf '#!/bin/sh\n[ "$1" = "rev-parse" ] && { echo /app; echo /app/.git/hooks; echo /app/.git/info; echo /app/.git; }\n' > /usr/local/bin/git && \
    chmod +x /usr/local/bin/git

# BuildKitキャッシュマウントを使用してbunストアを永続化
# package.jsonのversionフィールド変更でDockerレイヤーキャッシュが壊れても高速を維持
RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile

# ソースコードをコピー
COPY . .

# 自宅サーバ向けに認証を無効化したフロントエンドをビルドする場合は true を渡す
# 例: docker build --build-arg VITE_AUTH_BYPASS=true .
ARG VITE_AUTH_BYPASS=""
ENV VITE_AUTH_BYPASS=$VITE_AUTH_BYPASS

# フロントエンド（→ dist-frontend/）とバックエンド（→ dist-backend/）をビルド
RUN bun run build

# ========================================
# 本番ステージ: 最小限のファイルのみ含む軽量イメージ
# ========================================
FROM oven/bun:1 AS production

# GHCR のパッケージとリポジトリを紐付けるためのラベル
LABEL org.opencontainers.image.source="https://github.com/shintar0/home-lab"
LABEL org.opencontainers.image.description="Home lab web application"

# BuildKitキャッシュマウントでaptキャッシュを永続化（ffmpegのフルインストールを回避）
RUN --mount=type=cache,target=/var/cache/apt,sharing=locked \
    --mount=type=cache,target=/var/lib/apt,sharing=locked \
    apt-get update && apt-get install -y --no-install-recommends ffmpeg

WORKDIR /app

# 依存関係ファイルをコピー
# bunfig.toml は trustedDependencies（sharp等）の設定を含むため、bun install 前にコピーが必要
COPY package.json bun.lock bunfig.toml ./

# lefthookのprepareスクリプト対応
# --productionではlefthookがdevDependencyのためインストールされず、PATHで探される
# ダミーのlefthookバイナリを配置するだけで十分（node_modules/.bin/lefthookが存在しないため）
RUN mkdir -p .git/hooks .git/info && \
    printf '#!/bin/sh\nexit 0\n' > /usr/local/bin/lefthook && \
    chmod +x /usr/local/bin/lefthook

# BuildKitキャッシュマウントを使用してbunストアを永続化
RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile --production

# ビルド成果物をコピー
# dist-backend/server/index.js が dist-frontend/ を ../../dist-frontend として参照するため、
# 両者をワークディレクトリ直下に配置する
COPY --from=builder /app/dist-backend ./dist-backend
COPY --from=builder /app/dist-frontend ./dist-frontend

# tsc のインクリメンタルビルド情報は実行に不要（古いファイル一覧が残るため除外する）
RUN rm -f dist-backend/tsconfig.backend.tsbuildinfo

ENV NODE_ENV=production
ENV PORT=3000
ENV TZ=Asia/Tokyo

EXPOSE 3000

CMD ["bun", "--smol", "dist-backend/server/index.js"]
