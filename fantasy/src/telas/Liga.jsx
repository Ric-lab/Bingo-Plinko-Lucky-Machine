import { useState } from 'react'
import { classificacao } from '../liga.js'


export default function Liga({ estado }) {
  const feitos = estado.historico.reduce((s, h) => s + h.pontos, 0)
  const endereco = window.location.href.split('#')[0]
  const CONVITE = `${feitos ? `Fiz ${feitos} pontos em ${estado.historico.length} ${estado.historico.length === 1 ? 'rodada' : 'rodadas'} no Escalada, o jogo da Copa Feminina.` : 'Montei meu time no Escalada, o jogo da Copa Feminina.'} Monta o seu e tenta me passar: ${endereco}`
  const [copiado, setCopiado] = useState('')
  const linhas = classificacao(estado.semente, estado.historico)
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
        <small>Os rivais desta liga são fictícios. Cada pessoa joga a própria Copa, no próprio aparelho.</small>
      </aside>
    </div>
  )
}
