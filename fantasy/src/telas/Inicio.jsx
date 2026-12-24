import { hora, jogos } from '../dados.js'
import { ORCAMENTO, RODADAS, SCOUTS, idsDoTime } from '../regras.js'
import { Partida, Varal } from '../pecas.jsx'

const sinal = (n) => (n > 0 ? `+${n}` : `−${-n}`)

export default function Inicio({ estado }) {
  const n = idsDoTime(estado.time).length
  const fim = estado.historico.length === RODADAS.length
  const abertura = jogos[0]
  const faltam = Math.max(0, Math.ceil((new Date(abertura.inicio) - new Date()) / 864e5))
  return (
    <>
      <section className="capa" style={{ backgroundImage: 'url(./estadios/maracana.webp)' }}>
        <div className="capa-texto">
          <h1>Escale seu onze para a Copa</h1>
          <p>Escolha 11 jogadoras, simule a rodada e siga até a final. Os jogos são os da Copa de verdade; os resultados, sorteados.</p>
          <a className="botao" href={fim || estado.confirmado ? '#rodada' : '#escalar'}>{fim ? 'Rever a final' : estado.rodada > 1 || estado.confirmado ? `Continuar: ${RODADAS[estado.rodada - 1].nome.toLowerCase()}` : n === 0 ? 'Escalar meu time' : 'Continuar escalando'}</a>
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
            <li>Você tem {ORCAMENTO} fichas para 11 jogadoras. Quanto maior o overall, mais cara.</li>
            <li>Até 3 jogadoras por seleção na fase de grupos. No mata-mata, sobem o limite e as fichas.</li>
            <li>A capitã vale pontos em dobro.</li>
            <li>O time pode mudar inteiro a cada rodada. Quem é eliminada sai da lista.</li>
            <li>São sete rodadas até a final. Vence a liga quem somar mais pontos.</li>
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
