/* =============================================================================
   Dashboard de Projetos do Paule — app.js
   Render de cards, busca, filtros e atualização
   ============================================================================= */

// Estado global
let allProjetos = [];
let filters = { tipo: "todos", status: "todos", busca: "" };

// Atualizações públicas de projetos, 30/12/2026. Não incluir dados privados.
const publicProjects = [
  {
    "id": "wlm-estrategia",
    "titulo": "We Love Memory",
    "tipo": "project",
    "status": "ativo",
    "resumo": "Fotografia e filmagem documental de gestação, nascimento e primeiros dias.",
    "proximo": "Apresentar o portfólio e produzir 30 roteiros em animação 3D.",
    "porque": "Fortalecer a confiança e a identidade da marca.",
    "tags": [
      "Maternidade",
      "Fotografia",
      "Vídeo"
    ],
    "url": "https://pauleanderson-parto.netlify.app/"
  },
  {
    "id": "dr-radar",
    "titulo": "DR Radar",
    "tipo": "project",
    "status": "ativo",
    "resumo": "Painel de oportunidades, eventos e prospecção. MVP local e monitoramentos independentes.",
    "proximo": "Conferir fontes e acompanhar novas oportunidades.",
    "tags": [
      "Radar",
      "CRM",
      "Dados"
    ]
  },
  {
    "id": "dr-api",
    "titulo": "DR API",
    "tipo": "project",
    "status": "pausa",
    "resumo": "Protótipo de construtor de API com HTML, seletores e exportação Python/ToAPI.",
    "proximo": "Retomar desenvolvimento após validação comercial.",
    "tags": [
      "ToAPI",
      "API"
    ]
  },
  {
    "id": "dr-filmes",
    "titulo": "DR Filmes",
    "tipo": "project",
    "status": "ativo",
    "resumo": "Produção audiovisual, edição e eventos.",
    "proximo": "Fortalecer portfólio, conteúdo profissional e relacionamentos comerciais.",
    "tags": [
      "Audiovisual",
      "Eventos"
    ]
  },
  {
    "id": "dr-sports",
    "titulo": "DR Sports",
    "tipo": "project",
    "status": "ativo",
    "resumo": "Fotografia esportiva e cobertura de eventos; desenvolvimento do sistema de replay em etapa futura.",
    "proximo": "Priorizar cobertura fotográfica de eventos.",
    "tags": [
      "Esportes",
      "Fotografia"
    ]
  },
  {
    "id": "smartfotoid",
    "titulo": "SmartFotoID",
    "tipo": "project",
    "status": "pausa",
    "resumo": "Pesquisa e organização de fotografias esportivas.",
    "proximo": "Revisitar validação tecnológica em etapa futura.",
    "tags": [
      "Fotografia",
      "IA"
    ]
  }
];
const normalizeTitle = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
function mergePublicProjects(localProjects) {
  const result = localProjects.map(p => ({...p}));
  for (const p of publicProjects) {
    const i = result.findIndex(x => x.id === p.id || normalizeTitle(x.titulo) === normalizeTitle(p.titulo));
    if (i < 0) result.push({...p, arquivo: ""});
    else result[i] = {...result[i], ...p, id: result[i].id, arquivo: result[i].arquivo || ""};
  }
  return result;
}

// Cache de elementos DOM
const els = {
  subtitle: document.getElementById("subtitle"),
  search: document.getElementById("search"),
  grid: document.getElementById("cards-grid"),
  empty: document.getElementById("empty-state"),
  error: document.getElementById("error-state"),
  btnUpdate: document.getElementById("btn-update"),
};

// =============================================================================
// Segurança: escape HTML para evitar XSS
// =============================================================================
function escapeHTML(str) {
  if (str == null) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// =============================================================================
// Carrega dados.json
// =============================================================================
async function loadData() {
  try {
    const res = await fetch("dados.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    allProjetos = mergePublicProjects(Array.isArray(data.projetos) ? data.projetos : []);
    els.error.hidden = true;
    render();
  } catch (err) {
    console.error("Erro ao carregar dados.json:", err);
    allProjetos = mergePublicProjects([]);
    els.error.hidden = true;
    render();
    els.subtitle.textContent += " · somente atualizações públicas (dados locais indisponíveis)";
  }
}

// =============================================================================
// Aplica filtros (tipo, status, busca textual)
// =============================================================================
function applyFilters(projetos) {
  const busca = filters.busca.toLowerCase().trim();

  return projetos.filter((p) => {
    if (filters.tipo !== "todos" && p.tipo !== filters.tipo) return false;
    if (filters.status !== "todos" && p.status !== filters.status) return false;

    if (busca) {
      const haystack = [
        p.titulo,
        p.resumo,
        p.proximo,
        p.porque,
        p.id,
        ...(p.tags || []),
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(busca)) return false;
    }

    return true;
  });
}

// =============================================================================
// Render principal
// =============================================================================
function render() {
  const filtered = applyFilters(allProjetos);

  // Grid
  els.grid.innerHTML = filtered.map(cardHTML).join("");
  els.empty.hidden = filtered.length > 0;
  els.grid.hidden = filtered.length === 0;

  // Subtitle com contagem por status e data
  const counts = { ativo: 0, pausa: 0, concluido: 0 };
  allProjetos.forEach((p) => {
    if (counts[p.status] !== undefined) counts[p.status]++;
  });

  const hoje = new Date().toLocaleDateString("pt-BR");
  const filtroAtivo =
    filters.tipo !== "todos" ||
    filters.status !== "todos" ||
    filters.busca !== "";
  const notaFiltro = filtroAtivo ? ` · mostrando ${filtered.length}` : "";

  els.subtitle.textContent =
    `${allProjetos.length} projetos · ${counts.ativo} ativos · ${counts.pausa} pausa · ${counts.concluido} concluídos · ${hoje}${notaFiltro}`;
}

// =============================================================================
// HTML de um card
// =============================================================================
function cardHTML(p) {
  const tipoLabel = p.tipo || "project";
  const statusLabel = {
    ativo: "Ativo",
    pausa: "Pausa",
    concluido: "Concluído",
  }[p.status] || p.status;

  const proximoHTML = p.proximo
    ? `<div class="card-proximo"><strong>Próximo:</strong> ${escapeHTML(p.proximo)}</div>`
    : "";

  const porqueHTML = p.porque
    ? `<details class="card-porque"><summary>Por quê?</summary><p>${escapeHTML(p.porque)}</p></details>`
    : "";

  const tagsHTML = (p.tags || []).length
    ? `<div class="tags">${p.tags
        .slice(0, 6)
        .map((t) => `<span class="tag">${escapeHTML(t)}</span>`)
        .join("")}</div>`
    : "";

  // Link do arquivo: file:// no Windows
  const path = String(p.arquivo || "");
  const fileURL = path ? "file:///" + path.replace(/\\/g, "/") : (p.url || "");
  const fileName = path ? path.split(/[\\/]/).pop() : "Portfólio";

  return `
    <article class="card" data-id="${escapeHTML(p.id)}">
      <div class="card-header">
        <span class="badge badge-tipo-${escapeHTML(tipoLabel)}">${escapeHTML(tipoLabel)}</span>
        <span class="status status-${escapeHTML(p.status)}">${escapeHTML(statusLabel)}</span>
      </div>
      <h2 class="card-title">${escapeHTML(p.titulo)}</h2>
      <p class="card-resumo">${escapeHTML(p.resumo || "")}</p>
      ${proximoHTML}
      ${porqueHTML}
      ${tagsHTML}
      <div class="card-footer">
        ${fileURL ? `<a href="${escapeHTML(fileURL)}" target="_blank" rel="noopener">${escapeHTML(fileName)}</a>` : ""}
        ${path ? `<span class="file-path" title="${escapeHTML(path)}">${escapeHTML(path)}</span>` : ""}
      </div>
    </article>
  `;
}

// =============================================================================
// Event Listeners
// =============================================================================

// Busca com debounce de 100ms
let searchDebounce = null;
els.search.addEventListener("input", (e) => {
  clearTimeout(searchDebounce);
  const value = e.target.value;
  searchDebounce = setTimeout(() => {
    filters.busca = value;
    render();
  }, 100);
});

// Filtros de chip (delegação por grupo)
document.querySelectorAll(".chip-group").forEach((group) => {
  const filterKey = group.dataset.filter; // "tipo" ou "status"
  group.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (!btn) return;
    const value = btn.dataset.value;
    if (value === filters[filterKey]) return; // já ativo
    filters[filterKey] = value;
    group.querySelectorAll(".chip").forEach((c) => c.classList.remove("active"));
    btn.classList.add("active");
    render();
  });
});

// Botão atualizar
els.btnUpdate.addEventListener("click", async () => {
  els.btnUpdate.disabled = true;
  els.btnUpdate.textContent = "↻ Atualizando…";
  await loadData();
  els.subtitle.classList.remove("flash");
  void els.subtitle.offsetWidth; // reflow pra reiniciar animação
  els.subtitle.classList.add("flash");
  els.btnUpdate.disabled = false;
  els.btnUpdate.textContent = "↻ Atualizar";
});

// Init
document.addEventListener("DOMContentLoaded", loadData);
