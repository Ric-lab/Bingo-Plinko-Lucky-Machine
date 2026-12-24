// Regras do jogo. Tudo aqui é função pura: nenhuma dependência de tela ou navegador.

export const ORCAMENTO = 100
export const POSICOES = ['GK', 'DF', 'MF', 'FW']
export const NOME_POSICAO = { GK: 'Goleira', DF: 'Defensora', MF: 'Meio-campista', FW: 'Atacante' }
export const PLURAL_POSICAO = { GK: 'Goleiras', DF: 'Defensoras', MF: 'Meio-campistas', FW: 'Atacantes' }

export const SETOR = { GK: 'Goleira', DF: 'Defesa', MF: 'Meio', FW: 'Ataque' }

export const FORMACOES = {
  '4-3-3': { GK: 1, DF: 4, MF: 3, FW: 3 },
  '4-4-2': { GK: 1, DF: 4, MF: 4, FW: 2 },
  '3-4-3': { GK: 1, DF: 3, MF: 4, FW: 3 },
  '3-5-2': { GK: 1, DF: 3, MF: 5, FW: 2 },
}

// Limite por seleção e fichas crescem no mata-mata, quando sobram menos seleções e só as mais fortes.
export const RODADAS = [
  { n: 1, nome: 'Rodada 1', artigo: 'a rodada 1', limite: 3, fichas: 100 },
  { n: 2, nome: 'Rodada 2', artigo: 'a rodada 2', limite: 3, fichas: 100 },
  { n: 3, nome: 'Rodada 3', artigo: 'a rodada 3', limite: 3, fichas: 100 },
  { n: 4, nome: 'Oitavas', artigo: 'as oitavas', limite: 4, fichas: 105 },
  { n: 5, nome: 'Quartas', artigo: 'as quartas', limite: 5, fichas: 110 },
  { n: 6, nome: 'Semifinais', artigo: 'as semifinais', limite: 6, fichas: 115 },
  { n: 7, nome: 'Final e 3º lugar', artigo: 'a final', limite: 6, fichas: 115 },
]

export const SCOUTS = {
  jogou: { nome: 'Entrou em campo', pontos: 2 },
  gol: { nome: 'Gol', pontos: 8 },
  assistencia: { nome: 'Assistência', pontos: 5 },
  semSofrer: { nome: 'Jogo sem sofrer gol', pontos: 5, posicoes: ['GK', 'DF'] },
  penaltiDefendido: { nome: 'Pênalti defendido', pontos: 7, posicoes: ['GK'] },
  amarelo: { nome: 'Cartão amarelo', pontos: -1 },
  vermelho: { nome: 'Cartão vermelho', pontos: -3 },
}

export const timeVazio = () => ({ GK: [], DF: [], MF: [], FW: [] })
export const idsDoTime = (time) => POSICOES.flatMap((p) => time[p])

export function custo(time, porId) {
  return idsDoTime(time).reduce((s, id) => s + (porId[id]?.preco ?? 0), 0)
}

const contaSelecao = (time, porId, selecao) =>
  idsDoTime(time).filter((id) => porId[id].selecao === selecao).length

// Devolve o motivo que impede a escalação, ou null quando ela é possível.
// `piso` é o menor preço de cada posição: garante que sempre sobrem fichas para fechar o time.
export function motivoBloqueio(jogadora, { time, formacao, porId, limite, fichas = ORCAMENTO, piso = {} }) {
  if (idsDoTime(time).includes(jogadora.id)) return 'Já está no seu time'
  if (time[jogadora.pos].length >= FORMACOES[formacao][jogadora.pos]) return 'Posição completa'
  if (contaSelecao(time, porId, jogadora.selecao) >= limite) return `Limite de ${limite} por seleção`
  const saldo = fichas - custo(time, porId) - jogadora.preco
  if (saldo < 0) return 'Faltam fichas'
  const reserva = POSICOES.reduce((s, p) => s + (FORMACOES[formacao][p] - time[p].length - (p === jogadora.pos ? 1 : 0)) * (piso[p] ?? 0), 0)
  if (saldo < reserva) return 'Sobrariam poucas fichas para as outras vagas'
  return null
}

export const pisoDe = (jogadoras) => Object.fromEntries(POSICOES.map((p) =>
  [p, jogadoras.filter((j) => j.pos === p).map((j) => j.preco).sort((a, b) => a - b)[4] ?? 3]))

export function mudarFormacao(time, nova, porId) {
  const saida = timeVazio()
  for (const p of POSICOES) {
    const vagas = FORMACOES[nova][p]
    const ficam = [...time[p]].sort((a, b) => porId[b].preco - porId[a].preco).slice(0, vagas)
    saida[p] = time[p].filter((id) => ficam.includes(id))
  }
  return saida
}

export function problemas({ time, formacao, capita, porId, limite, fichas = ORCAMENTO }) {
  const ids = idsDoTime(time)
  const lista = []
  if (POSICOES.some((p) => time[p].length !== FORMACOES[formacao][p])) lista.push('Complete as 11 posições')
  if (custo(time, porId) > fichas) lista.push(`O time passou das ${fichas} fichas`)
  const selecoes = [...new Set(ids.map((id) => porId[id].selecao))]
  if (selecoes.some((s) => contaSelecao(time, porId, s) > limite)) lista.push(`Use no máximo ${limite} jogadoras por seleção`)
  if (!ids.includes(capita)) lista.push('Escolha a capitã')
  return lista
}

export function pontosDe(scouts, pos) {
  return Object.entries(scouts ?? {}).reduce((s, [k, n]) => {
    const regra = SCOUTS[k]
    if (regra.posicoes && !regra.posicoes.includes(pos)) return s
    return s + regra.pontos * n
  }, 0)
}

export function pontuarTime({ ids, capita, porId, scouts }) {
  return ids.reduce((s, id) => s + pontosDe(scouts[id], porId[id].pos) * (id === capita ? 2 : 1), 0)
}

// Gerador pseudoaleatório com semente: a mesma semente sempre produz o mesmo resultado.
export function sorteador(semente) {
  let a = 2166136261
  for (const c of String(semente)) a = Math.imul(a ^ c.charCodeAt(0), 16777619)
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function escolherPorPeso(itens, peso, rnd) {
  const pesos = itens.map(peso)
  let r = rnd() * pesos.reduce((a, b) => a + b, 0)
  for (let i = 0; i < itens.length; i++) if ((r -= pesos[i]) <= 0) return itens[i]
  return itens[itens.length - 1]
}

// Preenche as vagas abertas respeitando orçamento e limite, sem tirar quem já foi escolhida.
export function completarTime({ time, formacao, jogadoras, porId, limite, fichas = ORCAMENTO, semente }) {
  const minimo = {}
  for (const p of POSICOES) minimo[p] = Math.min(...jogadoras.filter((j) => j.pos === p).map((j) => j.preco))
  for (let tentativa = 0; tentativa < 40; tentativa++) {
    const rnd = sorteador(`${semente}:${tentativa}`)
    // Se não couber só com titulares, abre para o elenco inteiro.
    const candidatas = tentativa < 25 ? jogadoras.filter((j) => j.titular) : jogadoras
    const novo = Object.fromEntries(POSICOES.map((p) => [p, [...time[p]]]))
    const vagas = POSICOES.flatMap((p) => Array(FORMACOES[formacao][p] - novo[p].length).fill(p))
      .map((p) => [rnd(), p]).sort((a, b) => a[0] - b[0]).map((x) => x[1])
    let resto = fichas - custo(novo, porId)
    let ok = true
    while (vagas.length) {
      const pos = vagas.pop()
      const reserva = vagas.reduce((s, p) => s + minimo[p], 0)
      const media = resto / (vagas.length + 1)
      const cabem = candidatas.filter((j) => j.pos === pos && !novo[pos].includes(j.id) &&
        j.preco <= resto - reserva && contaSelecao(novo, porId, j.selecao) < limite)
      if (!cabem.length) { ok = false; break }
      // Quem tem foto costuma ser mais conhecida, então aparece mais nas sugestões.
      const j = escolherPorPeso(cabem, (x) => (x.foto == null ? 1 : 3) * Math.exp(-Math.abs(x.preco - media - 1) / 1.6 - x.ordem / 12), rnd)
      novo[pos].push(j.id)
      resto -= j.preco
    }
    if (ok) return novo
  }
  return null
}

// Quando as escaladas são caras demais para fechar o time, troca a mais cara e tenta de novo.
export function completarTrocando(dados) {
  let time = dados.time
  const sairam = []
  for (;;) {
    const novo = completarTime({ ...dados, time })
    if (novo) return { time: novo, sairam: sairam.filter((id) => !idsDoTime(novo).includes(id)) }
    const cara = idsDoTime(time).sort((a, b) => dados.porId[b].preco - dados.porId[a].preco)[0]
    if (!cara) return null
    sairam.push(cara)
    time = Object.fromEntries(POSICOES.map((p) => [p, time[p].filter((id) => id !== cara)]))
  }
}

export function melhorCapita(ids, porId) {
  const ordem = { FW: 1.2, MF: 1.05, DF: 0.9, GK: 0.7 }
  return [...ids].sort((a, b) => porId[b].preco * ordem[porId[b].pos] - porId[a].preco * ordem[porId[a].pos])[0]
}

// Média das notas das escaladas: é o overall do time.
export function overallDoTime(ids, porId) {
  return ids.length ? Math.round(ids.reduce((s, id) => s + porId[id].ovr, 0) / ids.length) : 0
}
