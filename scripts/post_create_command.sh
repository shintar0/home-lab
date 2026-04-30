## !/bin/bash
set -e

# devcontainerの公式イメージではホストの.gitconfigがマウントされるため、ファイルを作り直し、ユーザー名とメールアドレスを設定
rm -f ~/.gitconfig
touch ~/.gitconfig
git config --global user.name "shintar0"
git config --global user.email "133033959+shintar0@users.noreply.github.com"

# devcontainer内では SSH エイリアスが使えないため、remote URL を HTTPS に変換する
# （例: git@github-shintar0:shintar0/home-lab.git → https://github.com/shintar0/home-lab.git）
REMOTE_URL=$(git remote get-url origin 2>/dev/null || true)
if echo "$REMOTE_URL" | grep -qE "git@[^:]*github[^:]*:"; then
    HTTPS_URL=$(echo "$REMOTE_URL" | sed 's|git@[^:]*github[^:]*:\(.*\)\.git|\1|')
    NEW_URL="https://github.com/${HTTPS_URL}.git"
    git remote set-url origin "$NEW_URL"
    echo "🔁 Remote を HTTPS に変換しました: $REMOTE_URL → $NEW_URL"
fi

# gh 未認証の場合は手動で認証するよう案内（コンテナ内でブラウザ認証可能）
if ! gh auth status --hostname github.com > /dev/null 2>&1; then
    echo ""
    echo "⚠️  gh が未認証です。以下を実行して GitHub にログインしてください："
    echo "    gh auth login"
    echo "    gh auth setup-git"
    echo ""
fi

# node_modules ボリュームの所有者を vscode に変更（名前付きボリュームは root 所有で作成されるため）
sudo chown vscode:vscode /workspace/node_modules

# 依存関係のインストール
bun install

# データベースのマイグレーション
bun run db:migrate:dev
