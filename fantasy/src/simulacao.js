import { escolherPorPeso, sorteador } from './regras.js'

// Simulação para a demonstração. Em produção, este módulo dá lugar ao provedor de dados
// (ou ao painel manual), desde que devolva o mesmo formato: { placares, desempates, eventos, scouts }.

const ESCALA = { GK: 1, DF: 4, MF: 3, FW: 3 }
const PESO_GOL = { GK: 0, DF: 0.6, MF: 1.6, FW: 4 }
const PESO_ASSISTENCIA = { GK: 0.05, DF: 1, MF: 2.6, FW: 2 }

function gols(media, rnd) {
  const L = Math.exp(-media)
  let k = 0
  let p = rnd()
  while (p > L) { k++; p *= rnd() }
  return Math.min(k, 7)
}

function penaltis(f, rnd) {
  const chance = f.map((x, i) => 0.74 + (x - f[1 - i]) * 0.008)
  const p = [0, 0]
  for (let i = 0; i < 5; i++) {
    for (const l of [0, 1]) {
      const restam = [5 - i - (l ? 1 : 0), 5 - i]
      if (p[0] > p[1] + restam[1] || p[1] > p[0] + restam[0]) return p
      if (rnd() < chance[l]) p[l]++
    }
  }
  while (p[0] === p[1]) { const c = [0, 1].map((l) => rnd() < chance[l]); if (c[0] !== c[1]) p[c[0] ? 0 : 1]++; else if (c[0]) { p[0]++; p[1]++ } }
  return p
}

function escalar(selecao, jogadoras, rnd) {
  const onze = []
  for (const [pos, n] of Object.entries(ESCALA)) {
    const opcoes = jogadoras.filter((j) => j.selecao === selecao && j.pos === pos)
    for (let i = 0; i < n && opcoes.length; i++) {
      const j = pos === 'GK' ? opcoes.sort((a, b) => a.ordem - b.ordem)[0] : escolherPorPeso(opcoes, (x) => (x.titular ? 12 : 1) * Math.exp(-x.ordem / 10), rnd)
      opcoes.splice(opcoes.indexOf(j), 1)
      onze.push(j)
    }
  }
  return onze
}

export function simularRodada({ jogos, jogadoras, forca, semente }) {
  const placares = {}
  const desempates = {}
  const eventos = []
  const scouts = {}
  const marca = (id, scout) => {
    scouts[id] ??= {}
    scouts[id][scout] = (scouts[id][scout] ?? 0) + 1
  }

  for (const jogo of jogos) {
    const rnd = sorteador(`${semente}:${jogo.id}`)
    const lados = [jogo.casa, jogo.fora]
    const f = lados.map((s) => forca[s] ?? 4)
    const onze = lados.map((s) => escalar(s, jogadoras, rnd))
    const placar = f.map((x, i) => gols(Math.max(0.25, 1.3 + (x - f[1 - i]) * 0.24), rnd))
    placares[jogo.id] = placar
    const lanca = (minuto, scout, j, extra) => {
      marca(j.id, scout)
      eventos.push({ jogo: jogo.id, inicio: jogo.inicio, minuto, scout, jogadora: j.id, ...extra })
    }

    // No mata-mata, empate vai para os pênaltis (a simulação pula a prorrogação).
    if (jogo.rodada > 3 && placar[0] === placar[1]) desempates[jogo.id] = penaltis(f, rnd)

    lados.forEach((selecao, i) => {
      onze[i].forEach((j) => lanca(0, 'jogou', j))
      for (let g = 0; g < placar[i]; g++) {
        const minuto = 2 + Math.floor(rnd() * 88)
        if (!onze[i].length) { eventos.push({ jogo: jogo.id, inicio: jogo.inicio, minuto, scout: 'gol', selecao }); continue }
        const autora = escolherPorPeso(onze[i], (j) => PESO_GOL[j.pos] * Math.exp(-j.ordem / 9), rnd)
        lanca(minuto, 'gol', autora, { selecao })
        if (rnd() < 0.72) {
          const outras = onze[i].filter((j) => j !== autora)
          lanca(minuto, 'assistencia', escolherPorPeso(outras, (j) => PESO_ASSISTENCIA[j.pos] * Math.exp(-j.ordem / 12), rnd))
        }
      }
      onze[i].forEach((j) => { if (rnd() < 0.09) lanca(15 + Math.floor(rnd() * 75), 'amarelo', j) })
      if (onze[i].length && rnd() < 0.05) lanca(10 + Math.floor(rnd() * 80), 'penaltiDefendido', onze[i].find((j) => j.pos === 'GK'))
      if (onze[i].length && rnd() < 0.03) lanca(40 + Math.floor(rnd() * 50), 'vermelho', escolherPorPeso(onze[i], (j) => (j.pos === 'GK' ? 0.2 : 1), rnd))
      if (placar[1 - i] === 0) onze[i].filter((j) => j.pos === 'GK' || j.pos === 'DF').forEach((j) => lanca(90, 'semSofrer', j))
    })
  }
  eventos.sort((a, b) => a.inicio.localeCompare(b.inicio) || a.jogo.localeCompare(b.jogo) || a.minuto - b.minuto)
  return { placares, desempates, eventos, scouts }
}
