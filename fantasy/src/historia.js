// Monta a história em português a partir dos fatos da ficha. Só diz o que existe nos dados.
const mes = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

export function idade(nasc, hoje = new Date()) {
  const [a, m, d] = nasc.split('-').map(Number)
  return hoje.getFullYear() - a - (hoje.getMonth() + 1 < m || (hoje.getMonth() + 1 === m && hoje.getDate() < d) ? 1 : 0)
}

export function historiaDe(j, h, hoje) {
  const textos = []
  if (h.destaque) textos.push(h.destaque)
  const frases = []
  if (h.nasc) {
    const [a, m, d] = h.nasc.split('-').map(Number)
    frases.push(`${j.curto} nasceu em ${d === 1 ? '1º' : d} de ${mes[m - 1]} de ${a}${h.local ? `, em ${h.local},` : ''} e tem ${idade(h.nasc, hoje)} anos${h.alt ? ` e ${h.alt} m de altura` : ''}.`)
  } else if (h.jovem) frases.push('É uma das mais jovens da lista: ainda não completou 18 anos.')
  if (h.jogos) frases.push(`Pela seleção, soma ${h.jogos} ${h.jogos === 1 ? 'jogo' : 'jogos'}${h.gols ? ` e ${h.gols} ${h.gols === 1 ? 'gol' : 'gols'}` : ''}.`)
  const clubes = [...new Set((h.clubes ?? []).map((c) => c[1].replace(' (empréstimo)', '')))]
  if (clubes.length > 1) frases.push(`Já defendeu ${clubes.length} clubes. O primeiro foi ${clubes[0]}.`)
  if (frases.length) textos.push(frases.join(' '))
  if (!textos.length) textos.push(`Ainda há pouca informação pública reunida sobre ${j.curto}. Ela joga por ${j.clube || 'um clube não informado'}.`)
  return textos
}
