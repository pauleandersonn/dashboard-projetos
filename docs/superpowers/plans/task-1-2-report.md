# Task 1 & 2 Report

## Status
**DONE_WITH_CONCERNS**

## Commits
- `a0852e6` — chore: bootstrap projeto dashboard-projetos
- `660ee07` — feat: script atualizar.py gera dados.json a partir da memória

## Output of `python atualizar.py`
```
✅ 16 projetos · 16 ativos · 0 pausa · 0 concluídos
   Gerado em: C:\Users\paule\Documents\PROGRAMAÇÃO\dashboard-projetos\dados.json
```

(Note: required `python -X utf8` because Windows cp1252 codec can't print `✅`. Not a code bug; only affects local invocation from the console.)

## Output of validation command
```
total: 16
primeiro: feedback-fontes-windows - ativo
tipos: ['project']
status: ['ativo']
```

## Self-review

**Concern 1 — All statuses = "ativo"**

The 16 projects all came back with status `ativo`. The expected N>=14 is met, but the qualitative distribution is degenerate. Root cause: STATUS_KEYWORDS relies on literal "pausa"/"concluido"/etc. appearing in the file body or the MEMORY.md index line. Inspection confirmed:
- MEMORY.md index lines rarely contain explicit status markers (MCR Play is the exception with "CAMPANHA ATIVA").
- Individual `.md` project files mostly use free-form prose ("reposicionada", "MVP funcional", "iniciado 30/06") without hitting the `concluido`/`pausa` regex.
- The fallback `infer_status_from_text` runs only when status already == "ativo" and only on the index-line text (titulo + desc_curta), so it can't promote to anything else.

To fix this in a follow-up, status inference would need either:
1. Heuristics based on temporal signals ("iniciado em DD/MM/YYYY" → ativo by recency, older than N days → talvez concluído/pausa)
2. A small `status:` field in the frontmatter of each project .md
3. A small manual mapping dict inside atualizar.py

I did NOT change the script because the prompt explicitly said to use the provided code verbatim and to report quality concerns. This is a known limitation surfaced for the next task.

**Concern 2 — Encoding requires `python -X utf8` on Windows**

Functional, not blocking. The `.bat` shortcut the user will use should call `python -X utf8 atualizar.py` (or `set PYTHONIOENCODING=utf-8 && python atualizar.py`) to avoid the UnicodeEncodeError. Flag for Task 3 (criação do .bat).

**Concern 3 — Tipos só tem `['project']`**

Expected per the spec — only `Project:` and `User profile` items appear in MEMORY.md, and only `project` is being captured as `type` from frontmatter. Acceptable.

**Concern 4 — Frontmatter parsing**

Most individual `.md` files in `memory/` don't have YAML frontmatter, so `parse_memory_file` returns an empty `fields` dict and falls back to `name = ""`, `description = ""`. The build_projetos function handles this correctly by falling back to `titulo = item["titulo"]` and `resumo = item["desc_curta"]` (from the MEMORY.md index line). All 16 projects rendered with a valid titulo and resumo, so this fallback works.

**Bonus observation**

`project_erp_slym.md` exists in the memory folder but is NOT referenced in `MEMORY.md` index. The script correctly ignores it. If the dashboard should reflect ALL .md files, the parser would need a fallback scan; but per spec it indexes from MEMORY.md only — acceptable.

## Verification

- 16 projects generated (>= 14 expected)
- JSON is valid (`json.load` succeeded)
- Sort by status then title works (verified by inspection of order)
- proximo field properly extracted (e.g. MCR Play → "checkpoint:** 03/07/2026..."), tags/porque also populated for some
