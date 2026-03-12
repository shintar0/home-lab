#!/bin/bash
set -e

VERSION=$(node -p "require('./package.json').version")
TAG="v${VERSION}"
MSG="🔖 ${TAG}"

echo "Releasing ${TAG}..."

git add -A
git commit -m "${MSG}"
git push origin main
git tag "${TAG}"
git push origin "${TAG}"

echo "Released ${TAG}"
