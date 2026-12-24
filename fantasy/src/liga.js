import { FORMACOES, POSICOES, RODADAS, completarTime, idsDoTime, melhorCapita, pontosDe, pontuarTime, sorteador, timeVazio } from './regras.js'
import { criarCopa } from './copa.js'
import { jogadoras, jogos, mata, porId, selecoes } from './dados.js'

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

export const copaDe = (semente) => memo(`copa${semente}`, () => criarCopa({ semente, jogos, mata, jogadoras, selecoes }))

function pontosRival(semente, rival, n) {
  return memo(`${semente}${rival.nome}${n}`, () => {
    const copa = copaDe(semente)
    const chave = `${semente}:${rival.nome}:${n}`
    const formacao = Object.keys(FORMACOES)[Math.floor(sorteador(chave)() * 4)]
    const { limite, fichas } = RODADAS[n - 1]
    const ids = idsDoTime(completarTime({ time: timeVazio(), formacao, jogadoras: copa.jogadorasDa(n), porId, limite, fichas, semente: chave }) ?? timeVazio())
    return pontuarTime({ ids, capita: melhorCapita(ids, porId), porId, scouts: copa.resultado(n).scouts })
  })
}

export function classificacao(semente, historico) {
  const linhas = RIVAIS.map((r) => ({ ...r, total: historico.reduce((s, h) => s + pontosRival(semente, r, h.rodada), 0) }))
  linhas.push({ nome: 'Seu time', dona: 'Você', voce: true, total: historico.reduce((s, h) => s + h.pontos, 0) })
  return linhas.sort((a, b) => b.total - a.total || (a.voce ? -1 : b.voce ? 1 : 0))
}

export const lugarNaLiga = (semente, historico) => classificacao(semente, historico).findIndex((l) => l.voce) + 1

// O que uma jogadora fez nas rodadas já disputadas.
export function campanha(semente, historico, id) {
  const soma = {}
  for (const h of historico) for (const [k, n] of Object.entries(copaDe(semente).resultado(h.rodada).scouts[id] ?? {})) soma[k] = (soma[k] ?? 0) + n
  return { scouts: soma, pontos: pontosDe(soma, porId[id].pos) }
}

// Popularidade inventada a partir da nota, com peso extra para o Brasil.
// Em produção, este quadro mostra a escolha real de quem joga.
export const capitasDaGalera = (semente, n) => memo(`c${semente}${n}`, () => {
  const rnd = sorteador(`galera${semente}${n}`)
  const pesos = copaDe(semente).jogadorasDa(n).map((j) => ({ id: j.id, peso: Math.exp((j.ovr - 80) * 0.6) * ({ FW: 2, MF: 1.3 }[j.pos] ?? 0.3) * (j.selecao === 'BRA' ? 6 : 1) * (0.7 + rnd() * 0.6) }))
  const soma = pesos.reduce((s, p) => s + p.peso, 0)
  return pesos.sort((a, b) => b.peso - a.peso).slice(0, 5).map((p) => ({ id: p.id, parte: p.peso / soma }))
})

export const onzeDaRodada = (semente, n) => {
  const { scouts } = copaDe(semente).resultado(n)
  const vagas = FORMACOES['4-3-3']
  return POSICOES.flatMap((p) => jogadoras.filter((j) => j.pos === p && scouts[j.id])
    .map((j) => ({ id: j.id, pontos: pontosDe(scouts[j.id], p) }))
    .sort((a, b) => b.pontos - a.pontos || porId[a.id].ordem - porId[b.id].ordem).slice(0, vagas[p]))
}
