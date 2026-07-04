# Dashboard de Projetos do Paule

Visualiza os projetos salvos na memória do Claude como cards filtráveis.

## Como usar

1. Duplo-clique em `atualizar-e-abrir.bat`
2. O navegador abre com o dashboard atualizado

## Estrutura

- `atualizar.py` — gera `dados.json` a partir dos `.md` da memória
- `index.html` — página do dashboard
- `style.css` — estilos
- `app.js` — lógica de render, busca e filtros
- `atualizar-e-abrir.bat` — atalho: roda o script e abre o HTML
