"""
Gera dados.json a partir dos arquivos .md na pasta de memória do Claude.
Roda offline. Stdlib only.
"""

import json
import re
from datetime import datetime
from pathlib import Path

# === CONFIGURAÇÃO ===
MEMORY_DIR = Path(r"C:\Users\paule\.claude\projects\C--Users-paule\memory")
OUTPUT_FILE = Path(__file__).parent / "dados.json"

# === REGEX ===
MEMORY_INDEX_RE = re.compile(r"^- \[([^\]]+)\]\(([^)]+)\) — (.*)$", re.MULTILINE)
FRONTMATTER_RE = re.compile(r"^---\s*\n(.*?)\n---\s*\n(.*)$", re.DOTALL)
FIELD_RE = re.compile(r"^(\w+):\s*(.*)$", re.MULTILINE)
PROXIMO_RE = re.compile(
    r"(?i)(?:pr[óo]ximo|next|checkpoint)[:\s]+([^.\n]+[.\n]?)",
)
WHY_RE = re.compile(
    r"\*\*Why:\*\*\s*(.+?)(?=\n\n|\n\*\*|$)",
    re.DOTALL | re.IGNORECASE,
)
WHY_PT_RE = re.compile(
    r"\*\*Por que[êé]:\*\*\s*(.+?)(?=\n\n|\n\*\*|$)",
    re.DOTALL | re.IGNORECASE,
)

STATUS_KEYWORDS = [
    (re.compile(r"(?i)\b(?:campanha ativa|ativa|rodando|em andamento)\b"), "ativo"),
    (re.compile(r"(?i)\b(?:pausa|pausado|em pausa|hold)\b"), "pausa"),
    (re.compile(r"(?i)\b(?:conclu[íi]do|conclu[íi]da|done|finalizado|arquivado)\b"), "concluido"),
]


def parse_index(memory_path: Path) -> list[dict]:
    """Lê MEMORY.md e retorna lista de {titulo, arquivo_rel, desc_curta}."""
    index_file = memory_path / "MEMORY.md"
    if not index_file.exists():
        return []
    text = index_file.read_text(encoding="utf-8")
    items = []
    for match in MEMORY_INDEX_RE.finditer(text):
        titulo, arquivo_rel, desc_curta = match.groups()
        items.append({
            "titulo": titulo.strip(),
            "arquivo_rel": arquivo_rel.strip(),
            "desc_curta": desc_curta.strip(),
        })
    return items


def parse_memory_file(md_path: Path) -> dict:
    """Extrai metadados de um arquivo .md individual."""
    text = md_path.read_text(encoding="utf-8")
    fm_match = FRONTMATTER_RE.match(text)
    if fm_match:
        fm_text, body = fm_match.groups()
    else:
        fm_text, body = "", text

    fields = dict(FIELD_RE.findall(fm_text))
    name = fields.get("name", "").strip()
    description = fields.get("description", "").strip()
    type_ = fields.get("type", "project").strip()

    prox_match = PROXIMO_RE.search(body)
    proximo = prox_match.group(1).strip() if prox_match else ""

    why_match = WHY_RE.search(body) or WHY_PT_RE.search(body)
    porque = why_match.group(1).strip() if why_match else ""

    status = "ativo"
    for pattern, st in STATUS_KEYWORDS:
        if pattern.search(body):
            status = st
            break

    tags = re.findall(r"\b[A-Z][A-Z0-9]{1,}(?:[A-Z][a-z]+)*\b", name + " " + description)
    tags = list(dict.fromkeys(tags))

    return {
        "name": name,
        "description": description,
        "type": type_,
        "proximo": proximo,
        "porque": porque,
        "status": status,
        "tags": tags,
        "body": body,
    }


def infer_status_from_text(text: str) -> str:
    """Fallback: tenta inferir status a partir de qualquer texto."""
    for pattern, st in STATUS_KEYWORDS:
        if pattern.search(text):
            return st
    return "ativo"


def build_projetos(memory_path: Path) -> list[dict]:
    """Constrói a lista final de projetos."""
    index_items = parse_index(memory_path)
    projetos = []

    for item in index_items:
        md_path = memory_path / item["arquivo_rel"]
        if not md_path.exists():
            print(f"⚠️  Arquivo não encontrado: {md_path}")
            meta = {}
        else:
            try:
                meta = parse_memory_file(md_path)
            except Exception as e:
                print(f"⚠️  Erro ao ler {md_path}: {e}")
                meta = {}

        titulo = meta.get("name") or item["titulo"]
        resumo = meta.get("description") or item["desc_curta"]
        status = meta.get("status", "ativo")
        if status == "ativo":
            text = item["titulo"] + " " + item["desc_curta"]
            inferred = infer_status_from_text(text)
            if inferred != "ativo":
                status = inferred

        projeto = {
            "id": Path(item["arquivo_rel"]).stem,
            "titulo": titulo,
            "tipo": meta.get("type", "project"),
            "status": status,
            "resumo": resumo,
            "proximo": meta.get("proximo", ""),
            "porque": meta.get("porque", ""),
            "arquivo": str(md_path),
            "tags": meta.get("tags", []),
        }
        projetos.append(projeto)

    ordem_status = {"ativo": 0, "pausa": 1, "concluido": 2}
    projetos.sort(key=lambda p: (ordem_status.get(p["status"], 99), p["titulo"].lower()))
    return projetos


def main() -> int:
    if not MEMORY_DIR.exists():
        print(f"❌ Pasta de memória não encontrada em {MEMORY_DIR}")
        return 1

    projetos = build_projetos(MEMORY_DIR)

    counts = {"ativo": 0, "pausa": 0, "concluido": 0}
    for p in projetos:
        counts[p["status"]] = counts.get(p["status"], 0) + 1

    output = {
        "gerado_em": datetime.now().isoformat(timespec="seconds"),
        "total": len(projetos),
        "projetos": projetos,
    }

    OUTPUT_FILE.write_text(
        json.dumps(output, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    print(
        f"✅ {len(projetos)} projetos · "
        f"{counts.get('ativo', 0)} ativos · "
        f"{counts.get('pausa', 0)} pausa · "
        f"{counts.get('concluido', 0)} concluídos"
    )
    print(f"   Gerado em: {OUTPUT_FILE}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
