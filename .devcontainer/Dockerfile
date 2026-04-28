FROM oven/bun:latest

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
# apt-key は非推奨のため /etc/apt/keyrings/ に署名鍵を配置する方式を使用
# gpg --dearmor でバイナリ形式に変換して保存（GitHub CLI の手順と一貫性を保つため）
RUN apt-get update && \
    apt-get install -y wget gnupg ffmpeg curl && \
    mkdir -p -m 755 /etc/apt/keyrings && \
    wget -qO- https://www.postgresql.org/media/keys/ACCC4CF8.asc | gpg --dearmor -o /etc/apt/keyrings/postgresql.gpg && \
    . /etc/os-release && \
    echo "deb [signed-by=/etc/apt/keyrings/postgresql.gpg] http://apt.postgresql.org/pub/repos/apt/ ${VERSION_CODENAME}-pgdg main" > /etc/apt/sources.list.d/pgdg.list && \
    apt-get update && \
    apt-get install -y postgresql-client-17

# GitHub CLI (gh) をインストール
RUN mkdir -p -m 755 /etc/apt/keyrings && \
    wget -qO- https://cli.github.com/packages/githubcli-archive-keyring.gpg | tee /etc/apt/keyrings/githubcli-archive-keyring.gpg > /dev/null && \
    chmod go+r /etc/apt/keyrings/githubcli-archive-keyring.gpg && \
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" | tee /etc/apt/sources.list.d/github-cli.list > /dev/null && \
    apt-get update && \
    apt-get install -y gh

# Fly.io CLI（flyctl）をインストール
# コンテナ内から --remote-only でデプロイするため（Docker 不要）
RUN curl -L https://fly.io/install.sh | FLYCTL_INSTALL=/usr/local sh
ENV PATH="/usr/local/bin:$PATH"

# sudo をインストール
RUN apt-get update && apt-get install -y sudo

# oven/bun イメージの bun ユーザー（UID 1000）を node にリネーム
# useradd -u 1000 は UID 重複で失敗するため usermod でリネームする
RUN apt-get install -y --no-install-recommends passwd && \
    usermod -l node bun && groupmod -n node bun && usermod -d /home/node -m node

# node ユーザーに sudo 権限を付与
RUN echo "node ALL=(ALL) NOPASSWD:ALL" >> /etc/sudoers

# devcontainer 内では chsh をパスワードなしで実行できるようにする
# （VS Code の dotfiles 機能が run-user-commands フェーズで chsh を呼ぶため）
RUN echo "auth sufficient pam_permit.so" > /etc/pam.d/chsh

USER node

# dotfiles をクローンしてインストール
RUN git clone https://github.com/shintar0/dotfiles.git ~/dotfiles
RUN DOTFILES_DEVCONTAINER=true DOTFILES_GIT_REBASE=true DOTFILES_FISH=true DOTFILES_CLAUDE_CODE=true ~/dotfiles/install.sh