#!/bin/bash
set -e

VERSION=$(node -p "require('./package.json').version")
TAG="v${VERSION}"
MSG="🔖 ${TAG}"

echo "Releasing ${TAG}..."

# gh CLI の存在確認
if ! command -v gh &> /dev/null; then
  echo "Error: gh CLI がインストールされていません。"
  echo "インストール方法: https://cli.github.com/"
  exit 1
fi

# package.json の version 変更以外の差分がないか確認
CHANGED_FILES=$(git diff --name-only HEAD)
STAGED_FILES=$(git diff --cached --name-only)
UNTRACKED_FILES=$(git ls-files --others --exclude-standard)

ALL_CHANGED=$(printf "%s\n%s\n%s" "$CHANGED_FILES" "$STAGED_FILES" "$UNTRACKED_FILES" | grep -v '^$' | sort -u)

# package.json 以外に変更があればエラー
echo "1/10 Checking for uncommitted changes..."
NON_PACKAGE_CHANGES=$(echo "$ALL_CHANGED" | grep -v '^package\.json$' || true)
if [ -n "$NON_PACKAGE_CHANGES" ]; then
  echo "Error: package.json 以外に未コミットの変更があります:"
  echo "$NON_PACKAGE_CHANGES"
  echo "リリース前にすべての変更をコミット・スタッシュするか、不要なファイルを削除してください。"
  exit 1
fi

# package.json の変更が version のみか確認
echo "2/10 Checking that package.json changes only include version bump..."
PACKAGE_DIFF=$(git diff HEAD -- package.json)
if [ -z "$PACKAGE_DIFF" ]; then
  PACKAGE_DIFF=$(git diff --cached -- package.json)
fi

# version 以外の行（+/- で始まる差分行）が含まれていないか確認
echo "3/10 Verifying that package.json changes only include version bump..."
NON_VERSION_DIFF=$(echo "$PACKAGE_DIFF" | grep -E '^[+-]' | grep -Ev '^[+-]{3}' | grep -v '"version"' || true)
if [ -n "$NON_VERSION_DIFF" ]; then
  echo "Error: package.json に version 以外の変更が含まれています:"
  echo "$NON_VERSION_DIFF"
  exit 1
fi

echo "4/10 Adding all changes to git..."
git add -A

echo "5/10 Committing changes with message: ${MSG}"
git commit -m "${MSG}"

echo "6/10 Pushing changes to origin main..."
git push origin main

echo "7/10 Creating git tag ${TAG}..."
git tag "${TAG}"

echo "8/10 Pushing git tag ${TAG} to origin..."
git push origin "${TAG}"

echo "9/10 Creating GitHub release for ${TAG}..."
gh release create "${TAG}" --generate-notes --latest

echo "10/10 Deleting merged local branches..."
for b in $(git for-each-ref --format='%(refname:short)' refs/heads/); do
  if [ "$b" != "main" ]; then
    if git merge-base --is-ancestor "$b" main; then
      echo "Deleting local branch: $b"
      git branch -d "$b"
    fi
  fi
done

echo "Released ${TAG}"
