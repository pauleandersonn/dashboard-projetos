# Task 3 - Criar index.html

## Status
DONE

## Commit hash
e2a3895 - feat: index.html com header, busca, filtros e grid

## Self-review

### Estrutura HTML
- DOCTYPE, lang=pt-BR, charset=UTF-8, viewport responsivo: presentes
- title Projetos do Paule: presente
- Google Fonts (Inter 400/500/600/700) com preconnect: presente
- link rel=stylesheet href=style.css: presente (link pronto pro CSS da Task 4)
- script src=app.js: presente no final do body (referencia pronta pra Task 6)

### IDs (validados via script Python)
- subtitle, btn-update, search, cards-grid, empty-state, error-state -> 6 IDs, todos unicos
- Todos batem com os 6 IDs exigidos na spec

### data-attributes (validados via script Python)
- data-filter=tipo e data-filter=status nos 2 chip-groups: presente
- data-value em 9 chips no total: 5 chips de tipo (todos/project/user/feedback/reference) + 4 chips de status (todos/ativo/pausa/concluido) -> correto

### Semantica
- header.app-header no topo
- section.filters envolvendo busca + chip-groups
- main envolvendo grid + empty-state + error-state
- button type=button em todos os chips e no btn-update (evita submit acidental)
- aria-label=Filtro por tipo e aria-label=Filtro por status nos chip-groups
- aria-live=polite no #cards-grid (anuncia mudancas pra leitores de tela)
- input type=search autocomplete=off na busca
- Validador Python confirmou: zero erros de fechamento de tag, zero tags abertas no final

### Estados condicionais
- #empty-state e #error-state comecam com hidden (JS da Task 6 vai mostrar quando necessario)

## Preocupacoes
Nenhuma. O HTML esta exatamente conforme a spec, semanticamente valido, e pronto pra receber o CSS da Task 4 e o JS da Task 6. A pagina vai abrir sem CSS/JS ainda (estrutura crua, feia esperada).

## Proximo passo (Task 4)
Criar style.css referenciado no link - layout, cores dos chips/cards por status, responsividade, tipografia Inter.
