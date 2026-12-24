import { nomeVaga, selecoes } from './dados.js'

export function Bandeira({ codigo, tamanho = 20 }) {
  const s = selecoes[codigo]
  if (!s.bandeira) return <span className="bandeira incerta" style={{ width: tamanho, height: tamanho }}>?</span>
  return <img className="bandeira" src={`./bandeiras/${s.bandeira}.svg`} alt="" width={tamanho} height={tamanho} />
}

// As fotos de cada seleção ficam numa única imagem, em grade de 5 colunas.
export function Foto({ jogadora: j, tamanho = 56 }) {
  const s = selecoes[j.selecao]
  if (j.foto == null) {
    return (
      <span className="foto sem" style={{ width: tamanho, height: tamanho, background: s.cor, color: s.tinta }} aria-hidden="true">
        <b style={{ fontSize: tamanho * 0.42 }}>{j.numero || j.nome[0]}</b>
      </span>
    )
  }
  const linhas = Math.ceil(s.fotos / 5)
  return (
    <span className="foto" aria-hidden="true" style={{
      width: tamanho, height: tamanho,
      backgroundImage: `url(./fotos/${j.selecao}.webp)`,
      backgroundSize: `500% ${linhas * 100}%`,
      backgroundPosition: `${(j.foto % 5) * 25}% ${linhas > 1 ? (Math.floor(j.foto / 5) * 100) / (linhas - 1) : 0}%`,
    }} />
  )
}

// Nota geral, em três faixas de cor.
export function Nota({ valor }) {
  return <span className={`nota ${valor >= 85 ? 'ouro' : valor >= 75 ? 'azulada' : ''}`} aria-label={`overall ${valor}`}>{valor}</span>
}

const CORES = ['#ffc91f', '#ffffff', '#0e9a56', '#ff5a4e']

// Varal: cada bandeirinha cheia é uma jogadora escalada.
export function Varal({ cheias }) {
  const n = 11
  const y = (x) => 6 + 26 * (1 - ((x - 220) / 220) ** 2)
  return (
    <svg className="varal" viewBox="0 0 440 74" role="img" aria-label={`${cheias} de 11 jogadoras escaladas`}>
      <path d="M0 6 Q220 58 440 6" fill="none" stroke="currentColor" strokeWidth="2" />
      {Array.from({ length: n }, (_, i) => {
        const x = 20 + i * 40
        const cheia = i < cheias
        return (
          <path key={i} className={cheia ? 'cheia' : ''} transform={`translate(${x - 14} ${y(x)}) rotate(${(i - 5) * -1.6})`}
            d="M0 0H28V34L14 24L0 34Z" fill={cheia ? CORES[i % 4] : 'transparent'}
            stroke="currentColor" strokeWidth={cheia ? 0 : 1.5} strokeDasharray={cheia ? '' : '4 3'} />
        )
      })}
    </svg>
  )
}

export function Partida({ jogo, placar, desempate, tamanho = 26 }) {
  const lado = (c, vaga) => (c
    ? <span className="lado"><Bandeira codigo={c} tamanho={tamanho} /><b>{selecoes[c].nome}</b></span>
    : <span className="lado vaga-chave"><b>{nomeVaga(vaga)}</b></span>)
  return (
    <div className="partida">
      {lado(jogo.casa, jogo.a)}
      <span className="placar">{placar ? `${placar[0]} × ${placar[1]}` : '×'}{desempate && <small>{desempate[0]} a {desempate[1]} nos pênaltis</small>}</span>
      {lado(jogo.fora, jogo.b)}
    </div>
  )
}
