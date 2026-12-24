import { useEffect, useRef, useState } from 'react'
import { fichas, nomeSelecao, pontos, porId, selecoes } from './dados.js'
import { NOME_POSICAO, SCOUTS } from './regras.js'
import { campanha } from './liga.js'
import { historiaDe } from './historia.js'
import { Bandeira, Foto } from './pecas.jsx'

let guardadas // as histórias só são baixadas quando alguém abre a primeira carta

export default function Ficha({ id, acoes = [], estado, fechar }) {
  const j = porId[id]
  const s = selecoes[j.selecao]
  const caixa = useRef(null)
  const [historias, setHistorias] = useState(guardadas)
  const [falhou, setFalhou] = useState(false)
  useEffect(() => { if (!caixa.current.open) caixa.current.showModal() }, [])
  useEffect(() => {
    if (guardadas) return
    import('./data/historias.json').then((m) => { guardadas = m.default; setHistorias(guardadas) }, () => setFalhou(true))
  }, [])
  const h = historias?.[id]
  const { scouts, pontos: feitos } = campanha(estado.semente, estado.historico, id)
  const resumo = Object.entries(scouts).filter(([k]) => k !== 'jogou').map(([k, n]) => `${n}× ${SCOUTS[k].nome.toLowerCase()}`).join(', ')

  return (
    <dialog ref={caixa} className="carta" aria-labelledby="carta-nome" onClose={fechar} onClick={(e) => e.target === caixa.current && caixa.current.close()}>
      <div className="carta-dentro">
        <header style={{ background: s.cor, color: s.tinta }}>
          <div className="carta-nota"><b>{j.ovr}</b><span>overall</span></div>
          <Foto jogadora={j} tamanho={128} />
          <button className="fechar" onClick={() => caixa.current.close()} aria-label="Fechar">×</button>
        </header>
        <div className="carta-corpo">
          <h2 id="carta-nome">{j.nome}</h2>
          <p className="carta-sub"><Bandeira codigo={j.selecao} tamanho={18} /> {nomeSelecao(j.selecao)}, {NOME_POSICAO[j.pos].toLowerCase()} · {j.clube}{!j.titular && ' · costuma ser reserva'}</p>
          {acoes.length > 0 && (
            <div className="carta-acoes">
              <span><b>{fichas(j.preco)}</b> fichas</span>
              {acoes.map((a) => (
                <button key={a.texto} className={a.principal ? 'botao pequeno' : 'contorno pequeno'} disabled={a.desligado} onClick={() => { a.fazer(); caixa.current.close() }}>{a.texto}</button>
              ))}
            </div>
          )}
          {scouts.jogou && <p className="na-copa"><b>Na sua Copa:</b> {scouts.jogou} {scouts.jogou === 1 ? 'jogo' : 'jogos'}, {pontos(feitos)}{resumo && ` (${resumo})`}</p>}
          {!h && <p className="nada">{falhou ? 'Não foi possível carregar a história. Feche e abra a carta de novo.' : 'Carregando a história…'}</p>}
          {h && (
            <>
              {h.atributos && (
                <ul className="atributos">
                  {h.atributos.map(([n, v]) => <li key={n}><span>{n}</span><i><u style={{ width: `${v}%` }} /></i><b>{v}</b></li>)}
                </ul>
              )}
              <h3>A história dela</h3>
              {historiaDe(j, h).map((t) => <p key={t}>{t}</p>)}
              {h.clubes && (
                <>
                  <h3>Por onde passou</h3>
                  <ol className="clubes">
                    {[...h.clubes].reverse().map(([anos, clube, jogos, gols], i) => (
                      <li key={i}><span>{anos}</span><b>{clube}</b><small>{jogos ? `${jogos} ${jogos === 1 ? 'jogo' : 'jogos'}${gols ? `, ${gols} ${gols === 1 ? 'gol' : 'gols'}` : ''}` : ''}</small></li>
                    ))}
                  </ol>
                </>
              )}
              <p className="fonte">
                {j.ea ? 'Overall e atributos: EA SPORTS FC 27.' : 'Ela não aparece no EA SPORTS FC 27 com esta seleção. O overall é uma estimativa do Escalada, por jogos, gols e ranking da FIFA.'}
                {h.wiki && <> História: <a href={`https://en.wikipedia.org/wiki/${encodeURIComponent(h.wiki.replaceAll(' ', '_'))}`} target="_blank" rel="noreferrer">Wikipédia</a>, CC BY-SA. Números de clube são só de liga.</>}
              </p>
            </>
          )}
        </div>
      </div>
    </dialog>
  )
}
