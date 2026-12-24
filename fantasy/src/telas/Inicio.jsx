import { hora, jogos } from '../dados.js'
import { ORCAMENTO, SCOUTS, idsDoTime } from '../regras.js'
import { Partida, Varal } from '../pecas.jsx'

const sinal = (n) => (n > 0 ? `+${n}` : `−${-n}`)

export default function Inicio({ estado }) {
  const n = idsDoTime(estado.time).length
  const abertura = jogos[0]
  const faltam = Math.max(0, Math.ceil((new Date(abertura.inicio) - new Date()) / 864e5))
  return (
    <>
      <section className="capa" style={{ backgroundImage: 'url(./estadios/maracana.webp)' }}>
        <div className="capa-texto">
          <h1>Escale seu onze para a Copa</h1>
          <p>Escolha 11 jogadoras, dê a braçadeira para uma delas e pontue com o que acontecer em campo.</p>
          <a className="botao" href="#escalar">{n === 0 ? 'Montar meu time' : n < 11 ? 'Continuar escalando' : 'Ver meu time'}</a>
        </div>
      </section>
      <section className="faixa-azul">
        <Varal cheias={n} />
        <div className="estreia">
          <p>{faltam > 0 ? `Faltam ${faltam} dias para a abertura` : 'A Copa começou'}</p>
          <Partida jogo={abertura} />
          <p>24 de junho, {hora(abertura.inicio)}, no Maracanã</p>
        </div>
      </section>
      <section className="miolo regras">
        <div>
          <h2>As regras cabem aqui</h2>
          <ul>
            <li>Você tem {ORCAMENTO} fichas para 11 jogadoras. Os preços não mudam.</li>
            <li>Até 3 jogadoras por seleção na fase de grupos. O limite sobe no mata-mata.</li>
            <li>A capitã vale pontos em dobro.</li>
            <li>O time pode mudar inteiro a cada rodada, e fecha no primeiro jogo dela.</li>
          </ul>
        </div>
        <table>
          <caption>Quanto vale cada lance</caption>
          <tbody>
            {Object.entries(SCOUTS).map(([k, s]) => (
              <tr key={k}>
                <th scope="row">{s.nome}{s.posicoes && <small>{s.posicoes.length === 1 ? 'só goleiras' : 'goleiras e defensoras'}</small>}</th>
                <td className={s.pontos < 0 ? 'neg' : ''}>{sinal(s.pontos)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  )
}
