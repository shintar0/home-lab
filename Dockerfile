# ========================================
# ビルドステージ: フロントエンド・バックエンドをコンパイル
# ========================================
FROM node:24-slim AS builder

# pnpm をインストール
RUN npm install -g pnpm

WORKDIR /app

# 依存関係ファイルを先にコピーしてキャッシュを活用
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# BuildKitキャッシュマウントを使用してpnpmストアを永続化
# package.jsonのversionフィールド変更でDockerレイヤーキャッシュが壊れても高速を維持
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --ignore-scripts

# ソースコードをコピー
COPY . .

# フロントエンド（→ dist-frontend/）とバックエンド（→ dist-backend/）をビルド
RUN pnpm build

# ========================================
# 本番ステージ: 最小限のファイルのみ含む軽量イメージ
# ========================================
FROM node:24-slim AS production

# BuildKitキャッシュマウントでaptキャッシュを永続化（ffmpegのフルインストールを回避）
RUN --mount=type=cache,target=/var/cache/apt,sharing=locked \
    --mount=type=cache,target=/var/lib/apt,sharing=locked \
    apt-get update && apt-get install -y --no-install-recommends ffmpeg

# pnpm をインストール
RUN npm install -g pnpm

WORKDIR /app

# 依存関係ファイルをコピー
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# BuildKitキャッシュマウントを使用してpnpmストアを永続化
RUN --mount=type=cache,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --prod --ignore-scripts

# ビルド成果物をコピー
# dist-backend/server/index.js が dist-frontend/ を ../../dist-frontend として参照するため、
# 両者をワークディレクトリ直下に配置する
COPY --from=builder /app/dist-backend ./dist-backend
COPY --from=builder /app/dist-frontend ./dist-frontend

ENV NODE_ENV=production
ENV PORT=3000
ENV TZ=Asia/Tokyo

EXPOSE 3000

CMD ["node", "dist-backend/server/index.js"]
