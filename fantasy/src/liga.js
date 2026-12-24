import { FORMACOES, completarTime, idsDoTime, melhorCapita, pontosDe, pontuarTime, POSICOES, RODADAS, sorteador, timeVazio } from './regras.js'
import { simularRodada } from './simulacao.js'
import { forca, jogadoras, jogosDaRodada, porId } from './dados.js'

// Adversárias e adversários fictícios da liga de demonstração.
export const RIVAIS = [
  { nome: 'Várzea das Minas', dona: 'Júlia' },
  { nome: 'Real Madruga', dona: 'Rafa' },
  { nome: 'Chuteira Preta', dona: 'Bruna' },
  { nome: 'Sem Freio FC', dona: 'Caio' },
  { nome: 'Bonde da Zaga', dona: 'Nanda' },
  { nome: 'Deixa que Eu Bato', dona: 'Téo' },
  { nome: 'Unidas do Sofá', dona: 'Lívia' },
]

const guarda = {}
const memo = (chave, fn) => (guarda[chave] ??= fn())

export const resultado = (rodada) => memo(`r${rodada}`, () =>
  simularRodada({ jogos: jogosDaRodada(rodada), jogadoras, forca, semente: `copa27-${rodada}` }))

export function timeAutomatico(semente, rodada) {
  const formacao = Object.keys(FORMACOES)[Math.floor(sorteador(semente)() * 4)]
  const limite = RODADAS[rodada - 1].limite
  const ids = idsDoTime(completarTime({ time: timeVazio(), formacao, jogadoras, porId, limite, semente }))
  return { ids, capita: melhorCapita(ids, porId) }
}

export function pontosRival(rival, rodada) {
  return memo(`${rival.nome}${rodada}`, () =>
    pontuarTime({ ...timeAutomatico(`${rival.nome}:${rodada}`, rodada), porId, scouts: resultado(rodada).scouts }))
}

export function classificacao(historico) {
  const linhas = RIVAIS.map((r) => ({ ...r, total: historico.reduce((s, h) => s + pontosRival(r, h.rodada), 0) }))
  linhas.push({ nome: 'Seu time', dona: 'Você', voce: true, total: historico.reduce((s, h) => s + h.pontos, 0) })
  return linhas.sort((a, b) => b.total - a.total || (a.voce ? -1 : 1))
}

// Popularidade inventada a partir do preço, com peso extra para o Brasil.
// Em produção, este quadro mostra a escolha real de quem joga.
export const capitasDaGalera = (rodada) => memo(`c${rodada}`, () => {
  const rnd = sorteador(`galera${rodada}`)
  const pesos = jogadoras.map((j) => ({ id: j.id, peso: Math.exp(j.preco * 1.1) * (j.selecao === 'BRA' ? 6 : 1) * (0.7 + rnd() * 0.6) }))
  const soma = pesos.reduce((s, p) => s + p.peso, 0)
  return pesos.sort((a, b) => b.peso - a.peso).slice(0, 5).map((p) => ({ id: p.id, parte: p.peso / soma }))
})

export const selecaoDaRodada = (rodada) => {
  const { scouts } = resultado(rodada)
  const vagas = FORMACOES['4-3-3']
  return POSICOES.flatMap((p) => jogadoras.filter((j) => j.pos === p && scouts[j.id])
    .map((j) => ({ id: j.id, pontos: pontosDe(scouts[j.id], p) }))
    .sort((a, b) => b.pontos - a.pontos || porId[a.id].ordem - porId[b.id].ordem).slice(0, vagas[p]))
}
