---
name: tempo-tarefa
description: Mostra o tempo decorrido e o tempo estimado para concluir a tarefa atual, com barra de progresso, previsão de término e histórico das últimas tarefas. Use quando o usuário pedir /tempo-tarefa, "quanto falta", "quanto tempo levou" ou quiser acompanhar o tempo de uma tarefa longa.
argument-hint: "[start | progress <feitas> <total> | status | finish]"
allowed-tools: Bash(node *)
---

# tempo-tarefa

Cronômetro com estimativa de término para a tarefa atual. Conversão da mod `tempo-tarefa` (painel e cursor acima do prompt) para uma skill: o Claude Code não permite desenhar painéis por skill, então o resultado aparece como texto na conversa.

O estado fica em `~/.claude/tempo-tarefa/state.json` (tarefa atual e histórico das últimas 20 tarefas).

## Comandos

O script é `${CLAUDE_SKILL_DIR}/scripts/tempo.mjs`. Rode com `node`:

| Comando | O que faz |
|---|---|
| `node ${CLAUDE_SKILL_DIR}/scripts/tempo.mjs start` | Inicia a contagem de uma nova tarefa |
| `node ${CLAUDE_SKILL_DIR}/scripts/tempo.mjs progress <feitas> <total>` | Informa as etapas concluídas e o total do checklist |
| `node ${CLAUDE_SKILL_DIR}/scripts/tempo.mjs status` | Mostra decorrido, restante, previsão de término e barra |
| `node ${CLAUDE_SKILL_DIR}/scripts/tempo.mjs finish` | Encerra a tarefa e grava a duração no histórico |

## Como usar

1. Argumento `start`, `progress`, `status` ou `finish`: rode o comando correspondente e mostre a saída ao usuário.
2. Sem argumento ou "quanto falta": rode `status`. Se não houver tarefa em andamento, diga isso e ofereça rodar `start`.
3. Quando o usuário pedir para acompanhar uma tarefa com várias etapas: rode `start` ao começar. Cada vez que concluir uma etapa do checklist, rode `progress <feitas> <total>`. Ao terminar, rode `finish` e informe a duração.

## Como a estimativa é calculada

- Com checklist (`progress`): tempo por etapa concluída vezes o total de etapas.
- Sem checklist: mediana das últimas 20 tarefas (mínimo de 3 registradas).
- Sem histórico: 1 minuto.
- Se o tempo passar da estimativa, ela sobe para 125% do decorrido.
