FROM node:20

# ロケールをインストール
RUN apt-get update && \
    apt-get install -y locales && \
    sed -i 's/# ja_JP.UTF-8 UTF-8/ja_JP.UTF-8 UTF-8/' /etc/locale.gen && \
    locale-gen ja_JP.UTF-8

# デフォルトロケールを日本語に設定、なければ英語
ENV LANG=ja_JP.UTF-8
ENV LANGUAGE=ja_JP:en
ENV LC_ALL=ja_JP.UTF-8

# PostgreSQL 17 クライアント・動画サムネイル生成用のffmpegをインストール
RUN apt-get update && \
    apt-get install -y wget gnupg ffmpeg && \
    wget -q https://www.postgresql.org/media/keys/ACCC4CF8.asc -O - | apt-key add - && \
    echo "deb http://apt.postgresql.org/pub/repos/apt/ bookworm-pgdg main" > /etc/apt/sources.list.d/pgdg.list && \
    apt-get update && \
    apt-get install -y postgresql-client-17

# pnpm
RUN npm install -g pnpm

# Fly.io CLI（flyctl）をインストール
# コンテナ内から --remote-only でデプロイするため（Docker 不要）
RUN curl -L https://fly.io/install.sh | FLYCTL_INSTALL=/usr/local sh
ENV PATH="/usr/local/bin:$PATH"

# ユーザー切り替え
USER node