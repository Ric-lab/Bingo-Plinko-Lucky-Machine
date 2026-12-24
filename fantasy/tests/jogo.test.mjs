import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import {
  FORMACOES, ORCAMENTO, POSICOES, RODADAS, completarTime, custo, idsDoTime, melhorCapita, completarTrocando, motivoBloqueio,
  mudarFormacao, pisoDe, pontosDe, pontuarTime, problemas, timeVazio,
} from '../src/regras.js'
import { simularRodada } from '../src/simulacao.js'
import { classificarGrupo, criarCopa } from '../src/copa.js'

const raiz = new URL('..', import.meta.url)
const { jogadoras, jogos, mata, selecoes, estadios } = JSON.parse(readFileSync(new URL('src/data/copa.json', raiz)))
const historias = JSON.parse(readFileSync(new URL('src/data/historias.json', raiz)))
const porId = Object.fromEntries(jogadoras.map((j) => [j.id, j]))
const forca = Object.fromEntries(Object.entries(selecoes).map(([k, s]) => [k, s.forca]))
const simular = (n, semente = 'x') => simularRodada({ jogos: jogos.filter((j) => j.rodada === n), jogadoras, forca, semente })

test('dados: 48 jogos, cada seleção joga uma vez por rodada, imagens existem', () => {
  assert.equal(jogos.length, 48)
  for (const n of [1, 2, 3]) {
    const times = jogos.filter((j) => j.rodada === n).flatMap((j) => [j.casa, j.fora])
    assert.equal(new Set(times).size, 32)
  }
  assert.equal(Object.keys(porId).length, jogadoras.length)
  for (const j of jogadoras) assert.ok(POSICOES.includes(j.pos) && j.preco > 0 && j.nome, j.id)
  for (const [c, s] of Object.entries(selecoes)) {
    if (s.bandeira) assert.ok(existsSync(new URL(`public/bandeiras/${s.bandeira}.svg`, raiz)))
    if (s.fotos) assert.ok(existsSync(new URL(`public/fotos/${c}.webp`, raiz)))
  }
  for (const e of Object.keys(estadios)) assert.ok(existsSync(new URL(`public/estadios/${e}.webp`, raiz)), e)
})

test('completar gera sempre um time válido, em qualquer formação, na fase de grupos', () => {
  for (const formacao of Object.keys(FORMACOES)) for (const { limite, fichas, n } of RODADAS.slice(0, 3)) for (let i = 0; i < 25; i++) {
    const time = completarTime({ time: timeVazio(), formacao, jogadoras, porId, limite, fichas, semente: `${n}${i}` })
    const capita = melhorCapita(idsDoTime(time), porId)
    assert.deepEqual(problemas({ time, formacao, capita, porId, limite, fichas }), [])
    assert.ok(custo(time, porId) > 80, 'usa bem o orçamento')
  }
})

test('completar mantém quem já foi escolhida', () => {
  const cara = [...jogadoras].sort((a, b) => b.preco - a.preco)[0]
  const time = { ...timeVazio(), [cara.pos]: [cara.id] }
  assert.ok(idsDoTime(completarTime({ time, formacao: '4-3-3', jogadoras, porId, limite: 3, semente: 'k' })).includes(cara.id))
})

test('as 11 mais caras não cabem no orçamento', () => {
  const soma = Object.entries(FORMACOES['4-3-3']).reduce((s, [p, n]) =>
    s + jogadoras.filter((j) => j.pos === p).map((j) => j.preco).sort((a, b) => b - a).slice(0, n).reduce((a, b) => a + b), 0)
  assert.ok(soma > ORCAMENTO * 1.15, String(soma))
})

test('bloqueios: repetida, posição cheia, limite por seleção e fichas', () => {
  const fake = (id, pos, selecao, preco) => ({ id, pos, selecao, preco })
  const l = [fake('a', 'GK', 'X', 5), fake('b', 'GK', 'Y', 5), fake('c', 'DF', 'X', 5), fake('d', 'DF', 'X', 5), fake('e', 'FW', 'X', 5), fake('f', 'FW', 'Z', 99)]
  const m = Object.fromEntries(l.map((j) => [j.id, j]))
  const ctx = { time: { GK: ['a'], DF: ['c', 'd'], MF: [], FW: [] }, formacao: '4-3-3', porId: m, limite: 3 }
  assert.match(motivoBloqueio(m.a, ctx), /Já está/)
  assert.match(motivoBloqueio(m.b, ctx), /Posição/)
  assert.match(motivoBloqueio(m.f, ctx), /fichas/)
  assert.match(motivoBloqueio(m.e, { ...ctx, limite: 2 }), /Limite de 2/)
  assert.equal(motivoBloqueio(m.e, { ...ctx, limite: 4 }), null)
  assert.match(motivoBloqueio(m.e, { ...ctx, limite: 4, piso: { DF: 12, MF: 12, FW: 12 } }), /outras vagas/)
})

test('pontuação: capitã em dobro e scouts restritos por posição', () => {
  assert.equal(pontosDe({ jogou: 1, gol: 2, assistencia: 1, amarelo: 1 }, 'FW'), 22)
  assert.equal(pontosDe({ jogou: 1, semSofrer: 1 }, 'DF'), 7)
  assert.equal(pontosDe({ jogou: 1, semSofrer: 1, penaltiDefendido: 1 }, 'MF'), 2)
  const m = { a: { pos: 'FW' }, b: { pos: 'GK' } }
  assert.equal(pontuarTime({ ids: ['a', 'b'], capita: 'a', porId: m, scouts: { a: { jogou: 1, gol: 1 } } }), 20)
})

test('escalar à mão, escolhendo sempre a mais cara permitida, nunca trava', () => {
  for (const formacao of Object.keys(FORMACOES)) {
    const time = timeVazio()
    const piso = pisoDe(jogadoras)
    for (const p of ['FW', 'MF', 'DF', 'GK']) for (let i = 0; i < FORMACOES[formacao][p]; i++) {
      const j = jogadoras.filter((x) => x.pos === p && !motivoBloqueio(x, { time, formacao, porId, limite: 3, piso })).sort((a, b) => b.preco - a.preco)[0]
      assert.ok(j, `${formacao}: travou em ${p}`)
      time[p].push(j.id)
    }
    assert.ok(custo(time, porId) <= ORCAMENTO)
  }
})

test('mudar formação corta a mais barata da posição', () => {
  const m = { a: { preco: 9 }, b: { preco: 3 }, c: { preco: 7 }, d: { preco: 5 } }
  assert.deepEqual(mudarFormacao({ GK: [], DF: ['a', 'b', 'c', 'd'], MF: [], FW: [] }, '3-4-3', m).DF, ['a', 'c', 'd'])
})

test('simulação é determinística e coerente com os placares', () => {
  for (const n of [1, 2, 3]) {
    const r = simular(n)
    assert.deepEqual(r, simular(n))
    const golsPlacar = Object.values(r.placares).flat().reduce((a, b) => a + b, 0)
    assert.equal(r.eventos.filter((e) => e.scout === 'gol').length, golsPlacar)
    for (const j of jogos.filter((x) => x.rodada === n)) {
      const presentes = r.eventos.filter((e) => e.jogo === j.id && e.scout === 'jogou')
      for (const lado of [j.casa, j.fora]) if (selecoes[lado].bandeira) assert.equal(presentes.filter((e) => porId[e.jogadora].selecao === lado).length, 11, lado)
    }
  }
})

const copa = (semente) => criarCopa({ semente, jogos, mata, jogadoras, selecoes })

test('Copa inteira: 32, 16, 8, 4 e 4 seleções, sem repetir, até sair a campeã', () => {
  const campeas = {}
  for (let i = 0; i < 60; i++) {
    const c = copa(`s${i}`)
    const vivas = [1, 2, 3, 4, 5, 6, 7].map((n) => c.selecoesDa(n))
    assert.deepEqual(vivas.map((v) => v.size), [32, 32, 32, 16, 8, 4, 4])
    for (const n of [4, 5, 6, 7]) for (const s of vivas[n - 1]) assert.ok(vivas[n - 2].has(s))
    for (const n of [4, 5, 6, 7]) for (const j of c.jogosDa(n)) {
      const r = c.resultado(n)
      const [a, b] = r.placares[j.id]
      assert.equal(!!r.desempates[j.id], a === b)
      if (a === b) assert.notEqual(...r.desempates[j.id])
    }
    const { vencedora } = c.desfecho('M64')
    campeas[vencedora] = (campeas[vencedora] ?? 0) + 1
  }
  assert.ok(Object.keys(campeas).length >= 4, `variedade de campeãs: ${JSON.stringify(campeas)}`)
})

test('em toda fase dá para montar um time válido com quem continua na Copa', () => {
  for (let i = 0; i < 12; i++) for (const { n, limite, fichas } of RODADAS) for (const formacao of Object.keys(FORMACOES)) {
    const c = copa(`t${i}`)
    const time = completarTime({ time: timeVazio(), formacao, jogadoras: c.jogadorasDa(n), porId, limite, fichas, semente: `${i}` })
    assert.ok(time, `sem time: copa ${i}, fase ${n}, ${formacao}`)
    assert.deepEqual(problemas({ time, formacao, capita: idsDoTime(time)[0], porId, limite, fichas }), [])
    assert.ok(idsDoTime(time).every((id) => c.selecoesDa(n).has(porId[id].selecao)))
  }
})

test('jogar a Copa toda mantendo as sobreviventes sempre permite fechar o time', () => {
  for (let i = 0; i < 25; i++) {
    const c = copa(`u${i}`)
    let time = timeVazio()
    for (const { n, limite, fichas } of RODADAS) {
      const vivas = c.selecoesDa(n)
      time = Object.fromEntries(POSICOES.map((p) => [p, time[p].filter((id) => vivas.has(porId[id].selecao))]))
      const r = completarTrocando({ time, formacao: '4-3-3', jogadoras: c.jogadorasDa(n), porId, limite, fichas, semente: `${i}${n}` })
      time = r.time
      assert.deepEqual(problemas({ time, formacao: '4-3-3', capita: idsDoTime(time)[0], porId, limite, fichas }), [])
    }
  }
})

test('grupo: confronto direto vem antes do saldo de gols', () => {
  const j = (id, casa, fora) => ({ id, casa, fora })
  const js = [j('1', 'A', 'B'), j('2', 'C', 'D'), j('3', 'A', 'C'), j('4', 'B', 'D'), j('5', 'D', 'A'), j('6', 'B', 'C')]
  // A e B terminam com 6 pontos; B tem saldo muito maior, mas perdeu para A.
  const placares = { 1: [1, 0], 2: [1, 0], 3: [1, 0], 4: [7, 0], 5: [1, 0], 6: [5, 0] }
  const linhas = classificarGrupo({ times: ['A', 'B', 'C', 'D'], jogos: js, placares })
  assert.deepEqual(linhas.map((l) => l.selecao).slice(0, 2), ['A', 'B'])
  assert.deepEqual(linhas.map((l) => l.pontos), [6, 6, 3, 3])
})

test('fichas das jogadoras: nota coerente, história para todas e nada de dados pessoais de menores', () => {
  for (const j of jogadoras) {
    assert.ok(j.ovr >= 45 && j.ovr <= 95, j.id)
    const h = historias[j.id]
    assert.ok(h, j.id)
    assert.equal(!!h.atributos, !!j.ea)
    if (h.nasc) assert.ok(h.nasc <= '2008-12-24', j.id)
    else assert.ok(!h.local, j.id)
  }
  assert.equal(porId['ESP-alexia-putellas'].ovr, 91)
  const caras = [...jogadoras].sort((a, b) => b.ovr - a.ovr)
  for (let i = 1; i < caras.length; i++) assert.ok(caras[i - 1].preco >= caras[i].preco, 'nota maior nunca custa menos')
})
