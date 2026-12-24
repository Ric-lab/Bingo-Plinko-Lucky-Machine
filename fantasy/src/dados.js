import base from './data/copa.json'

export const { selecoes, jogos, estadios, creditos } = base
export const jogadoras = base.jogadoras
export const porId = Object.fromEntries(jogadoras.map((j) => [j.id, j]))
export const forca = Object.fromEntries(Object.entries(selecoes).map(([k, s]) => [k, s.forca]))
export const jogosDaRodada = (n) => jogos.filter((j) => j.rodada === n)

export const nomeSelecao = (codigo) => selecoes[codigo].nome
export const fichas = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
export const pontos = (n) => `${n} ${Math.abs(n) === 1 ? 'ponto' : 'pontos'}`

const fuso = { timeZone: 'America/Sao_Paulo' }
export const dia = (iso) => new Date(iso).toLocaleDateString('pt-BR', { ...fuso, weekday: 'long', day: 'numeric', month: 'long' })
export const hora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { ...fuso, hour: '2-digit', minute: '2-digit' })
