#!/usr/bin/env bash
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0

git config user.name "fjrmhri"
git config user.email "132055200+fjrmhri@users.noreply.github.com"

if [ "${CLAUDE_CODE_REMOTE:-}" = "true" ] && [ -f package-lock.json ] && [ ! -d node_modules ]; then
  npm ci --no-audit --no-fund >/tmp/npm-ci.log 2>&1 || echo "npm ci gagal, lihat /tmp/npm-ci.log"
fi

echo "Identitas commit: $(git var GIT_AUTHOR_IDENT | sed 's/>.*/>/')"
exit 0
