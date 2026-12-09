#!/usr/bin/env bash
# Roda todos os testes do app. Uso: bash tools/testes/rodar.sh (a partir da raiz do repositório)
# Requer Node 20+ e Playwright com Chromium (no ambiente do Claude: /opt/node22/lib/node_modules/playwright).
set -u
cd "$(dirname "$0")/../.."
echo "== Validação dos métodos de cálculo (exemplos dos livros)"; node tools/testes/calc.validacao.mjs | tail -3
(npx --yes http-server -p 8088 -c-1 -s . >/dev/null 2>&1 &) ; (node tools/testes/ui/mock.mjs >/dev/null 2>&1 &) ; sleep 4
for t in tools/testes/ui/*.test.mjs; do echo "== $t"; timeout 180 node "$t" 2>&1 | tail -2; done
pkill -f "http-server -p 8088" ; pkill -f "tools/testes/ui/mock.mjs"
