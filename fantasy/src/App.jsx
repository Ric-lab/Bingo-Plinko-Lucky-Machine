import { useEffect, useState } from 'react'
import { inicial, useEstado } from './estado.js'
import Inicio from './telas/Inicio.jsx'
import Escalar from './telas/Escalar.jsx'
import Rodada from './telas/Rodada.jsx'
import Liga from './telas/Liga.jsx'
import Copa from './telas/Copa.jsx'
import Telao from './telas/Telao.jsx'
import Creditos from './telas/Creditos.jsx'
import Ficha from './Ficha.jsx'

const TELAS = { inicio: Inicio, escalar: Escalar, rodada: Rodada, copa: Copa, liga: Liga, telao: Telao, creditos: Creditos }
const MENU = [['inicio', 'Início'], ['escalar', 'Escalar'], ['rodada', 'Rodada'], ['copa', 'Copa'], ['liga', 'Liga']]
const daUrl = () => { const h = window.location.hash.slice(1); return TELAS[h] ? h : 'inicio' }

export default function App() {
  const [tela, setTela] = useState(daUrl)
  const [estado, setEstado] = useEstado()
  const [carta, setCarta] = useState(null) // { id, acoes }
  useEffect(() => {
    const muda = () => { setTela(daUrl()); setCarta(null); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', muda)
    return () => window.removeEventListener('hashchange', muda)
  }, [])
  const abrir = (id, acoes) => setCarta({ id, acoes })
  const recomecar = () => { setEstado(inicial()); ir('inicio') }
  const ir = (t) => { window.location.hash = t }
  const Tela = TELAS[tela]
  if (tela === 'telao') return <Telao estado={estado} ir={ir} />
  return (
    <>
      <header className="topo">
        <a className="marca" href="#inicio">Escalada</a>
        <nav aria-label="Principal">
          {MENU.map(([id, nome]) => <a key={id} href={`#${id}`} aria-current={tela === id ? 'page' : undefined}>{nome}</a>)}
        </nav>
      </header>
      <main className={`tela-${tela}`}><Tela estado={estado} setEstado={setEstado} ir={ir} abrir={abrir} recomecar={recomecar} /></main>
      {carta && <Ficha key={carta.id} {...carta} estado={estado} fechar={() => setCarta(null)} />}
      <footer>
        <p>Protótipo independente, sem vínculo com FIFA, CBF ou emissoras. Elencos provisórios e resultados simulados. Notas do EA SPORTS FC 27 ou estimadas, como indicado em cada carta.</p>
        <p>
          <a href="#telao">Tela para transmissão</a>
          <a href="#creditos">Créditos das fotos</a>
          <button className="link" onClick={recomecar}>Começar outra Copa</button>
        </p>
      </footer>
    </>
  )
}
