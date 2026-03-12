#!/bin/bash
set -e

VERSION=$(node -p "require('./package.json').version")
TAG="v${VERSION}"
MSG="🔖 ${TAG}"

echo "Releasing ${TAG}..."

echo "1/5 Adding all changes to git..."
git add -A

echo "2/5 Committing changes with message: ${MSG}"
git commit -m "${MSG}"

echo "3/5 Pushing changes to origin main..."
git push origin main

echo "4/5 Creating git tag ${TAG}..."
git tag "${TAG}"

echo "5/5 Pushing git tag ${TAG} to origin..."
git push origin "${TAG}"

echo "Released ${TAG}"
