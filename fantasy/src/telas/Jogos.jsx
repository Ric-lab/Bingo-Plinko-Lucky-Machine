import { useState } from 'react'
import { dia, estadios, hora, jogosDaRodada } from '../dados.js'
import { RODADAS } from '../regras.js'
import { Partida } from '../pecas.jsx'

export default function Jogos({ estado }) {
  const [n, setN] = useState(estado.rodada)
  const jogos = jogosDaRodada(n)
  const dias = Object.groupBy ? Object.groupBy(jogos, (j) => dia(j.inicio)) : jogos.reduce((m, j) => { (m[dia(j.inicio)] ??= []).push(j); return m }, {})
  return (
    <div className="miolo jogos">
      <h1>Jogos da fase de grupos</h1>
      <div className="abas" role="group" aria-label="Rodada">
        {RODADAS.slice(0, 3).map((r) => <button key={r.n} aria-pressed={n === r.n} onClick={() => setN(r.n)}>{r.nome}</button>)}
      </div>
      <p>O time desta rodada fecha {dia(jogos[0].inicio)}, às {hora(jogos[0].inicio)} (horário de Brasília).</p>
      {Object.entries(dias).map(([d, js]) => (
        <section key={d}>
          <h2>{d}</h2>
          <div className="grade">
            {js.map((j) => (
              <article key={j.id}>
                <div className="estadio" style={{ backgroundImage: `url(./estadios/${j.estadio}.webp)` }}><b>{hora(j.inicio)}</b></div>
                <Partida jogo={j} />
                <p>{estadios[j.estadio].nome}, {estadios[j.estadio].cidade}</p>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
