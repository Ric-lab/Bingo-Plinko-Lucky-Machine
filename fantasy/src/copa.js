import { simularRodada } from './simulacao.js'

// Uma Copa inteira a partir de uma semente: grupos, classificação e mata-mata na chave oficial.
// Não depende de tela: recebe os dados e calcula cada rodada só quando alguém pede.

const saldo = (l) => l.pro - l.contra

function tabela(times, jogos, placares) {
  const linhas = Object.fromEntries(times.map((t) => [t, { selecao: t, pontos: 0, jogos: 0, v: 0, e: 0, d: 0, pro: 0, contra: 0 }]))
  for (const j of jogos) {
    const p = placares[j.id]
    if (!p || !linhas[j.casa] || !linhas[j.fora]) continue
    for (const [t, a, b] of [[j.casa, p[0], p[1]], [j.fora, p[1], p[0]]]) {
      const l = linhas[t]
      l.jogos++; l.pro += a; l.contra += b
      if (a > b) { l.v++; l.pontos += 3 } else if (a === b) { l.e++; l.pontos++ } else l.d++
    }
  }
  return Object.values(linhas)
}

function separar(linhas, criterios) {
  for (const c of criterios) {
    const valores = [...new Set(linhas.map(c))].sort((a, b) => b - a)
    if (valores.length > 1) return valores.map((v) => linhas.filter((l) => c(l) === v))
  }
  return [linhas]
}

// Critérios do regulamento de 2027: confronto direto, saldo, gols, disciplina e ranking da FIFA.
export function classificarGrupo({ times, jogos, placares, disciplina = {}, ranking = {} }) {
  const geral = tabela(times, jogos, placares)
  const criterios = [saldo, (l) => l.pro, (l) => disciplina[l.selecao] ?? 0, (l) => -(ranking[l.selecao] ?? 200)]
  const desempatarGeral = (empatadas) => {
    const blocos = separar(empatadas, criterios)
    return blocos.length > 1 ? blocos.flatMap(desempatarGeral) : empatadas
  }
  const desempatar = (empatadas) => {
    if (empatadas.length < 2) return empatadas
    const ids = empatadas.map((l) => l.selecao)
    const direto = Object.fromEntries(tabela(ids, jogos, placares).map((l) => [l.selecao, l]))
    const blocos = separar(empatadas, [(l) => direto[l.selecao].pontos, (l) => saldo(direto[l.selecao]), (l) => direto[l.selecao].pro])
    if (blocos.length > 1) return blocos.flatMap(desempatar)
    return desempatarGeral(empatadas)
  }
  return separar(geral, [(l) => l.pontos]).flatMap(desempatar)
}

export function criarCopa({ semente, jogos, mata, jogadoras, selecoes }) {
  const forca = Object.fromEntries(Object.entries(selecoes).map(([k, s]) => [k, s.forca]))
  const ranking = Object.fromEntries(Object.entries(selecoes).map(([k, s]) => [k, s.ranking]))
  const selecaoDe = Object.fromEntries(jogadoras.map((j) => [j.id, j.selecao]))
  const guarda = {}
  const memo = (k, fn) => (guarda[k] ??= fn())
  const letras = [...new Set(jogos.map((j) => j.grupo))].sort()

  const jogosDa = (n) => memo(`j${n}`, () => (n <= 3
    ? jogos.filter((j) => j.rodada === n)
    : mata.filter((m) => m.rodada === n).map((m) => ({ ...m, casa: resolver(m.a), fora: resolver(m.b) })))
    .sort((a, b) => a.inicio.localeCompare(b.inicio)))
  const resultado = (n) => memo(`r${n}`, () => simularRodada({ jogos: jogosDa(n), jogadoras, forca, semente: `${semente}-${n}` }))

  // Tabela dos grupos contando só as rodadas até `ate`.
  const grupos = (ate) => memo(`g${ate}`, () => {
    const placares = {}
    const disciplina = {}
    for (let n = 1; n <= Math.min(ate, 3); n++) {
      const r = resultado(n)
      Object.assign(placares, r.placares)
      for (const e of r.eventos) {
        const perda = { amarelo: 1, vermelho: 4 }[e.scout]
        if (perda) disciplina[selecaoDe[e.jogadora]] = (disciplina[selecaoDe[e.jogadora]] ?? 0) - perda
      }
    }
    return letras.map((letra) => {
      const js = jogos.filter((j) => j.grupo === letra)
      const times = [...new Set(js.flatMap((j) => [j.casa, j.fora]))]
      return { letra, linhas: classificarGrupo({ times, jogos: js, placares, disciplina, ranking }) }
    })
  })

  const desfecho = (id) => {
    const n = mata.find((m) => m.id === id).rodada
    const j = jogosDa(n).find((x) => x.id === id)
    const { placares, desempates } = resultado(n)
    const p = placares[id][0] === placares[id][1] ? desempates[id] : placares[id]
    return p[0] > p[1] ? { vencedora: j.casa, perdedora: j.fora } : { vencedora: j.fora, perdedora: j.casa }
  }

  // '1A' = primeira do grupo A; 'V49' = vencedora do jogo 49; 'P61' = perdedora do jogo 61.
  function resolver(ref) {
    if (/^\d/.test(ref)) return grupos(3).find((g) => g.letra === ref[1]).linhas[ref[0] - 1].selecao
    const d = desfecho(`M${ref.slice(1)}`)
    return ref[0] === 'V' ? d.vencedora : d.perdedora
  }

  return {
    jogosDa, resultado, grupos, desfecho,
    selecoesDa: (n) => memo(`s${n}`, () => new Set(jogosDa(n).flatMap((j) => [j.casa, j.fora]))),
    jogadorasDa(n) { return memo(`p${n}`, () => jogadoras.filter((j) => this.selecoesDa(n).has(j.selecao))) },
  }
}
