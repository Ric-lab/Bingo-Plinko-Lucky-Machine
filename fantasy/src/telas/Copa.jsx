import { useState } from 'react'
import { dia, estadios, hora, mata, nomeSelecao } from '../dados.js'
import { RODADAS } from '../regras.js'
import { copaDe } from '../liga.js'
import { Bandeira, Partida } from '../pecas.jsx'

// Ordem da chave oficial, de cima para baixo, para cada confronto ficar ao lado do seguinte.
const CHAVE = [
  ['Oitavas', ['M49', 'M50', 'M53', 'M54', 'M51', 'M52', 'M55', 'M56']],
  ['Quartas', ['M57', 'M58', 'M59', 'M60']],
  ['Semifinais', ['M61', 'M62']],
  ['Decisão', ['M64', 'M63']],
]
const curta = (iso) => new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit' })

export default function Copa({ estado }) {
  const feitas = estado.historico.length
  const copa = copaDe(estado.semente)
  const [aba, setAba] = useState(feitas >= 3 ? 'mata' : 'grupos')
  const [n, setN] = useState(estado.rodada)
  // Os confrontos do mata-mata só aparecem quando a fase anterior termina, para não entregar o resultado.
  const jogosDa = (r) => (r <= 3 || feitas >= r - 1 ? copa.jogosDa(r) : mata.filter((m) => m.rodada === r).sort((a, b) => a.inicio.localeCompare(b.inicio)))
  const placares = (r) => (feitas >= r ? copa.resultado(r) : { placares: {}, desempates: {} })
  const jogo = (id) => { const r = mata.find((m) => m.id === id).rodada; return jogosDa(r).find((j) => j.id === id) }
  const jogos = jogosDa(n)
  const dias = jogos.reduce((m, j) => { (m[dia(j.inicio)] ??= []).push(j); return m }, {})
  const campea = feitas === 7 && copa.desfecho('M64').vencedora

  return (
    <div className="miolo copa">
      <h1>{campea ? `${nomeSelecao(campea)}: campeãs do mundo` : 'A sua Copa'}</h1>
      <p>{feitas ? 'Resultados simulados das rodadas que você já jogou.' : 'Grupos, chave e datas oficiais. Os resultados aparecem conforme você joga.'}</p>
      <div className="abas" role="group" aria-label="Visão">
        {[['grupos', 'Grupos'], ['mata', 'Mata-mata'], ['jogos', 'Jogos']].map(([k, t]) => <button key={k} aria-pressed={aba === k} onClick={() => setAba(k)}>{t}</button>)}
      </div>

      {aba === 'grupos' && (
        <div className="grupos">
          {copa.grupos(feitas).map((g) => (
            <table key={g.letra}>
              <caption>Grupo {g.letra}</caption>
              <thead><tr><th scope="col">Seleção</th><th scope="col">P</th><th scope="col">J</th><th scope="col">SG</th></tr></thead>
              <tbody>
                {g.linhas.map((l, i) => (
                  <tr key={l.selecao} className={feitas >= 3 ? (i < 2 ? 'passou' : 'caiu') : ''}>
                    <th scope="row"><Bandeira codigo={l.selecao} tamanho={22} /> {nomeSelecao(l.selecao)}{feitas >= 3 && i < 2 && <span className="so-leitor">, classificada</span>}</th>
                    <td>{l.pontos}</td><td>{l.jogos}</td><td>{l.pro - l.contra > 0 ? '+' : ''}{l.pro - l.contra}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ))}
        </div>
      )}

      {aba === 'mata' && (
        <div className="chave" tabIndex={0} role="region" aria-label="Chave do mata-mata">
          {CHAVE.map(([nome, ids]) => (
            <section key={nome}>
              <h2>{nome}</h2>
              <div>
                {ids.map((id) => {
                  const j = jogo(id)
                  const r = placares(j.rodada)
                  const p = r.placares[id]
                  const venceu = p && copa.desfecho(id).vencedora
                  return (
                    <article key={id} className={id === 'M64' ? 'final' : ''}>
                      <small>{id === 'M64' ? 'Final, ' : id === 'M63' ? '3º lugar, ' : ''}{curta(j.inicio)}, {estadios[j.estadio].cidade}</small>
                      {[[j.casa, j.a, 0], [j.fora, j.b, 1]].map(([c, vaga, i]) => (
                        <p key={i} className={venceu ? (venceu === c ? 'venceu' : 'caiu') : ''}>
                          {c ? <><Bandeira codigo={c} tamanho={20} /><b>{nomeSelecao(c)}</b></> : <span>{vagaCurta(vaga)}</span>}
                          {p && <strong>{p[i]}{r.desempates[id] && <i>({r.desempates[id][i]})</i>}</strong>}
                        </p>
                      ))}
                    </article>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {aba === 'jogos' && (
        <>
          <div className="abas" role="group" aria-label="Rodada">
            {RODADAS.map((r) => <button key={r.n} ref={(el) => { if (el && n === r.n) el.parentElement.scrollLeft = el.offsetLeft - el.parentElement.offsetLeft - 60 }} aria-pressed={n === r.n} onClick={() => setN(r.n)}>{r.nome}</button>)}
          </div>
          {Object.entries(dias).map(([d, js]) => (
            <section key={d}>
              <h2>{d}</h2>
              <div className="grade">
                {js.map((j) => (
                  <article key={j.id}>
                    <div className="estadio" style={{ backgroundImage: `url(./estadios/${j.estadio}.webp)` }}><b>{hora(j.inicio)}</b></div>
                    <Partida jogo={j} placar={placares(n).placares[j.id]} desempate={placares(n).desempates[j.id]} />
                    <p>{estadios[j.estadio].nome}, {estadios[j.estadio].cidade}</p>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </>
      )}
    </div>
  )
}

function vagaCurta(ref) {
  return /^\d/.test(ref) ? `${ref[0]}º do grupo ${ref[1]}` : `${ref[0] === 'V' ? 'Vence' : 'Perde'} jogo ${ref.slice(1)}`
}
