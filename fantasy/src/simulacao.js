import { escolherPorPeso, sorteador } from './regras.js'

// Simulação para a demonstração. Em produção, este módulo dá lugar ao provedor de dados
// (ou ao painel manual), desde que devolva o mesmo formato: { placares, eventos, scouts }.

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
      if (placar[1 - i] === 0) onze[i].filter((j) => j.pos === 'GK' || j.pos === 'DF').forEach((j) => lanca(90, 'semSofrer', j))
    })
  }
  eventos.sort((a, b) => a.inicio.localeCompare(b.inicio) || a.jogo.localeCompare(b.jogo) || a.minuto - b.minuto)
  return { placares, eventos, scouts }
}
