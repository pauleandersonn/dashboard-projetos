/* =============================================================================
   Dashboard de Projetos do Paule — app.js
   Render de cards, busca, filtros e atualização
   ============================================================================= */

// Estado global
let allProjetos = [];
let filters = { tipo: "todos", status: "todos", busca: "" };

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
    allProjetos = data.projetos || [];
    els.error.hidden = true;
    render();
  } catch (err) {
    console.error("Erro ao carregar dados.json:", err);
    els.error.hidden = false;
    els.grid.hidden = true;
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
  const fileURL = "file:///" + p.arquivo.replace(/\\/g, "/");
  const fileName = p.arquivo.split(/[\\/]/).pop();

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
        <a href="${escapeHTML(fileURL)}" target="_blank" rel="noopener">�� ${escapeHTML(fileName)}</a>
        <span class="file-path" title="${escapeHTML(p.arquivo)}">${escapeHTML(p.arquivo)}</span>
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
