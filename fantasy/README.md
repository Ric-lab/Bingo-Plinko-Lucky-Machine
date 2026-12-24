# Escalada

Protótipo de fantasy game da Copa do Mundo Feminina 2027. Pasta independente do Bingo Plinko: tem `package.json` próprio e pode ser movida inteira para outro repositório.

```bash
cd fantasy
npm install
npm run dev     # desenvolvimento
npm test        # regras, dados e simulação
npm run build   # gera dist/, que roda em qualquer hospedagem estática
```

## GitHub Pages

O Pages do repositório serve a pasta `docs/` da `master`. Para atualizar o jogo publicado, rode `npm run build:pages` (gera `docs/escalada/`), faça commit e leve para a `master`. Endereço: https://ric-lab.github.io/Bingo-Plinko-Lucky-Machine/escalada/

A página pede para não aparecer em buscadores (`noindex`), mas é pública para quem tiver o link.

## O que é real e o que é demonstração

| Parte | Situação |
| --- | --- |
| Grupos, 48 jogos, datas, horários e estádios | Reais, coletados na Wikipédia em 24/12/2026. Horários ainda podem mudar |
| Jogadoras | Convocações recentes de 29 seleções. As listas finais da Copa ainda não existem |
| Três vagas da repescagem | Sem jogadoras até março de 2027 |
| Preços | Ilustrativos, calculados por seleção, jogos e gols |
| Resultados, pontos, rivais e porcentagens de capitã | Simulados |
| Liga e convite | Sem servidor. O progresso fica só no navegador |

## Estrutura

- `src/regras.js`: orçamento, formações, limites, validação e pontuação (funções puras)
- `src/simulacao.js`: resultados simulados. É o ponto de troca pelo provedor de dados ou painel manual
- `src/liga.js`: rivais e quadros da transmissão
- `src/data/copa.json`: seleções, jogos, jogadoras e créditos
- `src/telas/`: uma tela por arquivo; `#telao` traz os quadros 16:9 para a transmissão

## Regra que merece atenção

O time fecha no primeiro jogo da rodada. A rodada 2 começa em 29/06 às 13h, antes do último jogo da rodada 1 (Irlanda x Suécia, 16h do mesmo dia). A versão com servidor precisa aceitar a escalação da rodada 2 com a rodada 1 ainda em andamento.

## Direitos

As fotos vêm do Wikimedia Commons, com autoria e licença em `#creditos`. Isso não cobre o direito de imagem das atletas nem marcas da FIFA e das federações: antes de uso público ou comercial, é preciso confirmar essas autorizações por escrito. O nome Escalada ainda não passou por busca de marca no INPI.
