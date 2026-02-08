# ビルドステージ
FROM node:20-slim AS builder

WORKDIR /app

# ビルドツールをインストール
RUN apt-get update && apt-get install -y \
    python3 \
    make \
    g++ \
    && rm -rf /var/lib/apt/lists/*

# pnpmをインストール
RUN npm install -g pnpm

# 依存関係をコピーしてインストール（キャッシュを活用）
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --ignore-scripts

# better-sqlite3をビルド（開発環境でも必要）
RUN cd node_modules/.pnpm/better-sqlite3@*/node_modules/better-sqlite3 && npm run build-release

# ソースコードをコピー（依存関係の後にコピーしてキャッシュを活用）
COPY . .

# ビルド
RUN pnpm build

# 本番ステージ
FROM node:20-slim

# タイムゾーンを日本時間に設定
ENV TZ=Asia/Tokyo
RUN ln -snf /usr/share/zoneinfo/$TZ /etc/localtime && echo $TZ > /etc/timezone

WORKDIR /app

# pnpmをインストール
RUN npm install -g pnpm

# package.jsonをコピー
COPY package.json pnpm-lock.yaml ./

# ビルダーからnode_modules全体をコピー（better-sqlite3のビルド済みバイナリ含む）
COPY --from=builder /app/node_modules ./node_modules

# ビルド成果物をコピー
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/dist-client ./dist-client
COPY --from=builder /app/scripts ./scripts

# 環境変数
ENV NODE_ENV=production
ENV PORT=3000

# ポート公開
EXPOSE 3000

# ヘルスチェック
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api/settings', (r) => process.exit(r.statusCode === 200 ? 0 : 1))"

# 起動コマンド
CMD ["pnpm", "start"]
