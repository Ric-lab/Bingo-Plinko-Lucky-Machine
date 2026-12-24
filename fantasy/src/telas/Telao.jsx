import { useState } from 'react'
import { nomeSelecao, porId } from '../dados.js'
import { RODADAS } from '../regras.js'
import { capitasDaGalera, onzeDaRodada } from '../liga.js'
import { Foto } from '../pecas.jsx'

const pct = (n) => `${Math.round(n * 100)}%`

export default function Telao({ estado, ir }) {
  const [quadro, setQuadro] = useState('capitas')
  const { semente } = estado
  const jogadas = estado.historico.length
  const rodada = Math.max(1, jogadas)
  const capitas = capitasDaGalera(semente, estado.rodada)
  const [craque, ...demais] = [...onzeDaRodada(semente, rodada)].sort((a, b) => b.pontos - a.pontos)
  return (
    <main className="telao-pagina">
      <div className="telao" style={{ backgroundImage: 'url(./estadios/maracana.webp)' }}>
        {quadro === 'capitas' ? (
          <section>
            <h1>Quem a galera pôs de capitã</h1>
            <ol className="capitas">
              {capitas.map((c) => (
                <li key={c.id}>
                  <Foto jogadora={porId[c.id]} tamanho={72} />
                  <p><b>{porId[c.id].nome}</b><i style={{ width: `${(c.parte / capitas[0].parte) * 100}%` }} /></p>
                  <strong>{pct(c.parte)}</strong>
                </li>
              ))}
            </ol>
          </section>
        ) : (
          <section>
            <h1>{rodada === 7 ? 'O onze da decisão' : rodada > 3 ? `O onze das ${RODADAS[rodada - 1].nome.toLowerCase()}` : `O onze da rodada ${rodada}`}</h1>
            <div className="onze">
              <div className="craque"><Foto jogadora={porId[craque.id]} tamanho={190} /><b>{porId[craque.id].nome}</b><span>{nomeSelecao(porId[craque.id].selecao)}</span><strong>{craque.pontos} pontos</strong></div>
              <ul>{demais.map((d) => <li key={d.id}><Foto jogadora={porId[d.id]} tamanho={68} /><b>{porId[d.id].curto}</b><span>{d.pontos}</span></li>)}</ul>
            </div>
          </section>
        )}
        <p className="selo"><b>Escalada</b> dados simulados</p>
      </div>
      <div className="controles">
        <div className="abas" role="group" aria-label="Quadro">
          <button aria-pressed={quadro === 'capitas'} onClick={() => setQuadro('capitas')}>Capitãs</button>
          <button disabled={!jogadas} aria-pressed={quadro === 'onze'} onClick={() => setQuadro('onze')}>Onze da rodada</button>
        </div>
        <button className="contorno" onClick={() => ir('inicio')}>Voltar ao jogo</button>
      </div>
      <p className="rodape-telao">Quadros em 16:9 para entrar na transmissão. As porcentagens são inventadas para a demonstração.{!jogadas && ' O onze aparece depois da primeira rodada.'}</p>
    </main>
  )
}
