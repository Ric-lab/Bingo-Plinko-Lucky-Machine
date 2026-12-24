import { useEffect, useMemo, useState } from 'react'
import { fichas, nomeSelecao, porId, selecoes } from '../dados.js'
import {
  FORMACOES, NOME_POSICAO, PLURAL_POSICAO, POSICOES, RODADAS, SETOR, completarTrocando, custo, idsDoTime,
  melhorCapita, motivoBloqueio, mudarFormacao, overallDoTime, pisoDe, problemas, timeVazio,
} from '../regras.js'
import { copaDe } from '../liga.js'
import { Bandeira, Foto, Nota, Varal } from '../pecas.jsx'

const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const PAGINA = 40
const novaSemente = () => String(Math.random())

export default function Escalar({ estado, setEstado, ir, abrir }) {
  const { time, formacao, capita, rodada, historico, semente, eliminadas } = estado
  const { limite, fichas: orcamento } = RODADAS[rodada - 1]
  const copa = copaDe(semente)
  const jogadoras = copa.jogadorasDa(rodada)
  const piso = useMemo(() => pisoDe(jogadoras), [jogadoras])
  const regra = { formacao, porId, limite, fichas: orcamento, piso }
  const jogada = historico.some((h) => h.rodada === rodada)
  const [pos, setPos] = useState('GK')
  const [busca, setBusca] = useState('')
  const [selecao, setSelecao] = useState('')
  const [quantas, setQuantas] = useState(PAGINA)
  const [folha, setFolha] = useState(false) // no celular, a lista abre por cima do campo
  const [aviso, setAviso] = useState('')
  useEffect(() => {
    if (!folha) return
    const esc = (e) => e.key === 'Escape' && !document.querySelector('dialog[open]') && setFolha(false)
    window.addEventListener('keydown', esc)
    document.body.classList.add('com-folha')
    return () => { window.removeEventListener('keydown', esc); document.body.classList.remove('com-folha') }
  }, [folha])

  const ids = idsDoTime(time)
  const saldo = orcamento - custo(time, porId)
  const faltas = problemas({ time, capita, ...regra })
  const adversaria = useMemo(() => Object.fromEntries(copa.jogosDa(rodada).flatMap((j) => [[j.casa, j.fora], [j.fora, j.casa]])), [copa, rodada])

  const lista = useMemo(() => {
    const alvo = semAcento(busca.trim())
    return jogadoras
      .filter((j) => (alvo ? semAcento(`${j.nome} ${j.clube}`).includes(alvo) : j.pos === pos) && (!selecao || j.selecao === selecao))
      .sort((a, b) => b.ovr - a.ovr || a.ordem - b.ordem)
  }, [jogadoras, pos, busca, selecao])

  const muda = (parte) => setEstado((e) => ({ ...e, confirmado: false, ...parte }))
  const abrirVaga = (p) => {
    setPos(p); setBusca(''); setQuantas(PAGINA); setFolha(true)
  }
  const adicionar = (j) => {
    const primeira = !ids.length
    const novo = { ...time, [j.pos]: [...time[j.pos], j.id] }
    muda({ time: novo, ...(primeira && !capita ? { capita: j.id } : {}) })
    setAviso(primeira ? `${j.nome} entrou e é a capitã, por enquanto` : `${j.nome} entrou no time`)
    if (novo[j.pos].length === FORMACOES[formacao][j.pos]) {
      setFolha(false)
      const proxima = POSICOES.find((p) => novo[p].length < FORMACOES[formacao][p])
      if (proxima) setPos(proxima)
    }
  }
  const tirar = (j) => {
    muda({ time: { ...time, [j.pos]: time[j.pos].filter((id) => id !== j.id) }, capita: capita === j.id ? null : capita })
    setPos(j.pos); setAviso(`${j.nome} saiu do time`)
  }
  const completar = () => {
    const { time: novo, sairam } = completarTrocando({ time, jogadoras, ...regra, semente: novaSemente() })
    const todas = idsDoTime(novo)
    muda({ time: novo, capita: todas.includes(capita) ? capita : melhorCapita(todas, porId) })
    setAviso(sairam.length ? `Time completo. Para caber nas fichas, saiu ${sairam.map((id) => porId[id].curto).join(' e ')}.` : 'Time completo. Confira a capitã e confirme.')
  }
  const trocarFormacao = (nova) => {
    const novo = mudarFormacao(time, nova, porId)
    const sairam = ids.length - idsDoTime(novo).length
    muda({ formacao: nova, time: novo, capita: idsDoTime(novo).includes(capita) ? capita : null })
    setAviso(sairam ? `${sairam} ${sairam === 1 ? 'jogadora saiu' : 'jogadoras saíram'} na mudança para ${nova}` : '')
  }

  const abrirCarta = (j) => {
    if (ids.includes(j.id)) {
      return abrir(j.id, [
        { texto: capita === j.id ? 'É a capitã' : 'Tornar capitã', principal: true, desligado: capita === j.id, fazer: () => { muda({ capita: j.id }); setAviso(`${j.nome} é a capitã`) } },
        { texto: 'Tirar do time', fazer: () => tirar(j) },
      ])
    }
    const motivo = motivoBloqueio(j, { time, ...regra })
    return abrir(j.id, [{ texto: motivo ?? 'Escalar', principal: true, desligado: !!motivo, fazer: () => adicionar(j) }])
  }

  if (jogada) {
    return (
      <section className="miolo vazio">
        <h1>{rodada === RODADAS.length ? 'A Copa terminou' : 'Esta rodada já foi jogada'}</h1>
        <p>{rodada === RODADAS.length ? 'Veja quem levou a taça e como ficou a sua liga.' : 'Veja quanto seu time fez e abra a próxima.'}</p>
        <a className="botao" href="#rodada">Ver a rodada</a>
      </section>
    )
  }

  // Quem cabe no time vem primeiro; as bloqueadas ficam no fim, com o motivo.
  const linhas = lista.map((j) => ({ j, motivo: ids.includes(j.id) ? null : motivoBloqueio(j, { time, ...regra }) }))
    .sort((a, b) => !!a.motivo - !!b.motivo)
  const cheia = !busca && time[pos].length >= FORMACOES[formacao][pos]
  return (
    <div className="escalar">
      <section className="rua" aria-label="Seu time">
        <div className="rua-topo">
          <h1>{RODADAS[rodada - 1].nome}</h1>
          {ids.length > 0 && <button className="limpar" onClick={() => { muda({ time: timeVazio(), capita: null }); setAviso('') }}>Limpar</button>}
          <label>Formação
            <select id="formacao" value={formacao} onChange={(e) => trocarFormacao(e.target.value)}>
              {Object.keys(FORMACOES).map((f) => <option key={f}>{f}</option>)}
            </select>
          </label>
        </div>
        {eliminadas.length > 0 && ids.length < 11 && (
          <p className="recado">{eliminadas.length === 1 ? 'Eliminada com a seleção: ' : 'Eliminadas com suas seleções: '}{eliminadas.map((id) => porId[id].curto).join(', ')}. Escolha quem entra no lugar.</p>
        )}
        {ids.length === 0
          ? <p className="recado"><b>Toque em um +</b> no campo para escolher a jogadora daquela posição, ou deixe o jogo montar um time para você.</p>
          : <p className="resumo-time"><Nota valor={overallDoTime(ids, porId)} /> overall do time</p>}
        <Varal cheias={ids.length} />
        <div className="campo">
          <svg className="linhas" viewBox="0 0 300 400" preserveAspectRatio="none" aria-hidden="true">
            <defs><filter id="tinta"><feTurbulence type="fractalNoise" baseFrequency=".04 .05" numOctaves="3" seed="4" /><feDisplacementMap in="SourceGraphic" scale="5" /></filter></defs>
            <g filter="url(#tinta)" fill="none" stroke="#fff" strokeWidth="3.5" vectorEffect="non-scaling-stroke">
              <path d="M10 10H290V390H10ZM10 200H290M80 390V325H220V390M115 390V362H185V390M80 10V75H220V10M115 10V38H185V10" />
              <ellipse cx="150" cy="200" rx="42" ry="38" /><path d="M118 325Q150 296 182 325M118 75Q150 104 182 75" />
            </g>
          </svg>
          {[...POSICOES].reverse().map((p) => (
            <div className="linha" key={p}>
              {Array.from({ length: FORMACOES[formacao][p] }, (_, i) => {
                const j = porId[time[p][i]]
                if (!j) {
                  return (
                    <button key={i} className={`vaga ${pos === p && !busca ? 'ativa' : ''}`} onClick={() => abrirVaga(p)} aria-label={`Escolher ${NOME_POSICAO[p].toLowerCase()}`}>
                      <span>+</span><small>{SETOR[p]}</small>
                    </button>
                  )
                }
                return (
                  <button key={j.id} className="figurinha" onClick={() => abrirCarta(j)}
                    aria-label={`Abrir a carta de ${j.nome}, ${nomeSelecao(j.selecao)}, overall ${j.ovr}${capita === j.id ? ', capitã' : ''}`}>
                    <Foto jogadora={j} tamanho={54} />
                    <Nota valor={j.ovr} />
                    <Bandeira codigo={j.selecao} tamanho={18} />
                    {capita === j.id && <span className="bracadeira">C</span>}
                    <small>{j.curto}</small>
                  </button>
                )
              })}
            </div>
          ))}
        </div>
      </section>

      <section className={`mercado ${folha ? 'folha' : ''}`} aria-label="Jogadoras disponíveis">
        <div className="folha-topo"><b>Faltam {11 - ids.length}, com {fichas(saldo)} fichas</b><button className="contorno pequeno" onClick={() => setFolha(false)}>Voltar ao campo</button></div>
        <div className="abas" role="group" aria-label="Posição">
          {POSICOES.map((p) => (
            <button key={p} aria-pressed={pos === p && !busca} onClick={() => { setPos(p); setBusca(''); setQuantas(PAGINA) }}>
              {SETOR[p]}<small>{time[p].length}/{FORMACOES[formacao][p]}</small>
            </button>
          ))}
        </div>
        <div className="filtros">
          <input id="busca" type="search" placeholder="Buscar jogadora ou clube" aria-label="Buscar jogadora ou clube" value={busca} onChange={(e) => { setBusca(e.target.value); setQuantas(PAGINA) }} />
          <select id="selecao" aria-label="Seleção" value={selecao} onChange={(e) => { setSelecao(e.target.value); setQuantas(PAGINA) }}>
            <option value="">Todas as seleções</option>
            {Object.entries(selecoes).filter(([c, s]) => s.bandeira && copa.selecoesDa(rodada).has(c)).sort((a, b) => a[1].nome.localeCompare(b[1].nome, 'pt-BR')).map(([c, s]) => <option key={c} value={c}>{s.nome}</option>)}
          </select>
        </div>
        {cheia && <p className="cheia-aviso">{PLURAL_POSICAO[pos]} completas. Toque em uma no campo para trocar.</p>}
        <ul className="lista">
          {linhas.slice(0, quantas).map(({ j, motivo }) => {
            const dentro = ids.includes(j.id)
            return (
              <li key={j.id} className={dentro ? 'dentro' : motivo ? 'bloqueada' : ''}>
                <button className="abre-carta" onClick={() => abrirCarta(j)} aria-label={`Abrir a carta de ${j.nome}, overall ${j.ovr}`}>
                  <Nota valor={j.ovr} />
                  <Foto jogadora={j} tamanho={48} />
                  <span className="quem">
                    <b>{j.nome}</b>
                    <span><Bandeira codigo={j.selecao} tamanho={15} /> {nomeSelecao(j.selecao)} contra {nomeSelecao(adversaria[j.selecao])}</span>
                    {!j.titular && !motivo && <em className="reserva">Costuma ser reserva</em>}
                    {motivo && !(cheia && motivo === 'Posição completa') && <em>{motivo}</em>}
                  </span>
                </button>
                <strong>{fichas(j.preco)}</strong>
                {dentro
                  ? <button className="mais tirar" onClick={() => tirar(j)} aria-label={`Tirar ${j.nome}`}>−</button>
                  : <button className="mais" disabled={!!motivo} onClick={() => adicionar(j)} aria-label={`Escalar ${j.nome}`}>+</button>}
              </li>
            )
          })}
        </ul>
        {lista.length === 0 && <p className="nada">Nenhuma jogadora encontrada. Tente outro nome ou limpe o filtro de seleção.</p>}
        {lista.length > quantas && <button className="contorno" onClick={() => setQuantas(quantas + PAGINA)}>Mostrar mais</button>}
      </section>

      <div className="barra">
        <p className={saldo < 0 ? 'neg' : ''}><b>{fichas(saldo)}</b> fichas livres{ids.length < 11 && <small>{fichas(Math.round((saldo / (11 - ids.length)) * 2) / 2)} por vaga</small>}</p>
        <p className="aviso" role="status">{aviso || (faltas[0] ?? 'Time pronto')}</p>
        {ids.length < 11
          ? <button className="botao pequeno" onClick={completar}>{ids.length ? 'Completar por mim' : 'Montar por mim'}</button>
          : <button className="botao pequeno" disabled={faltas.length > 0} onClick={() => { muda({ confirmado: true }); ir('rodada') }}>Confirmar time</button>}
      </div>
    </div>
  )
}
