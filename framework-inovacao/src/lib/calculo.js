// Regras de cálculo do framework. Funções puras, sem React.
import { DIMENSOES, FAIXAS, TOTAL_INDICADORES } from '../dados/framework.js'

const EPS = 1e-9
// Ordem de prioridade em caso de empate (a faixa "Estágio inicial" manda começar por Estratégia e Cultura).
const ORDEM_PRIORIDADE = ['D1', 'D3', 'D2', 'D4', 'D5', 'D6']

/** Aceita só inteiros de 1 a 5 (números; strings são rejeitadas). */
export function notaValida(v) {
  return typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 5
}

function achaDimensao(dimensao) {
  if (typeof dimensao === 'string') return DIMENSOES.find((d) => d.id === dimensao) || null
  return dimensao || null
}

/** Notas válidas de uma dimensão (objeto ou id). */
function notasDaDimensao(respostas, dimensao) {
  const dim = achaDimensao(dimensao)
  if (!dim || !respostas) return []
  return dim.indicadores.map((i) => respostas[i.id]).filter(notaValida)
}

/** Média dos indicadores respondidos da dimensão; null se nenhum respondido. */
export function mediaDimensao(respostas, dimensao) {
  const notas = notasDaDimensao(respostas, dimensao)
  if (notas.length === 0) return null
  return notas.reduce((s, n) => s + n, 0) / notas.length
}

/** { respondidos, total: 30, porDimensao: {D1: n, ...}, completo } */
export function progresso(respostas) {
  const porDimensao = {}
  let respondidos = 0
  for (const d of DIMENSOES) {
    const n = notasDaDimensao(respostas, d).length
    porDimensao[d.id] = n
    respondidos += n
  }
  return { respondidos, total: TOTAL_INDICADORES, porDimensao, completo: respondidos === TOTAL_INDICADORES }
}

/** Média das 6 médias, só com os 30 indicadores respondidos; senão null. */
export function pontuacaoGeral(respostas) {
  if (!progresso(respostas).completo) return null
  const medias = DIMENSOES.map((d) => mediaDimensao(respostas, d))
  return medias.reduce((s, m) => s + m, 0) / medias.length
}

/** Devolve o objeto de FAIXAS correspondente; null para null. */
export function classificar(p) {
  if (p === null || p === undefined || typeof p !== 'number' || Number.isNaN(p)) return null
  if (p <= 2 + EPS) return FAIXAS[0]
  if (p <= 3 + EPS) return FAIXAS[1]
  if (p <= 4 + EPS) return FAIXAS[2]
  return FAIXAS[3]
}

export function resumo(respostas) {
  const medias = {}
  for (const d of DIMENSOES) medias[d.id] = mediaDimensao(respostas, d)

  const geral = pontuacaoGeral(respostas)
  const faixa = classificar(geral)

  const ids = DIMENSOES.map((d) => d.id)
  const todasComResposta = ids.every((id) => medias[id] !== null)

  // Prioridades: menor média primeiro; sem resposta no fim; empate pela ordem fixa.
  const prioridades = [...ORDEM_PRIORIDADE].sort((a, b) => {
    const ma = medias[a]
    const mb = medias[b]
    if (ma === null && mb === null) return ORDEM_PRIORIDADE.indexOf(a) - ORDEM_PRIORIDADE.indexOf(b)
    if (ma === null) return 1
    if (mb === null) return -1
    if (Math.abs(ma - mb) > EPS) return ma - mb
    return ORDEM_PRIORIDADE.indexOf(a) - ORDEM_PRIORIDADE.indexOf(b)
  })

  let maisForte = null
  let maisFraca = null
  if (todasComResposta) {
    maisFraca = prioridades[0]
    maisForte = ids[0]
    for (const id of ids) {
      if (medias[id] > medias[maisForte] + EPS) maisForte = id
    }
  }

  const atencao = []
  for (const d of DIMENSOES) {
    for (const i of d.indicadores) {
      const n = respostas ? respostas[i.id] : undefined
      if (notaValida(n) && n <= 2) atencao.push(i.id)
    }
  }

  return { medias, geral, faixa, maisForte, maisFraca, prioridades, atencao }
}

/** "3,40"; null/undefined → "—". */
export function formatarNota(n) {
  if (n === null || n === undefined || typeof n !== 'number' || Number.isNaN(n)) return '—'
  return n.toFixed(2).replace('.', ',')
}
