import { creditos } from '../dados.js'

export default function Creditos() {
  return (
    <div className="miolo creditos">
      <h1>Créditos das fotos</h1>
      <p>Imagens do Wikimedia Commons, recortadas e redimensionadas. A licença cobre o uso da fotografia com crédito; o direito de imagem das atletas é separado e precisa de autorização para uso comercial.</p>
      <ul>
        {creditos.map((c) => (
          <li key={c.arquivo + c.de}><b>{c.de}</b> <a href={`https://commons.wikimedia.org/wiki/File:${encodeURIComponent(c.arquivo.replaceAll(' ', '_'))}`} target="_blank" rel="noreferrer">{c.autor || 'autoria na página do arquivo'}</a> <span>{c.licenca}</span></li>
        ))}
      </ul>
    </div>
  )
}
