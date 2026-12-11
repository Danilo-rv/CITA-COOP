// Agregação de vários diagnósticos (Painel do consultor). Funções puras, sem React.
import { DIMENSOES, FAIXAS } from '../dados/framework.js'
import { classificar, pontuacaoGeral, progresso, resumo } from './calculo.js'

const media = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null)

/**
 * Considera só os diagnósticos completos.
 * { n, ignorados, mediaGeral, mediasDimensao, distribuicaoEstagios, mediasIndicador }
 */
export function agregar(diagnosticos) {
  const lista = Array.isArray(diagnosticos) ? diagnosticos : []
  const completos = lista.filter((d) => d && progresso(d.respostas).completo)
  const n = completos.length

  const mediasDimensao = {}
  for (const d of DIMENSOES) {
    mediasDimensao[d.id] = media(completos.map((c) => resumo(c.respostas).medias[d.id]))
  }

  const distribuicaoEstagios = Object.fromEntries(FAIXAS.map((f) => [f.id, 0]))
  const gerais = []
  for (const c of completos) {
    const g = pontuacaoGeral(c.respostas)
    gerais.push(g)
    const f = classificar(g)
    if (f) distribuicaoEstagios[f.id] += 1
  }

  const mediasIndicador = []
  for (const dim of DIMENSOES) {
    for (const ind of dim.indicadores) {
      mediasIndicador.push({
        id: ind.id,
        dimensao: dim.id,
        texto: ind.texto,
        media: media(completos.map((c) => c.respostas[ind.id])),
      })
    }
  }
  // Estável: em empate, mantém a ordem original do instrumento.
  mediasIndicador.sort((a, b) => (a.media ?? Infinity) - (b.media ?? Infinity))

  return {
    n,
    ignorados: lista.length - n,
    mediaGeral: media(gerais),
    mediasDimensao,
    distribuicaoEstagios,
    mediasIndicador,
  }
}

/** Filtra por setor e porte; valor vazio/ausente = todos. */
export function filtrar(diagnosticos, { setor = '', porte = '' } = {}) {
  return (diagnosticos || []).filter((d) => {
    const e = d?.empresa || {}
    return (!setor || e.setor === setor) && (!porte || e.porte === porte)
  })
}

/** Diferença B − A por dimensão e geral; null quando faltar um dos lados. */
export function diferenca(diagA, diagB) {
  const ra = resumo(diagA?.respostas || {})
  const rb = resumo(diagB?.respostas || {})
  const sub = (b, a) => (a === null || a === undefined || b === null || b === undefined ? null : b - a)
  const porDimensao = {}
  for (const d of DIMENSOES) porDimensao[d.id] = sub(rb.medias[d.id], ra.medias[d.id])
  return { ...porDimensao, geral: sub(rb.geral, ra.geral), porDimensao }
}

/** Remove repetidos por id, mantendo o de atualizadoEm mais recente (ordem da 1ª ocorrência). */
export function deduplicar(lista) {
  const mapa = new Map()
  for (const d of lista || []) {
    if (!d || !d.id) continue
    const atual = mapa.get(d.id)
    if (!atual || String(d.atualizadoEm || '') > String(atual.atualizadoEm || '')) mapa.set(d.id, d)
  }
  return [...mapa.values()]
}
