# ========================================
# ビルドステージ: フロントエンド・バックエンドをコンパイル
# ========================================
FROM node:20-slim AS builder

# pnpm をインストール
RUN npm install -g pnpm

WORKDIR /app

# 依存関係ファイルを先にコピーしてキャッシュを活用
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# 全依存関係（devDependencies含む）をインストール
RUN pnpm install --frozen-lockfile --ignore-scripts

# ソースコードをコピー
COPY . .

# フロントエンド（→ dist-frontend/）とバックエンド（→ dist-backend/）をビルド
RUN pnpm build

# ========================================
# 本番ステージ: 最小限のファイルのみ含む軽量イメージ
# ========================================
FROM node:20-slim AS production

# ffmpeg をインストール（動画サムネイル抽出用）
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg \
    && rm -rf /var/lib/apt/lists/*

# pnpm をインストール
RUN npm install -g pnpm

WORKDIR /app

# 依存関係ファイルをコピー
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# 本番用依存関係のみインストール（devDependencies を除外）
RUN pnpm install --frozen-lockfile --prod --ignore-scripts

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
