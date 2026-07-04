# Task 1 & 2 Review

**Reviewer:** task-reviewer subagent
**Date:** 2026-07-04
**Subject:** Tasks 1 (bootstrap) and 2 (atualizar.py) of `dashboard-projetos`

---

## Spec Compliance

### Verdict: Spec ✅

Task 1 (bootstrap):
- ✅ `.gitignore` ignora `dados.json`, `__pycache__/`, OS junk — arquivo lido, contém `dados.json`, `__pycache__/`, `*.pyc`, `*.pyo`, `.DS_Store`, `Thumbs.db`, `.vscode/`, `.idea/`, `*.swp`
- ✅ `README.md` tem instruções de uso — seção "Como usar" + "Estrutura" presentes
- ✅ git inicializado + commit feito — report cita `a0852e6` (bootstrap) e `660ee07` (script)

Task 2 (atualizar.py):
- ✅ script lê `MEMORY.md` e segue links — `parse_index()` regex + `build_projetos` resolve paths; 16 entradas processadas
- ✅ extrai frontmatter quando presente — `FRONTMATTER_RE` separa body de YAML; `FIELD_RE` extrai name/description/type
- ✅ extrai "próximo" via regex — `PROXIMO_RE` existe e popula campo (mas tem bug de captura — ver Important 1)
- ✅ extrai "por quê" via regex (PT e EN) — `WHY_RE` (`**Why:**`) + `WHY_PT_RE` (`**Por que[êé]:**`); exemplo: `feedback_plugin_claude_code_setup.porque` populado
- ✅ extrai tags CamelCase/MAIÚSCULAS — regex `\b[A-Z][A-Z0-9]{1,}(?:[A-Z][a-z]+)*\b` aplicada em name+description; `project_hermes_agent` → `["CLI"]`, `project_luap` → `["B2B","B2B2C","QR","M0"]`
- ✅ status inferido por regex com fallback — lógica presente (mas degenerada — ver Important 2)
- ✅ ordenação por status + título — `projetos.sort(key=lambda p: (ordem_status.get(p["status"], 99), p["titulo"].lower()))`; ordem alfabética observada
- ✅ escreve JSON com estrutura `{gerado_em, total, projetos[]}` — confirmado no output
- ✅ cada projeto tem os campos esperados — `id`, `titulo`, `tipo`, `status`, `resumo`, `proximo`, `porque`, `arquivo`, `tags`
- ✅ imprime resumo com contadores — output `✅ 16 projetos · 16 ativos · 0 pausa · 0 concluídos` (mesmo com distribuição degenerada)
- ✅ trata pasta inexistente com mensagem clara — `if not MEMORY_DIR.exists(): print("❌ Pasta de memória não encontrada em ..."); return 1`
- ✅ trata arquivo corrompido sem quebrar — `try: ... except Exception as e: print("⚠️ Erro ao ler ..."); meta = {}`

---

## Quality Findings

### Verdict: Quality Changes Needed

### Critical (0)

Nenhum.

### Important (3)

1. **`PROXIMO_RE` captura lixo de formatação Markdown**
   - Onde: `atualizar.py` linha 19-21 (`PROXIMO_RE`).
   - Sintoma: `dados.json` mostra `"proximo": "checkpoint:** 03/07/2026 (3 dias depois)..."` para `project_mcr_play` — capturado com `**` literal e espaço sobrando.
   - Causa: regex `(?i)(?:pr[óo]ximo|next|checkpoint)[:\s]+([^.\n]+[.\n]?)` casa `checkpoint:` no texto `**Próximo checkpoint 03/07/2026...` e captura `[^.\n]+` greedy até o próximo `.`. Grupo inclui `** 03/07...`. `.strip()` remove whitespace mas não asteriscos.
   - Impacto: Dashboard vai mostrar `** 03/07/2026...` literalmente em vez de `03/07/2026...`. Outros projetos com texto começando em `**` provavelmente têm o mesmo bug.
   - Fix: Adicionar função `clean_inline(text)` que tira `**`, `_`, backticks, transforma `[txt](url)` → `txt`. Aplicar em `proximo`, `porque`, `resumo`.

2. **Status inference degenerada — 16 ativos / 0 outros**
   - Onde: `parse_memory_file` linhas 75-79 + `infer_status_from_text` linhas 96-101.
   - Sintoma: Report mostra `16 ativos · 0 pausa · 0 concluídos`. Quebra o propósito do filtro do dashboard.
   - Causa raiz: `.md` dos projetos não contém palavras-chave literais (`pausa`, `concluído`, `hold`, `done`, `finalizado`). Usam linguagem natural ("iniciado 30/06/2026", "MVP funcional", "rodando em porta 3001", "NÃO codar antes de validar M0"). `infer_status_from_text` só roda no índice do MEMORY.md (não no body), e a maioria dos índices não tem palavra-chave.
   - Impacto: Dashboard inutilizado para o caso de uso principal (ver "o que está ativo vs parado").
   - Fix recomendado:
     - Expandir `STATUS_KEYWORDS` com padrões mais permissivos:
       - `ativo`: `(campanha ativa|rodando|ativa|em andamento|em revisão|mvp funcional|em produção|em teste|disparando|agendad[oa])`
       - `pausa`: `(pausa|pausad[oa]|bloquead[oa]|aguardando|pendente|não codar|não aplicar)`
       - `concluido`: `(conclu[íi]d[oa]|finalizad[oa]|entregue|arquivad[oa]|encerrad[oa]|abandonad[oa]|descontinuad[oa]|instalad[oa] e validado)`
     - Aplicar inferência no **body** do `.md`, não só no índice.
     - Re-rodar e validar distribuição não-degenerada.

3. **`user_profile` provavelmente aparece como `tipo: "project"` no JSON**
   - Onde: `parse_memory_file` linha 64 (`FIELD_RE`), `build_projetos` linha 133 (`tipo = meta.get("type", "project")`).
   - Sintoma potencial: `user_profile.md` tem frontmatter `type: user` dentro do bloco `metadata:`, mas `FIELD_RE = re.compile(r"^(\w+):\s*(.*)$")` retorna primeira ocorrência de `type:` no YAML — pode pegar acidentalmente `node_type:` (de `metadata: node_type: memory`) se a regex for ingênua. Verificar valor real no JSON antes de decidir se é bug.
   - Impacto: Médio se Task 5+ quiser separar cards "user profile" vs "project".

### Minor (6)

1. **`desc_curta` mantém `**bold**` literal do índice** — não é bug, mas o `resumo` mostra asteriscos se o `.md` referenciado não tiver frontmatter (raro).

2. **`parse_index` não levanta erro quando MEMORY.md não existe** — retorna `[]` silenciosamente; main só checa MEMORY_DIR, não o arquivo. UX: imprime `✅ 0 projetos` em vez de erro. Improvável mas válido ajustar.

3. **`infer_status_from_text` é dead-code** — só roda quando status atual é "ativo"; como o regex primeiro casa "ativa"/"rodando" e devolve "ativo", a função nunca promove para "pausa"/"concluido" via índice. Vale remover e mover lógica para primeira passada no body.

4. **Tags regex gera stop-words** — `["MCR", "CAMPANHA", "DE", "TESTE", "ATIVA", "MIDIA", "CRIATIVA", "DO", "REINO"]` em project_mcr_play: `DE`, `DO`, `MCR` são ruído. Considerar blocklist de stop-words ou exigir comprimento mínimo ≥3 + não estar em stop-list PT.

5. **`PROXIMO_RE` ignora variantes flexionadas em PT** — "Próxima ação:" (feminino) não é capturada. Edge case, baixo impacto.

6. **`MEMORY.md` linka `project_aios.md` mas o `arquivo_rel` na linha 12 do MEMORY.md (index) inclui texto ão bug no console** — observável em execução bash anterior (`/c/Users/paule/.bashrc: line 1: $'\377\376export'`) mas não afeta o Python script.

---

## Recomendação Final

**Status: Changes Needed**

Spec ✅ (todos os 15 critérios atendidos), mas Quality tem 3 findings Important que degradam o produto real:

### Ações requeridas para APPROVED:

**Prioridade 1 — corrigir status inference (Important 2):**
1. Expandir `STATUS_KEYWORDS` com padrões mais permissivos:
   - `ativo`: `(campanha ativa|rodando|ativa|em andamento|em revisão|mvp|mvp funcional|em produção|em teste|disparando|agendad[oa])`
   - `pausa`: `(pausa|pausad[oa]|bloquead[oa]|aguardando|pendente|não codar|não aplicar|não lembrar)`
   - `concluido`: `(conclu[íi]d[oa]|finalizad[oa]|entregue|arquivad[oa]|encerrad[oa]|abandonad[oa]|descontinuad[oa]|instalad[oa] e validado)`
2. Aplicar inferência no **body** do `.md`, não só no índice.
3. Re-rodar `python -X utf8 atualizar.py` e verificar distribuição não-degenerada (esperado: pelo menos 1 projeto "pausa" ou "concluido").

**Prioridade 2 — limpar markdown inline (Important 1):**
4. Adicionar `clean_inline(text)` que remove `**`, `_`, backticks e converte `[txt](url)` → `txt`. Aplicar em `proximo`, `porque`, `resumo`.

**Prioridade 3 — confirmar tipo do user_profile (Important 3):**
5. Inspecionar `dados.json` no item `id: "user_profile"` (ou similar). Se `tipo: "project"`, ajustar parser para extrair `type:` corretamente do bloco `metadata:` aninhado.

Após essas correções: rodar `python -X utf8 atualizar.py`, validar `json.load` da saída, revisar 2 amostras (user_profile + 1 projeto qualquer) e rerodar este review.

---

**Findings: 0 Critical · 3 Important · 6 Minor**

**Verdict: Changes Needed**
