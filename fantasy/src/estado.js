import { useEffect, useState } from 'react'
import { timeVazio } from './regras.js'
import { porId } from './dados.js'

const CHAVE = 'escalada:v2'
// Cada Copa tem uma semente própria: recomeçar sorteia resultados novos.
export const inicial = () => ({
  semente: Math.random().toString(36).slice(2, 8), rodada: 1, formacao: '4-3-3', time: timeVazio(),
  capita: null, confirmado: false, eliminadas: [], historico: [],
})

function carregar() {
  try {
    const s = JSON.parse(localStorage.getItem(CHAVE))
    const ids = s?.semente && [...Object.values(s.time).flat(), ...s.historico.flatMap((h) => h.ids)]
    return ids && ids.every((id) => porId[id]) ? { ...inicial(), ...s } : inicial()
  } catch { return inicial() }
}

export function useEstado() {
  const [estado, setEstado] = useState(carregar)
  useEffect(() => {
    try { localStorage.setItem(CHAVE, JSON.stringify(estado)) } catch { /* sem armazenamento: segue só na memória */ }
  }, [estado])
  return [estado, setEstado]
}
