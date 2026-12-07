# Français ! 🥐

Site interativo e gamificado para aprender francês e se preparar para **DELF/DALF, TCF e TEF**.

## O que tem

| Módulo | Para que serve |
|---|---|
| 📌 Revisão inteligente | Caderno de erros: tudo que você erra volta em 1, 3, 7 e 16 dias, misturado com as palavras vencidas |
| 🗣️ Shadowing | Ouça e repita; o reconhecimento de voz (Chrome/Edge) compara sua fala com a frase |
| 🎤 Produção oral | 13 tarefas no formato DELF/DALF, TCF e TEF: preparação cronometrada, gravação, transcrição automática, palavras/min, conectores e hesitações |
| 🃏 Vocabulário | Flashcards com repetição espaçada + quiz (significado, tradução, escuta, escrita), A1–C2 |
| 🧩 Gramática | Questões no estilo "Maîtrise des structures" do TCF, com explicação em português; modo contra o relógio |
| 📰 Compreensão escrita | Textos autênticos no formato dos exames (mensagens, anúncios, artigos, ensaios) |
| 🎧 Compreensão oral | Diálogos, anúncios e entrevistas lidos pela voz francesa do navegador, velocidade ajustável |
| ✏️ Ditado | Ouça e escreva; correção palavra por palavra |
| 🔀 Monte a frase | Reordenar palavras a partir da tradução |
| 🔁 Conjugação | 17 verbos essenciais × 6 tempos, modo relâmpago |
| ✍️ Produção escrita | Propostas DELF/DALF/TCF/TEF com cronômetro, contador de palavras, detector de conectores, dicas automáticas, autoavaliação e pedido de correção pronto para colar no Claude |
| 🎓 Simulado adaptativo | 20 questões, 30 min, estima o nível CECR e uma pontuação 100–699 |
| 🗺️ Guia dos exames | Formato, duração e estratégias de cada exame |

**Gamificação:** missões diárias com baú, baús surpresa, proteção de sequência 🧊, viagem por cidades francófonas, comparação com a semana passada, glossário ao tocar nas palavras dos textos. A página 🔬 Método resume a pesquisa por trás de cada recurso. Também: XP com multiplicador de combo, níveis de jogador, sequência de dias (streak), meta diária, desafio do dia com bônus, 18 conquistas, mapa de atividade e estatísticas por competência. O progresso fica no `localStorage` do navegador (exportável/importável em Perfil).

## Rodar localmente

É um site estático, sem build:

```bash
python3 -m http.server 8000
# abra http://localhost:8000
```

(Abrir o `index.html` direto também funciona.)

## Adicionar conteúdo

Tudo fica em `js/data/`:

- `vocab.js` – palavras por nível `[francês, português, exemplo]`
- `grammar.js` – questões `[frase com ___, [opções], índice correto, explicação]`
- `texts.js` – textos de leitura (`DATA.reading`) e de escuta (`DATA.listening`)
- `practice.js` – frases para ditado/reordenação e tabelas de conjugação
- `texts2.js` – textos e áudios adicionais
- `oral.js` – tarefas de produção oral
- `writing.js` – propostas de produção escrita, conectores e fórmulas

Basta acrescentar itens no mesmo formato; o site os usa automaticamente.

## Áudio

- **Palavras:** gravações de falantes nativos do [Lingua Libre](https://lingualibre.org) (Wikimedia Commons, CC BY-SA), buscadas no navegador quando disponíveis; o autor aparece abaixo do botão.
- **Frases e textos:** voz do navegador, escolhendo automaticamente a melhor voz neural francesa (Edge « Natural », Chrome « Google », Apple « Premium »). Diálogos usam duas vozes.
