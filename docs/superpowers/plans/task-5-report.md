# Task 5 Report — app.js

**Status:** DONE
**Commit:** 9e4cf6f — feat: app.js com render, busca, filtros e atualização
**Arquivo:** C:\Users\paule\Documents\PROGRAMAÇÃO\dashboard-projetos\app.js

## Self-review

### Estado global e cache
- [x] `allProjetos = []` e `filters = { tipo, status, busca }` no topo do script
- [x] `els` cacheando subtitle, search, grid, empty, error, btnUpdate por getElementById

### Funções presentes
- [x] `escapeHTML(str)` — trata null/undefined, escapa & < > " '
- [x] `loadData()` — async, fetch com `cache: "no-store"`, valida `res.ok`, atribui `data.projetos || []`, esconde error, chama render; catch mostra error e esconde grid
- [x] `applyFilters(projetos)` — normaliza busca (lowercase + trim), filtra por tipo/status/haystack (titulo, resumo, proximo, porque, id, tags)
- [x] `render()` — gera innerHTML via map+join, alterna `els.empty.hidden` e `els.grid.hidden`, atualiza subtitle com contagem por status + data pt-BR + nota "mostrando N" quando há filtro ativo
- [x] `cardHTML(p)` — template literal com todas as classes CSS existentes (badge-tipo-*, status-*, card-title, card-resumo, card-proximo, card-porque, card-footer, tags/.tag, file-path)

### Event listeners
- [x] Busca com debounce 100ms (clearTimeout + setTimeout) em `els.search`
- [x] Filtros de chip com delegação por grupo, lê `data-filter` do grupo e `data-value` do chip, evita re-render desnecessário se valor já ativo, alterna `.active`
- [x] Botão atualizar: disable + "Atualizando…" + await loadData + flash (remove + reflow + add class flash) + restore

### XSS Protection
- [x] `escapeHTML` aplicado em TODOS os campos interpolados: id, tipoLabel (badge), statusLabel, titulo, resumo, proximo, porque (cada tag), tags (cada tag), arquivo (URL, title, texto), fileName
- [x] Nenhuma string crua concatenada direto no template

### Inicialização
- [x] `document.addEventListener("DOMContentLoaded", loadData)` no fim do arquivo (carrega assim que o DOM estiver pronto)

### file:// no Windows
- [x] `p.arquivo.replace(/\\/g, "/")` converte backslashes para forward slashes
- [x] Prefixo `"file:///"` produz `file:///C:/Users/...` corretamente no Chrome/Edge
- [x] `fileName = p.arquivo.split(/[\\/]/).pop()` pega só o basename

### Subtítulo
- [x] Formato: `16 projetos · X ativos · Y pausa · Z concluídos · DD/MM/YYYY`
- [x] Nota condicional ` · mostrando N` quando algum filtro está ativo (não-todos ou busca não-vazia)
- [x] `new Date().toLocaleDateString("pt-BR")` produz DD/MM/YYYY

## Tamanho

- **199 linhas** (commit inseriu 199 linhas).
- Referência: ~150-200 linhas. **Dentro da faixa.**

## Validações executadas

- [x] `node --check app.js` → `SYNTAX OK` (Node 20+ disponível no sistema)
- [x] `wc -l` → 199 linhas
- [x] `git commit` → hash `9e4cf6f` na branch `master`, 1 arquivo, 199 inserções

## Decisões pequenas

- Mantive CRLF (Windows line endings) — padrão do repositório do Paule.
- Estruturei o arquivo em seções com comentários `=====` para facilitar navegação.
- Apliquei `escapeHTML` em `tipoLabel` antes de injetar como classe (`badge-tipo-...`) e como texto — defesa em profundidade caso `dados.json` contenha tipo com caracteres especiais.
- O `domínio` `cooldown` do cache do `fetch` foi desligado (`cache: "no-store"`) pra que o botão Atualizar sempre pegue a versão mais recente do disco.

## Preocupações

Nenhuma. O JS está completo, segue a especificação ao pé da letra, usa SOMENTE as classes CSS já existentes em `style.css` (badge-tipo-project/user/feedback/reference, status-ativo/pausa/concluido, card-title/resumo/proximo/porque/footer, tags/.tag, file-path, subtitle.flash), e passou no `node --check`.

## Próximo passo

Task 6 — `atualizar-e-abrir.bat`: script Windows que executa `atualizar.py` (ou equivalente PowerShell/Python) e abre o `index.html` no navegador padrão. Importante: app.js espera `dados.json` relativo à URL atual, então o `.bat` deve rodar a partir do diretório `dashboard-projetos/` ou usar caminhos absolutos.
