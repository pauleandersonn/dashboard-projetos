# Dashboard de Projetos do Paule — Design

**Data:** 2026-07-04
**Autor:** Pauleanderson Gomes (com Opus 4.8)
**Status:** rascunho para revisão

---

## 1. Propósito

O Paule mantém ~14+ projetos ativos na memória persistente do Claude (`C:\Users\paule\.claude\projects\C--Users-paule\memory\`). Hoje a única forma de ver essa lista é abrir o `MEMORY.md` num editor de texto — sem visual, sem busca, sem filtros, sem hierarquia de status.

**O que esse sistema resolve:** uma página web local, simples e visual, que mostra todos os projetos do Paule como cards filtráveis, com busca em tempo real, status colorido, e link direto pra cada arquivo de memória. **Fonte da verdade única:** os próprios arquivos `.md` que já existem.

**Fora do escopo (YAGNI):**
- Integração com Meta Ads / Google Ads / qualquer API
- Edição de projetos pela interface
- Sincronização em tempo real / servidor
- Multi-usuário
- Mobile-first (vai funcionar, mas não é otimizado pra celular)
- Autenticação / login

---

## 2. Decisões de design

| Decisão | Escolha | Por quê |
|---|---|---|
| Onde renderiza | HTML estático aberto no navegador local | "Simples e visual", zero servidor |
| Como alimenta dados | Script Python gera `dados.json` a partir dos `.md` | Browser não lê disco direto; script é o "ponte" |
| Estilo | CSS puro, sem framework | Tunar é fácil, sem build step, sem dependência de internet |
| Status inferência | Regex em palavras-chave no corpo do `.md` | Não exige mudar a estrutura atual da memória |
| Filtros | Cliente-side (JS no browser) | Resposta instantânea, sem rede |

---

## 3. Estrutura de arquivos

**Pasta raiz:** `C:\Users\paule\Documents\PROGRAMAÇÃO\dashboard-projetos\`

```
dashboard-projetos/
├── index.html          ← página do dashboard (abrir no navegador)
├── style.css           ← estilos visuais
├── app.js              ← lógica de render, busca, filtros
├── atualizar.py        ← script que gera dados.json a partir da memória
├── atualizar-e-abrir.bat  ← atalho: roda o script e abre o HTML
└── dados.json          ← GERADO — não editar à mão
```

**Princípio:** cada arquivo faz uma coisa só. Mexer no visual = `style.css`. Mexer na lógica = `app.js`. Mudar a fonte de dados = `atualizar.py`. Arquivos pequenos e fáceis de entender.

---

## 4. Layout da página (`index.html`)

### 4.1 Header (topo fixo)

- **Título:** "📋 Projetos do Paule" (h1, 24-28px)
- **Subtítulo:** data atual no formato `DD/MM/AAAA` + contagem dinâmica (`"14 projetos · 3 ativos"`)
- **Botão "↻ Atualizar":** recarrega o `dados.json` sem precisar F5 (fetch + re-render)

### 4.2 Barra de busca + filtros (logo abaixo do header)

- **Input de busca** (largura total ou 60%): placeholder "Buscar projeto…", filtra em tempo real por título, descrição, tags e nome do arquivo
- **Chips de filtro** (esquerda ou direita):
  - **Tipo:** projeto / cliente / feedback / referência / todos
  - **Status:** ativo / pausa / concluído / todos
- Clicar num chip aplica o filtro; clicar de novo remove. Combinação de filtros usa AND entre categorias, OR dentro da mesma categoria.

### 4.3 Grid de cards (área principal)

- CSS Grid responsivo: 3 colunas ≥ 1200px, 2 colunas 768-1199px, 1 coluna < 768px
- Gap de 16-20px entre cards
- Cards em ordem: primeiro os "Ativos", depois "Pausa", depois "Concluídos" — dentro de cada grupo, ordem alfabética por título

### 4.4 Card de projeto (estrutura)

```
┌─────────────────────────────────────────┐
│ [cliente]  ● Ativo          ⌃ expansível │
│                                         │
│ Mídia Criativa do Reino                 │
│ Workshop 2026, livro, mentoria...       │
│                                         │
│ Próximo: Checkpoint 03/07 pra           │
│ analisar métricas da campanha MCR Play  │
│                                         │
│ Por quê: ...expansível ao clicar...     │
│                                         │
│ ─────────────────────────────────────── │
│ 📄 project_mcr.md   📂 C:\Users\...     │
└─────────────────────────────────────────┘
```

**Elementos de cada card:**
- **Header:** badge de tipo (esquerda) + bolinha + label de status (direita)
- **Título:** h2, negrito, 18-20px
- **Resumo:** descrição do frontmatter, truncada em 2 linhas com ellipsis
- **Próximo:** sempre visível, label "Próximo:" em negrito, texto em 1-2 linhas
- **Por quê:** escondido por padrão, expansível (acordeão simples) — contém o trecho de "**Why:**" do `.md` se existir
- **Footer:** link pro arquivo `.md` (abre no editor padrão do Windows) + link pra pasta do projeto no Explorador de Arquivos (se o path aparecer no corpo)

---

## 5. Geração de dados (`atualizar.py`)

### 5.1 Entrada

- Pasta: `C:\Users\paule\.claude\projects\C--Users-paule\memory\`
- Arquivos: `MEMORY.md` (índice) + todos os `*.md` individuais

### 5.2 Saída

- Arquivo: `C:\Users\paule\Documents\PROGRAMAÇÃO\dashboard-projetos\dados.json`
- Estrutura:

```json
{
  "gerado_em": "2026-07-04T10:30:00",
  "total": 14,
  "projetos": [
    {
      "id": "project_mcr",
      "titulo": "Mídia Criativa do Reino",
      "tipo": "project",
      "status": "ativo",
      "resumo": "Workshop 2026, livro, mentoria, mentores...",
      "proximo": "Checkpoint 03/07 pra analisar métricas",
      "porque": "Estrutura, público, material oficial em C:\\...",
      "arquivo": "C:\\Users\\paule\\.claude\\projects\\C--Users-paule\\memory\\project_mcr.md",
      "tags": ["MCR", "Manaus", "Workshop"]
    }
  ]
}
```

### 5.3 Lógica de extração (passo a passo)

1. **Ler `MEMORY.md`** linha por linha:
   - Padrão `- [Título](arquivo.md) — descrição curta` → captura título, nome do arquivo, descrição
   - Cada entrada vira um item base

2. **Para cada arquivo `.md` listado:**
   - Ler o arquivo inteiro
   - **Frontmatter (entre `---`):** extrair `name`, `description`, `type`
   - **Corpo:**
     - **Título:** preferir frontmatter `name`; fallback pro título do `MEMORY.md`
     - **Tipo:** frontmatter `type`; fallback `"project"`
     - **Status:** aplicar regras de inferência (5.4)
     - **Próximo:** primeira linha que case com regex `(?i)(pr[óo]ximo|next|checkpoint)` → extrair a frase até o ponto final ou quebra de linha
     - **Por quê:** bloco que começa com `**Why:**` ou `**Por quê:**` até próxima linha em branco
     - **Tags:** palavras em maiúsculas ou CamelCase no título/descrição (heurística simples)

3. **Escrever `dados.json`** com indentação 2 (legível)
4. **Imprimir resumo no console:** `"14 projetos · 3 ativos · 2 pausa · 9 concluídos"`

### 5.4 Regras de inferência de status

Aplicar na ordem, primeira que casa vence:

| Padrão no corpo (case-insensitive) | Status |
|---|---|
| `CAMPANHA ATIVA`, `ATIVA`, `ativo`, `rodando`, `em andamento` | `ativo` |
| `pausa`, `pausado`, `em pausa`, `hold` | `pausa` |
| `concluído`, `concluida`, `done`, `finalizado`, `arquivado` | `concluido` |
| (nenhuma das acima) | `ativo` (default conservador) |

### 5.5 Tratamento de erros

- **Arquivo `.md` corrompido ou sem frontmatter:** pula com warning no console, não quebra
- **Caracteres especiais (acentos, emojis):** encoding UTF-8 garantido
- **Pasta `memory/` não existe:** mensagem clara `"❌ Pasta de memória não encontrada em <path>"` e exit 1
- **Nenhum projeto encontrado:** gera JSON vazio (`{ "projetos": [] }`) sem erro

---

## 6. Renderização no browser (`app.js`)

### 6.1 Carregamento

- `fetch('dados.json')` no `DOMContentLoaded`
- Se falhar (404): mostrar mensagem "Execute `atualizar.py` primeiro" com link visual pro `.bat`

### 6.2 Render

- Loop nos projetos, criar `<article class="card">` pra cada
- Aplicar classe CSS baseado no status: `.status-ativo` (verde), `.status-pausa` (laranja), `.status-concluido` (cinza)
- Aplicar classe CSS baseado no tipo: `.tipo-projeto`, `.tipo-cliente`, etc. (só pra cor do badge)

### 6.3 Busca

- Listener `input` no campo de busca
- Debounce de 100ms
- Filtra em lowercase: se `titulo`, `resumo`, `tags` ou `id` contém o termo → mantém

### 6.4 Filtros de chip

- Estado em objeto `{ tipo: 'todos'|'project'|..., status: 'todos'|'ativo'|... }`
- Re-render a cada mudança
- Combinar: resultado final = (filtro_tipo) AND (filtro_status) AND (busca_texto)

### 6.5 Botão "Atualizar"

- Re-fetch do `dados.json` (bypass cache: `fetch(... , { cache: 'no-store' })`)
- Re-render do grid
- Flash visual no header (1s) pra confirmar

### 6.6 Contadores

- Atualizar dinamicamente no header: `"14 projetos · 3 ativos · 2 pausa"`
- Reflete o estado **filtrado** se houver filtro ativo

---

## 7. Estilo (`style.css`)

### 7.1 Paleta de cores

| Uso | Cor | Hex |
|---|---|---|
| Fundo da página | cinza muito claro | `#fafafa` |
| Card | branco | `#ffffff` |
| Sombra do card | preto 8% | `rgba(0,0,0,0.08)` |
| Texto primário | cinza escuro | `#1a1a1a` |
| Texto secundário | cinza médio | `#666666` |
| Status ativo | verde | `#10b981` |
| Status pausa | laranja | `#f59e0b` |
| Status concluído | cinza | `#9ca3af` |
| Acento (link, botão) | azul | `#3b82f6` |

### 7.2 Tipografia

- Fonte: **Inter** (Google Fonts, import via `<link>` no HTML) — fallback `system-ui, sans-serif`
- Tamanhos: 14px base, 18-20px títulos, 24-28px h1
- Line-height: 1.5

### 7.3 Componentes

- **Cards:** border-radius 12px, padding 20px, sombra leve, hover elevation (sombra mais forte + translateY -2px)
- **Badges:** border-radius 999px, padding 4px 12px, fonte 12px uppercase
- **Chips de filtro:** border-radius 999px, border 1px cinza, ativo = fundo azul + texto branco
- **Botão atualizar:** border-radius 8px, fundo azul, texto branco, hover escurece 10%
- **Input de busca:** border-radius 8px, border 1px cinza, focus = border azul

---

## 8. Atalho de uso (`atualizar-e-abrir.bat`)

Script Windows batch de 3 linhas:

```bat
@echo off
cd /d "%~dp0"
python atualizar.py
start "" index.html
```

**Uso:** duplo-clique → roda o script → abre o HTML no navegador padrão. Total: ~3 segundos.

---

## 9. Critérios de sucesso

1. **Funcional:** ao rodar `atualizar.py`, o `dados.json` é gerado e contém todos os 14+ projetos do `MEMORY.md` com título, tipo, status, resumo, próximo e tags extraídos corretamente
2. **Visual:** abrir `index.html` mostra grid de cards limpo, sem erros no console, com busca e filtros funcionando
3. **Busca:** digitar "MCR" filtra pra mostrar só projetos relacionados em < 200ms
4. **Filtros:** combinar "Tipo: projeto" + "Status: ativo" mostra só os projetos ativos
5. **Status:** ao menos 80% dos projetos inferem o status correto (validar manualmente com Paule)
6. **Atualizar:** botão "↻ Atualizar" reflete mudanças no JSON sem precisar F5
7. **Offline:** depois de gerar o JSON, a página funciona 100% sem internet
8. **Sem erros:** console do browser limpo (sem 404, sem JS errors)

---

## 10. Testes (escopo mínimo)

- **Manual 1:** rodar o script com a memória atual, abrir o HTML, contar cards = 14+
- **Manual 2:** buscar "MCR" → só projetos MCR aparecem
- **Manual 3:** filtrar status "ativo" → só os marcados como ativos
- **Manual 4:** botão atualizar → dados.json re-lido, header reflete nova data
- **Manual 5:** abrir no celular (DevTools mobile) → layout 1 coluna, sem overflow horizontal
- **Manual 6:** desligar internet → página continua funcionando

---

## 11. Próximos passos (fora desse escopo, ideias futuras)

- Editar projetos pela interface
- Adicionar tags customizadas (hoje é heurística)
- Modo escuro (dark mode)
- Exportar como PNG/PDF pra compartilhar
- Timeline visual dos projetos por data
- Integração com Meta Ads pra puxar dados reais das campanhas
