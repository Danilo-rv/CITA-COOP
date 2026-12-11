import { describe, it, expect } from 'vitest'
import { DIMENSOES } from '../src/dados/framework.js'
import { agregar, filtrar, diferenca, deduplicar } from '../src/lib/agregacao.js'

const IDS = DIMENSOES.flatMap((d) => d.indicadores.map((i) => i.id))
const tudo = (n) => Object.fromEntries(IDS.map((id) => [id, n]))
const d = (id, nota, empresa = {}, extra = {}) => ({ id, empresa, respostas: tudo(nota), atualizadoEm: '2026-01-01', ...extra })

describe('agregar', () => {
  it('ignora incompletos e calcula médias e estágios', () => {
    const lista = [d('a', 1), d('b', 5), { id: 'c', respostas: { 'D1.1': 3 } }]
    const r = agregar(lista)
    expect(r.n).toBe(2)
    expect(r.ignorados).toBe(1)
    expect(r.mediaGeral).toBeCloseTo(3)
    expect(r.mediasDimensao.D1).toBeCloseTo(3)
    expect(r.distribuicaoEstagios).toEqual({ inicial: 1, desenvolvimento: 0, consolidado: 0, referencia: 1 })
    expect(r.mediasIndicador).toHaveLength(30)
  })
  it('ordena indicadores do menor para o maior', () => {
    const a = d('a', 4)
    a.respostas['D3.2'] = 1
    const r = agregar([a])
    expect(r.mediasIndicador[0]).toMatchObject({ id: 'D3.2', dimensao: 'D3', media: 1 })
    expect(r.mediasIndicador[29].media).toBe(4)
  })
  it('vazio', () => {
    const r = agregar([])
    expect(r.n).toBe(0)
    expect(r.mediaGeral).toBeNull()
    expect(r.mediasDimensao.D1).toBeNull()
  })
})

describe('filtrar', () => {
  const l = [d('a', 3, { setor: 'Comércio', porte: 'Microempresa' }), d('b', 3, { setor: 'Indústria', porte: 'Microempresa' })]
  it('vazio = todos', () => expect(filtrar(l, {})).toHaveLength(2))
  it('por setor e porte', () => {
    expect(filtrar(l, { setor: 'Indústria' }).map((x) => x.id)).toEqual(['b'])
    expect(filtrar(l, { setor: 'Indústria', porte: 'Média empresa' })).toHaveLength(0)
  })
})

describe('diferenca', () => {
  it('B − A', () => {
    const r = diferenca(d('a', 2), d('b', 4))
    expect(r.geral).toBeCloseTo(2)
    expect(r.D1).toBeCloseTo(2)
  })
  it('null quando falta', () => {
    const r = diferenca({ respostas: { 'D1.1': 2 } }, d('b', 4))
    expect(r.geral).toBeNull()
    expect(r.D1).toBeCloseTo(2)
    expect(r.D2).toBeNull()
  })
})

describe('deduplicar', () => {
  it('mantém o mais recente por id', () => {
    const r = deduplicar([d('a', 1, {}, { atualizadoEm: '2026-01-01' }), d('a', 5, {}, { atualizadoEm: '2026-02-01' }), d('b', 3)])
    expect(r).toHaveLength(2)
    expect(r.find((x) => x.id === 'a').respostas['D1.1']).toBe(5)
  })
})
