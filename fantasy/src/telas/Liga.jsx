import { useState } from 'react'
import { classificacao } from '../liga.js'

const CONVITE = 'Montei meu time para a Copa Feminina no Escalada. Entra na minha liga com o código VARZEA27 e tenta me passar.'

export default function Liga({ estado }) {
  const [copiado, setCopiado] = useState('')
  const linhas = classificacao(estado.historico)
  const maior = Math.max(1, linhas[0].total)
  const copiar = async () => {
    try { await navigator.clipboard.writeText(CONVITE); setCopiado('Convite copiado') } catch { setCopiado('Selecione o texto acima para copiar') }
  }
  return (
    <div className="miolo liga">
      <section>
        <h1>Liga da Várzea</h1>
        <p>{estado.historico.length ? `Soma de ${estado.historico.length} ${estado.historico.length === 1 ? 'rodada' : 'rodadas'}` : 'A tabela começa a andar depois da primeira rodada.'}</p>
        <ol className="tabela">
          {linhas.map((l, i) => (
            <li key={l.nome} className={l.voce ? 'voce' : ''}>
              <span className="lugar">{i + 1}</span>
              <p><b>{l.nome}</b><span>{l.dona}</span><i style={{ width: `${Math.max(0, l.total / maior) * 100}%` }} /></p>
              <strong>{l.total}</strong>
            </li>
          ))}
        </ol>
      </section>
      <aside className="convite">
        <h2>Chame mais gente</h2>
        <blockquote>{CONVITE}</blockquote>
        <a className="botao" href={`https://wa.me/?text=${encodeURIComponent(CONVITE)}`} target="_blank" rel="noreferrer">Convidar pelo WhatsApp</a>
        <button className="contorno" onClick={copiar}>Copiar convite</button>
        <p role="status">{copiado}</p>
        <small>Liga de demonstração: participantes fictícios e código sem efeito.</small>
      </aside>
    </div>
  )
}
