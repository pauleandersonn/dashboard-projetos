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

# === STATUS INFERENCE (PT-BR) ===
# Três listas separadas. Prioridade avaliada em infer_status_from_body():
#   pausa > concluido > ativo (default)
STATUS_KEYWORDS_ATIVO = [
    re.compile(
        r"(?i)(?:campanha ativa|campanha de teste|rodando|em andamento|em revis[ãa]o|mvp funcional|em produ[çc][ãa]o|em teste|disparando|agendad[oa]|instalad[oa]|em dev|em desenvolvimento|disparado|gerando leads|checkpoint)"
    ),
]

STATUS_KEYWORDS_PAUSA = [
    re.compile(
        r"(?i)\b(?:pausa|pausad[oa]|bloquead[oa]|aguardando|pendente|n[ãa]o codar|n[ãa]o aplicar|n[ãa]o lembrar|hold|em espera)\b"
    ),
]

STATUS_KEYWORDS_CONCLUIDO = [
    re.compile(
        r"(?i)\b(?:conclu[íi]d[oa]|finalizad[oa]|entregue|arquivad[oa]|encerrad[oa]|abandonad[oa]|descontinuad[oa])\b"
    ),
    re.compile(
        r"(?i)\b(?:MVP.*pronto|funcional.*sem banco|teste r[áa]pido|piloto publicado)\b"
    ),
]


def clean_inline(text: str) -> str:
    """Remove formatação Markdown inline residual (bold/italic/code/links/escapes)."""
    if not text:
        return ""
    # Converte [txt](url) -> txt
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    # Remove marcadores de bold (** __)
    text = re.sub(r"\*\*", "", text)
    text = re.sub(r"__", "", text)
    # Para * e _ únicos: remove quando cercam palavra (italic) ou são soltos
    text = re.sub(r"(?<!\w)\*(\S[^*]*?)\*(?!\w)", r"\1", text)
    text = re.sub(r"(?<!\w)_(\S[^_]*?)_(?!\w)", r"\1", text)
    # Remove backticks
    text = re.sub(r"`", "", text)
    # Remove escapes residuais
    text = re.sub(r"\\([\\`*_{}\[\]()#+\-.!>])", r"\1", text)
    return text.strip()


def infer_status_from_body(body: str) -> str:
    """Infere status a partir do body completo. Prioridade: pausa > concluido > ativo."""
    # 1) Bloqueios ativos têm prioridade (ex.: "NÃO codar antes de cliente real")
    for pattern in STATUS_KEYWORDS_PAUSA:
        if pattern.search(body):
            return "pausa"
    # 2) Sinais de conclusão
    for pattern in STATUS_KEYWORDS_CONCLUIDO:
        if pattern.search(body):
            return "concluido"
    # 3) Sinais de atividade
    for pattern in STATUS_KEYWORDS_ATIVO:
        if pattern.search(body):
            return "ativo"
    return "ativo"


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

    # Extrai campos de top-level (linhas não-indentadas) E de metadata aninhado.
    top_level_fields: dict = {}
    metadata_fields: dict = {}
    if fm_text:
        in_metadata_block = False
        for line in fm_text.splitlines():
            if not line or line.startswith("#"):
                continue
            if line.startswith(" ") or line.startswith("\t"):
                # Linha indentada: pertence a algum bloco (ex.: `metadata:`)
                if in_metadata_block and ":" in line:
                    stripped = line.strip()
                    k, _, v = stripped.partition(":")
                    metadata_fields[k.strip()] = v.strip()
                continue
            # Linha de top-level
            if ":" in line:
                key, _, value = line.partition(":")
                key = key.strip()
                value = value.strip()
                top_level_fields[key] = value
                in_metadata_block = (key == "metadata" and not value)

    name = top_level_fields.get("name", "").strip()
    description = top_level_fields.get("description", "").strip()
    # type pode estar em top-level OU aninhado em `metadata:` (formato Claude memory)
    type_ = (
        top_level_fields.get("type")
        or metadata_fields.get("type")
        or "project"
    ).strip()

    prox_match = PROXIMO_RE.search(body)
    proximo_raw = prox_match.group(1).strip() if prox_match else ""
    proximo = clean_inline(proximo_raw)

    why_match = WHY_RE.search(body) or WHY_PT_RE.search(body)
    porque_raw = why_match.group(1).strip() if why_match else ""
    porque = clean_inline(porque_raw)

    # Status inferido do body completo (prioridade: pausa > concluido > ativo)
    status = infer_status_from_body(body)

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
        resumo_raw = meta.get("description") or item["desc_curta"]
        status = meta.get("status", "ativo")
        # Limpa também o `resumo` (description pode ter **bold** residual)
        resumo = clean_inline(resumo_raw)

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
