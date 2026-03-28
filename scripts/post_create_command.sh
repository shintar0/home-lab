## !/bin/bash
set -e
# 依存関係のインストール
pnpm install

# データベースのマイグレーション
pnpm db:migrate:dev

# dotfiles のセットアップ
# gh CLI の認証（警告を無視するため set +e）
set +e
echo "$GITHUB_TOKEN" | gh auth login --with-token
set -e
# dotfiles をクローンしてinstall.shを実行
gh repo clone shintar0/dotfiles /home/node/dotfiles
DOTFILES_DEVCONTAINER=true DOTFILES_GIT_REBASE=true /home/node/dotfiles/install.sh