import { useEffect, useMemo, useRef, useState } from 'react'
import { nomeSelecao, pontos, porId } from '../dados.js'
import { POSICOES, RODADAS, SCOUTS, idsDoTime, pontosDe, pontuarTime } from '../regras.js'
import { copaDe, lugarNaLiga } from '../liga.js'
import { Bandeira, Foto, Nota, Partida } from '../pecas.jsx'

const frase = { gol: 'fez gol', assistencia: 'deu assistência', semSofrer: 'não sofreu gol', amarelo: 'levou amarelo', vermelho: 'foi expulsa', penaltiDefendido: 'pegou pênalti' }
const FIM = 90
const TICO = 230 // milissegundos por minuto de jogo: uma rodada leva uns 20 segundos

export default function Rodada({ estado, setEstado, ir, abrir, recomecar }) {
  const { semente, rodada, historico, confirmado, time, capita } = estado
  const copa = copaDe(semente)
  const feita = historico.find((h) => h.rodada === rodada)
  const ids = feita?.ids ?? idsDoTime(time)
  const cap = feita?.capita ?? capita
  const [minuto, setMinuto] = useState(null)
  const [rapido, setRapido] = useState(false)
  const topo = useRef(null)
  const jogos = copa.jogosDa(rodada)
  const { eventos, placares, desempates, scouts } = copa.resultado(rodada)
  const rodando = minuto !== null && !feita
  const ate = feita ? FIM : minuto ?? -1

  // Todos os jogos correm no mesmo relógio, para a rodada caber em segundos.
  const lances = useMemo(() => eventos.filter((e) => e.scout !== 'jogou' && (e.scout === 'gol' || ids.includes(e.jogadora)))
    .sort((a, b) => a.minuto - b.minuto), [eventos, ids.join()]) // eslint-disable-line react-hooks/exhaustive-deps

  const encerrar = () => {
    const total = pontuarTime({ ids, capita: cap, porId, scouts })
    setMinuto(null)
    setEstado((e) => (e.historico.some((h) => h.rodada === rodada) ? e
      : { ...e, historico: [...e.historico, { rodada, ids, capita: cap, pontos: total }] }))
    topo.current?.scrollIntoView({ block: 'start' })
  }
  useEffect(() => {
    if (!rodando) return
    const t = setTimeout(() => (minuto >= FIM ? encerrar() : setMinuto(minuto + 1)), minuto >= FIM ? 900 : rapido ? TICO / 4 : TICO)
    return () => clearTimeout(t)
  })

  const simular = () => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? encerrar() : setMinuto(0))
  const proxima = () => {
    const vivas = copa.selecoesDa(rodada + 1)
    const fica = (id) => vivas.has(porId[id].selecao)
    setEstado((e) => ({
      ...e, rodada: rodada + 1, confirmado: false,
      time: Object.fromEntries(POSICOES.map((p) => [p, e.time[p].filter(fica)])),
      capita: e.capita && fica(e.capita) ? e.capita : null,
      eliminadas: idsDoTime(e.time).filter((id) => !fica(id)),
    }))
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

  const vistos = eventos.filter((e) => e.minuto <= ate)
  const parciais = {}
  for (const e of vistos) if (ids.includes(e.jogadora)) { parciais[e.jogadora] ??= {}; parciais[e.jogadora][e.scout] = (parciais[e.jogadora][e.scout] ?? 0) + 1 }
  const placarAgora = (j) => [j.casa, j.fora].map((s) => vistos.filter((e) => e.jogo === j.id && e.scout === 'gol' && e.selecao === s).length)
  const total = pontuarTime({ ids, capita: cap, porId, scouts: parciais })
  const vale = (e) => SCOUTS[e.scout].pontos * (e.jogadora === cap ? 2 : 1)
  const narrados = lances.filter((e) => e.minuto <= ate).reverse()
  const meusNoJogo = (j) => ids.filter((id) => [j.casa, j.fora].includes(porId[id].selecao)).length
  const info = RODADAS[rodada - 1]
  const lugar = feita && lugarNaLiga(semente, [feita])
  const fim = feita && rodada === RODADAS.length
  const final = fim && copa.desfecho('M64')
  const geral = fim && lugarNaLiga(semente, historico)

  return (
    <div className="rodada" ref={topo}>
      {fim && (
        <section className="taca">
          <Bandeira codigo={final.vencedora} tamanho={84} />
          <h1>{nomeSelecao(final.vencedora)}: campeãs do mundo</h1>
          <p>{geral === 1 ? 'E você venceu a Liga da Várzea' : `Você terminou a Liga da Várzea em ${geral}º lugar`}, com {historico.reduce((s, h) => s + h.pontos, 0)} pontos em sete rodadas.</p>
          <p className="botoes"><button className="botao" onClick={recomecar}>Jogar outra Copa</button><a className="contorno" href="#copa">Ver a chave completa</a><a className="contorno" href="#liga">Ver a liga</a></p>
        </section>
      )}
      <section className="total">
        {fim ? <h2>{info.nome}</h2> : <h1>{info.nome}</h1>}
        {rodando && <p className="relogio"><b>{minuto}'</b><i><u style={{ width: `${(minuto / FIM) * 100}%` }} /></i></p>}
        <p className="numero"><b>{total}</b> pontos</p>
        {!feita && !rodando && <><p>Seu time está confirmado. São {jogos.length} jogos ao mesmo tempo, em cerca de 20 segundos.</p><button className="botao" onClick={simular}>Apitar o início</button><a className="contorno" href="#escalar">Mudar o time</a></>}
        {rodando && <p className="botoes"><button className="contorno" aria-pressed={rapido} onClick={() => setRapido(!rapido)}>{rapido ? 'Velocidade normal' : 'Acelerar'}</button><button className="contorno" onClick={encerrar}>Pular para o resultado</button></p>}
        {feita && (
          <>
            <p>{lugar === 1 ? 'Você venceu a rodada na sua liga.' : `${lugar}º lugar da rodada na sua liga.`}</p>
            {!fim && <p className="botoes"><button className="botao" onClick={proxima}>Escalar para {RODADAS[rodada].artigo}</button><a className="contorno" href="#copa">Ver a Copa</a><a className="contorno" href="#liga">Ver a liga</a></p>}
          </>
        )}
      </section>
      <div className="miolo colunas">
        <section>
          <h2>{feita ? 'Placares' : 'Jogos da rodada'}</h2>
          <div className="placares">
            {jogos.map((j) => (
              <div key={j.id} className={meusNoJogo(j) ? 'com-minhas' : ''}>
                <Partida jogo={j} placar={feita ? placares[j.id] : rodando ? placarAgora(j) : undefined} desempate={feita ? desempates[j.id] : undefined} tamanho={24} />
                {meusNoJogo(j) > 0 && <small>{meusNoJogo(j)} do seu time</small>}
              </div>
            ))}
          </div>
        </section>
        <section>
          <h2>Seu time</h2>
          <ul className="lista">
            {ids.map((id) => {
              const j = porId[id]
              const p = pontosDe(parciais[id], j.pos) * (id === cap ? 2 : 1)
              const detalhe = Object.entries(parciais[id] ?? {}).filter(([k]) => k !== 'jogou').map(([k, n]) => `${n > 1 ? `${n}× ` : ''}${SCOUTS[k].nome.toLowerCase()}`).join(', ').replace(/^./, (c) => c.toUpperCase())
              return (
                <li key={id}>
                  <button className="abre-carta" onClick={() => abrir(id)} aria-label={`Abrir a carta de ${j.nome}`}>
                    <Nota valor={j.ovr} />
                    <Foto jogadora={j} tamanho={44} />
                    <span className="quem"><b>{j.nome}{id === cap && <i className="cap">capitã</i>}</b><span>{detalhe || (feita || rodando ? (parciais[id] ? 'Em campo' : 'Ficou no banco') : nomeSelecao(j.selecao))}</span></span>
                  </button>
                  <strong className={p < 0 ? 'neg' : ''}>{p}</strong>
                </li>
              )
            })}
          </ul>
          <h2>Lances</h2>
          {narrados.length === 0 && <p className="nada">Gols de todos os jogos e lances das suas jogadoras aparecem aqui.</p>}
          <ol className="lances">
            {narrados.map((e, i) => {
              const minha = ids.includes(e.jogadora)
              return (
                <li key={narrados.length - i} className={minha ? 'minha' : ''}>
                  <small>{e.minuto}'</small>
                  <span>{e.jogadora ? <><Bandeira codigo={porId[e.jogadora].selecao} tamanho={16} /> <b>{porId[e.jogadora].nome}</b> {frase[e.scout]}</> : <>Gol: <b>{nomeSelecao(e.selecao)}</b></>}</span>
                  {minha && <strong className={vale(e) < 0 ? 'neg' : ''}>{vale(e) > 0 ? '+' : ''}{vale(e)}</strong>}
                </li>
              )
            })}
          </ol>
        </section>
      </div>
      <p className="so-leitor" role="status">{feita ? `Rodada encerrada com ${pontos(total)}` : rodando ? 'Rodada em andamento' : ''}</p>
    </div>
  )
}
