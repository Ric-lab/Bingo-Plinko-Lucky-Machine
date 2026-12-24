import { useEffect, useMemo, useRef, useState } from 'react'
import { jogosDaRodada, nomeSelecao, pontos, porId } from '../dados.js'
import { RODADAS, SCOUTS, idsDoTime, pontosDe, pontuarTime } from '../regras.js'
import { classificacao, resultado } from '../liga.js'
import { Foto, Partida } from '../pecas.jsx'

const ULTIMA = 3 // a demonstração cobre a fase de grupos
const frase = { gol: 'fez gol', assistencia: 'deu assistência', semSofrer: 'não sofreu gol', amarelo: 'levou amarelo', vermelho: 'foi expulsa', penaltiDefendido: 'pegou pênalti' }

export default function Rodada({ estado, setEstado, ir }) {
  const { rodada, historico, confirmado, time, capita } = estado
  const feita = historico.find((h) => h.rodada === rodada)
  const ids = feita?.ids ?? idsDoTime(time)
  const cap = feita?.capita ?? capita
  const [passo, setPasso] = useState(null)
  const relogio = useRef(null)
  const { eventos, placares, scouts } = resultado(rodada)

  // Só o que envolve o time entra na narração; o restante aparece nos placares.
  const meus = useMemo(() => eventos.filter((e) => ids.includes(e.jogadora)), [eventos, ids.join()]) // eslint-disable-line react-hooks/exhaustive-deps
  const lances = meus.filter((e) => e.scout !== 'jogou')
  const rodando = passo !== null && passo < meus.length

  const encerrar = () => {
    clearInterval(relogio.current)
    setPasso(null)
    const total = pontuarTime({ ids, capita: cap, porId, scouts })
    setEstado((e) => (e.historico.some((h) => h.rodada === rodada) ? e
      : { ...e, historico: [...e.historico, { rodada, ids, capita: cap, pontos: total }] }))
  }
  useEffect(() => () => clearInterval(relogio.current), [])
  useEffect(() => { if (passo !== null && passo >= meus.length) encerrar() })  

  const simular = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return encerrar()
    setPasso(0)
    relogio.current = setInterval(() => setPasso((p) => p + 1), 600)
  }
  const proxima = () => {
    setEstado((e) => ({ ...e, rodada: e.rodada + 1, confirmado: false }))
    ir('escalar')
  }

  if (!confirmado && !feita) {
    return (
      <section className="miolo vazio">
        <h1>Confirme seu time primeiro</h1>
        <p>Quando os 11 nomes e a capitã estiverem definidos, a rodada aparece aqui.</p>
        <a className="botao" href="#escalar">Ir para a escalação</a>
      </section>
    )
  }

  const vistos = feita ? meus : passo === null ? [] : meus.slice(0, passo)
  const parciais = {}
  for (const e of vistos) { parciais[e.jogadora] ??= {}; parciais[e.jogadora][e.scout] = (parciais[e.jogadora][e.scout] ?? 0) + 1 }
  const total = pontuarTime({ ids, capita: cap, porId, scouts: parciais })
  const posicao = feita && classificacao([feita]).findIndex((l) => l.voce) + 1
  const vale = (e) => SCOUTS[e.scout].pontos * (e.jogadora === cap ? 2 : 1)
  const conta = lances.filter((e) => vistos.includes(e))

  return (
    <div className="rodada">
      <section className="total">
        <h1>{RODADAS[rodada - 1].nome}</h1>
        <p className="numero" aria-live={rodando ? 'off' : 'polite'}><b>{total}</b> pontos</p>
        {!feita && !rodando && <><p>Seu time está confirmado. A simulação usa os confrontos reais, com resultados inventados.</p><button className="botao" onClick={simular}>Simular a rodada</button><a className="contorno" href="#escalar">Mudar o time</a></>}
        {rodando && <button className="contorno" onClick={encerrar}>Pular para o resultado</button>}
        {feita && (
          <>
            <p>{posicao === 1 ? 'Você venceu a rodada na sua liga.' : `${posicao}º lugar da rodada na sua liga.`}</p>
            {rodada < ULTIMA
              ? <button className="botao" onClick={proxima}>Escalar para a rodada {rodada + 1}</button>
              : <p>A demonstração termina na fase de grupos.</p>}
            <a className="contorno" href="#liga">Ver a liga</a>
          </>
        )}
      </section>
      <div className="miolo colunas">
        <section>
          <h2>Seu time</h2>
          <ul className="lista">
            {ids.map((id) => {
              const j = porId[id]
              const p = pontosDe(parciais[id], j.pos) * (id === cap ? 2 : 1)
              const detalhe = Object.entries(parciais[id] ?? {}).filter(([k]) => k !== 'jogou').map(([k, n]) => `${n > 1 ? `${n}× ` : ''}${SCOUTS[k].nome.toLowerCase()}`).join(', ').replace(/^./, (c) => c.toUpperCase())
              return (
                <li key={id}>
                  <Foto jogadora={j} tamanho={44} />
                  <p><b>{j.nome}{id === cap && <i className="cap">capitã</i>}</b><span>{detalhe || (feita ? (scouts[id] ? 'Jogou' : 'Não entrou em campo') : nomeSelecao(j.selecao))}</span></p>
                  <strong className={p < 0 ? 'neg' : ''}>{p}</strong>
                </li>
              )
            })}
          </ul>
        </section>
        <section>
          <h2>Lances que valeram</h2>
          {conta.length === 0 && <p className="nada">{feita ? 'Suas jogadoras não pontuaram além da presença.' : 'Gols, assistências e cartões das suas jogadoras aparecem aqui.'}</p>}
          <ol className="lances">
            {[...conta].reverse().map((e, i) => (
              <li key={conta.length - i}><strong className={vale(e) < 0 ? 'neg' : ''}>{vale(e) > 0 ? '+' : ''}{vale(e)}</strong><span><b>{porId[e.jogadora].nome}</b> {frase[e.scout]}</span><small>{e.minuto}'</small></li>
            ))}
          </ol>
          {feita && <><h2>Placares simulados</h2><div className="placares">{jogosDaRodada(rodada).map((j) => <Partida key={j.id} jogo={j} placar={placares[j.id]} />)}</div></>}
        </section>
      </div>
      <p className="so-leitor" role="status">{feita ? `Rodada encerrada com ${pontos(total)}` : ''}</p>
    </div>
  )
}
