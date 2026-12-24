import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import {
  FORMACOES, ORCAMENTO, POSICOES, RODADAS, completarTime, custo, idsDoTime, melhorCapita, motivoBloqueio,
  mudarFormacao, pontosDe, pontuarTime, problemas, timeVazio,
} from '../src/regras.js'
import { simularRodada } from '../src/simulacao.js'

const raiz = new URL('..', import.meta.url)
const { jogadoras, jogos, selecoes, estadios } = JSON.parse(readFileSync(new URL('src/data/copa.json', raiz)))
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

test('completar gera sempre um time válido, em qualquer formação e rodada', () => {
  for (const formacao of Object.keys(FORMACOES)) for (const { limite } of RODADAS) for (let i = 0; i < 25; i++) {
    const time = completarTime({ time: timeVazio(), formacao, jogadoras, porId, limite, semente: `${i}` })
    const capita = melhorCapita(idsDoTime(time), porId)
    assert.deepEqual(problemas({ time, formacao, capita, porId, limite }), [])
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
})

test('pontuação: capitã em dobro e scouts restritos por posição', () => {
  assert.equal(pontosDe({ jogou: 1, gol: 2, assistencia: 1, amarelo: 1 }, 'FW'), 22)
  assert.equal(pontosDe({ jogou: 1, semSofrer: 1 }, 'DF'), 7)
  assert.equal(pontosDe({ jogou: 1, semSofrer: 1, penaltiDefendido: 1 }, 'MF'), 2)
  const m = { a: { pos: 'FW' }, b: { pos: 'GK' } }
  assert.equal(pontuarTime({ ids: ['a', 'b'], capita: 'a', porId: m, scouts: { a: { jogou: 1, gol: 1 } } }), 20)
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
