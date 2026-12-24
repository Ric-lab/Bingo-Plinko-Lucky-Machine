import { useMemo, useRef, useState } from 'react'
import { fichas, jogadoras, jogosDaRodada, nomeSelecao, porId, selecoes } from '../dados.js'
import {
  FORMACOES, NOME_POSICAO, ORCAMENTO, PLURAL_POSICAO, POSICOES, RODADAS, completarTime, custo, idsDoTime,
  melhorCapita, motivoBloqueio, mudarFormacao, problemas, timeVazio,
} from '../regras.js'
import { Bandeira, Foto, Varal } from '../pecas.jsx'

const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
const PAGINA = 40

export default function Escalar({ estado, setEstado, ir }) {
  const { time, formacao, capita, rodada, historico } = estado
  const limite = RODADAS[rodada - 1].limite
  const jogada = historico.some((h) => h.rodada === rodada)
  const [pos, setPos] = useState('GK')
  const [busca, setBusca] = useState('')
  const [selecao, setSelecao] = useState('')
  const [quantas, setQuantas] = useState(PAGINA)
  const [aberta, setAberta] = useState(null)
  const [aviso, setAviso] = useState('')
  const mercado = useRef(null)

  const ids = idsDoTime(time)
  const saldo = ORCAMENTO - custo(time, porId)
  const faltas = problemas({ time, formacao, capita, porId, limite })
  const adversaria = useMemo(() => Object.fromEntries(jogosDaRodada(rodada).flatMap((j) => [[j.casa, j.fora], [j.fora, j.casa]])), [rodada])

  const lista = useMemo(() => {
    const alvo = semAcento(busca.trim())
    return jogadoras
      .filter((j) => (alvo ? semAcento(`${j.nome} ${j.clube}`).includes(alvo) : j.pos === pos) && (!selecao || j.selecao === selecao))
      .sort((a, b) => b.preco - a.preco || a.ordem - b.ordem)
  }, [pos, busca, selecao])

  const muda = (parte) => setEstado((e) => ({ ...e, confirmado: false, ...parte }))
  const abrirVaga = (p) => {
    setPos(p); setBusca(''); setQuantas(PAGINA); setAberta(null)
    if (window.innerWidth < 900) mercado.current.scrollIntoView({ behavior: 'smooth' })
  }
  const adicionar = (j) => {
    const novo = { ...time, [j.pos]: [...time[j.pos], j.id] }
    muda({ time: novo })
    setAviso(`${j.nome} entrou no time`)
    if (novo[j.pos].length === FORMACOES[formacao][j.pos]) {
      const proxima = POSICOES.find((p) => novo[p].length < FORMACOES[formacao][p])
      if (proxima) setPos(proxima)
    }
  }
  const tirar = (j) => {
    muda({ time: { ...time, [j.pos]: time[j.pos].filter((id) => id !== j.id) }, capita: capita === j.id ? null : capita })
    setAberta(null); setPos(j.pos); setAviso(`${j.nome} saiu do time`)
  }
  const completar = () => {
    const novo = completarTime({ time, formacao, jogadoras, porId, limite, semente: Date.now() })
    if (!novo) return setAviso('Não deu para completar com as fichas que sobraram. Tire uma jogadora cara e tente de novo.')
    const todas = idsDoTime(novo)
    muda({ time: novo, capita: todas.includes(capita) ? capita : melhorCapita(todas, porId) })
    setAviso('Time completo. Confira a capitã e confirme.')
  }
  const trocarFormacao = (nova) => {
    const novo = mudarFormacao(time, nova, porId)
    const sairam = ids.length - idsDoTime(novo).length
    muda({ formacao: nova, time: novo, capita: idsDoTime(novo).includes(capita) ? capita : null })
    setAberta(null)
    setAviso(sairam ? `${sairam} ${sairam === 1 ? 'jogadora saiu' : 'jogadoras saíram'} na mudança para ${nova}` : '')
  }

  if (jogada) {
    return (
      <section className="miolo vazio">
        <h1>A {RODADAS[rodada - 1].nome.toLowerCase()} já foi jogada</h1>
        <p>Veja quanto seu time fez e abra a próxima.</p>
        <a className="botao" href="#rodada">Ver a rodada</a>
      </section>
    )
  }

  const cheia = !busca && time[pos].length >= FORMACOES[formacao][pos]
  const jAberta = aberta && porId[aberta]
  return (
    <div className="escalar">
      <section className="rua" aria-label="Seu time">
        <div className="rua-topo">
          <h1>{RODADAS[rodada - 1].nome}</h1>
          {ids.length > 0 && <button className="limpar" onClick={() => { muda({ time: timeVazio(), capita: null }); setAberta(null); setAviso('') }}>Limpar</button>}
          <label>Formação
            <select id="formacao" value={formacao} onChange={(e) => trocarFormacao(e.target.value)}>
              {Object.keys(FORMACOES).map((f) => <option key={f}>{f}</option>)}
            </select>
          </label>
        </div>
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
                      <span>+</span><small>{NOME_POSICAO[p]}</small>
                    </button>
                  )
                }
                return (
                  <button key={j.id} className={`figurinha ${aberta === j.id ? 'aberta' : ''}`} onClick={() => setAberta(aberta === j.id ? null : j.id)}
                    aria-label={`${j.nome}, ${nomeSelecao(j.selecao)}${capita === j.id ? ', capitã' : ''}`}>
                    <Foto jogadora={j} tamanho={54} />
                    <Bandeira codigo={j.selecao} tamanho={18} />
                    {capita === j.id && <span className="bracadeira">C</span>}
                    <small>{j.curto}</small>
                  </button>
                )
              })}
            </div>
          ))}
        </div>
        {jAberta && (
          <div className="ficha">
            <Foto jogadora={jAberta} tamanho={48} />
            <p><b>{jAberta.nome}</b><span>{nomeSelecao(jAberta.selecao)}, {fichas(jAberta.preco)} fichas</span></p>
            <button className="botao pequeno" disabled={capita === jAberta.id} onClick={() => { muda({ capita: jAberta.id }); setAberta(null); setAviso(`${jAberta.nome} é a capitã`) }}>
              {capita === jAberta.id ? 'É a capitã' : 'Tornar capitã'}
            </button>
            <button className="contorno pequeno" onClick={() => tirar(jAberta)}>Tirar</button>
          </div>
        )}
      </section>

      <section className="mercado" ref={mercado} aria-label="Jogadoras disponíveis">
        <div className="abas" role="group" aria-label="Posição">
          {POSICOES.map((p) => (
            <button key={p} aria-pressed={pos === p && !busca} onClick={() => { setPos(p); setBusca(''); setQuantas(PAGINA) }}>
              {PLURAL_POSICAO[p]}<small>{time[p].length}/{FORMACOES[formacao][p]}</small>
            </button>
          ))}
        </div>
        <div className="filtros">
          <input id="busca" type="search" placeholder="Buscar jogadora ou clube" aria-label="Buscar jogadora ou clube" value={busca} onChange={(e) => { setBusca(e.target.value); setQuantas(PAGINA) }} />
          <select id="selecao" aria-label="Seleção" value={selecao} onChange={(e) => { setSelecao(e.target.value); setQuantas(PAGINA) }}>
            <option value="">Todas as seleções</option>
            {Object.entries(selecoes).filter(([, s]) => s.bandeira).sort((a, b) => a[1].nome.localeCompare(b[1].nome, 'pt-BR')).map(([c, s]) => <option key={c} value={c}>{s.nome}</option>)}
          </select>
        </div>
        {cheia && <p className="cheia-aviso">{PLURAL_POSICAO[pos]} completas. Toque em uma no campo para trocar.</p>}
        <ul className="lista">
          {lista.slice(0, quantas).map((j) => {
            const dentro = ids.includes(j.id)
            const motivo = dentro ? null : motivoBloqueio(j, { time, formacao, porId, limite })
            return (
              <li key={j.id} className={dentro ? 'dentro' : motivo ? 'bloqueada' : ''}>
                <Foto jogadora={j} tamanho={48} />
                <p>
                  <b>{j.nome}</b>
                  <span><Bandeira codigo={j.selecao} tamanho={15} /> {nomeSelecao(j.selecao)} contra {nomeSelecao(adversaria[j.selecao])}</span>
                  {motivo && !(cheia && motivo === 'Posição completa') && <em>{motivo}</em>}
                </p>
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
        <p className={saldo < 0 ? 'neg' : ''}><b>{fichas(saldo)}</b> fichas livres</p>
        <p className="aviso" role="status">{aviso || (faltas[0] ?? 'Time pronto')}</p>
        {ids.length < 11
          ? <button className="botao pequeno" onClick={completar}>Completar por mim</button>
          : <button className="botao pequeno" disabled={faltas.length > 0} onClick={() => { muda({ confirmado: true }); ir('rodada') }}>Confirmar time</button>}
      </div>
    </div>
  )
}
