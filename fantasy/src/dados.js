import base from './data/copa.json'

export const { selecoes, jogos, mata, estadios, creditos } = base
export const jogadoras = base.jogadoras
export const porId = Object.fromEntries(jogadoras.map((j) => [j.id, j]))
export const nomeSelecao = (codigo) => selecoes[codigo].nome
// Nome de quem joga ou, enquanto a vaga está aberta, de onde ela sai.
export const nomeVaga = (ref) => (/^\d/.test(ref) ? `${ref[0]}º do grupo ${ref[1]}` : `${ref[0] === 'V' ? 'Vencedora' : 'Perdedora'} do jogo ${ref.slice(1)}`)
export const fichas = (n) => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
export const pontos = (n) => `${n} ${Math.abs(n) === 1 ? 'ponto' : 'pontos'}`

const fuso = { timeZone: 'America/Sao_Paulo' }
export const dia = (iso) => new Date(iso).toLocaleDateString('pt-BR', { ...fuso, weekday: 'long', day: 'numeric', month: 'long' })
export const hora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { ...fuso, hour: '2-digit', minute: '2-digit' })
