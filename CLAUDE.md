# App Local de Crime — guia rápido

Documentação completa (ler antes de mudar algo): https://claude.ai/artifact/GQuQWR5W19WiXL74aXxNe8
Usuário: Filipe, perito da PCI-ES. Responder em português.

## O que é
PWA offline (JS puro, módulos ES, sem build) para registro de local de crime e cálculo de velocidade.
Dados no IndexedDB do celular, sincronizados com a planilha bd_local_de_crime via Apps Script (`apps-script/Code.gs`).
Publicado pelo GitHub Pages a partir da raiz da branch main.

## Onde está cada coisa
- `index.html` (window.APP_VERSION), `sw.js` (VERSION e FILES do cache offline), `css/app.css`
- `js/app.js` telas · `js/schema.js` tabelas e campos · `js/db.js` IndexedDB · `js/sync.js` sincronização
- `js/calc.js` métodos de velocidade (METODOS + APLICABILIDADE + SIGNIFICADO) · `js/croquis.js` croquis SVG
- `conteudo-src/*.txt` → `node tools/build-conteudo.mjs` → `js/conteudo/dados.js` (roteiros, fichas, POPs)
- `tools/apostila-velocidade.mjs` gera a apostila em PDF · `tools/testes/` testes

## Ao publicar uma versão
1. Subir a versão em `sw.js` (VERSION) e `index.html` (APP_VERSION). Arquivo JS novo entra em FILES do sw.js.
2. `bash tools/testes/rodar.sh` (esperado: validação 27/28, o ex. 3 do cap. 12 do Leite está errado no livro; telas todas OK).
3. Commit e push na main.
4. Atualizar a documentação (seção 13 diz o que mudar em cada caso).

## Regras do cálculo de velocidade
Só método com fonte rastreável, validado contra exemplo resolvido da fonte (em `tools/testes/calc.validacao.mjs`),
resultado em faixa, atrelado a um veículo, com requisitos do local, locais ideais, limitações, significado, croqui e texto para o laudo.

## Mudou o Code.gs?
Colar no Apps Script e Implantar › Gerenciar implantações › lápis › Nova versão (mantém URL e token).
