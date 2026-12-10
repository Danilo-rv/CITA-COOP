import { describe, it, expect } from 'vitest'
import { DIMENSOES, FAIXAS } from '../src/dados/framework.js'
import {
  mediaDimensao, progresso, pontuacaoGeral, classificar, resumo, formatarNota, notaValida,
} from '../src/lib/calculo.js'

const IDS = DIMENSOES.flatMap((d) => d.indicadores.map((i) => i.id))
const tudo = (n) => Object.fromEntries(IDS.map((id) => [id, n]))
const dim = (id, notas) => Object.fromEntries(notas.map((n, i) => [`${id}.${i + 1}`, n]))

describe('notaValida', () => {
  it('aceita só inteiros 1 a 5', () => {
    for (const n of [1, 2, 3, 4, 5]) expect(notaValida(n)).toBe(true)
    for (const v of [0, 6, 1.5, 3.7, '3', null, undefined, NaN, -1, true]) expect(notaValida(v)).toBe(false)
  })
})

describe('casos obrigatórios do plano', () => {
  it('tudo 1 → 1,00 inicial', () => {
    const r = resumo(tudo(1))
    expect(r.geral).toBe(1)
    expect(r.faixa).toBe(FAIXAS[0])
  })
  it('tudo 2 → 2,00 inicial (limite)', () => {
    const r = resumo(tudo(2))
    expect(r.geral).toBe(2)
    expect(r.faixa.id).toBe('inicial')
  })
  it('um único 3 e o resto 2 → 2,03 desenvolvimento', () => {
    const resp = { ...tudo(2), 'D1.1': 3 }
    const g = pontuacaoGeral(resp)
    expect(g).toBeCloseTo(2 + 1 / 30, 9)
    expect(formatarNota(g)).toBe('2,03')
    expect(classificar(g).id).toBe('desenvolvimento')
  })
  it('tudo 3 → desenvolvimento (limite)', () => {
    expect(classificar(pontuacaoGeral(tudo(3))).id).toBe('desenvolvimento')
  })
  it('tudo 4 → consolidado (limite)', () => {
    expect(classificar(pontuacaoGeral(tudo(4))).id).toBe('consolidado')
  })
  it('tudo 5 → referência', () => {
    expect(classificar(pontuacaoGeral(tudo(5))).id).toBe('referencia')
  })
  it('incompleto → geral null e sem faixa', () => {
    const resp = { ...tudo(5) }
    delete resp['D6.5']
    expect(pontuacaoGeral(resp)).toBeNull()
    expect(resumo(resp).faixa).toBeNull()
    expect(pontuacaoGeral({})).toBeNull()
  })
  it('dimensão vazia → null (não 0)', () => {
    expect(mediaDimensao({}, DIMENSOES[0])).toBeNull()
    expect(mediaDimensao({}, 'D3')).toBeNull()
    expect(resumo({}).medias.D2).toBeNull()
  })
  it('média usa só os respondidos', () => {
    expect(mediaDimensao({ 'D1.1': 5, 'D1.2': 3 }, 'D1')).toBe(4)
  })
  it('equivalência com a planilha (caso misto calculado à mão)', () => {
    const resp = {
      ...dim('D1', [5, 4, 4, 3, 5]), ...dim('D2', [3, 3, 2, 4, 3]), ...dim('D3', [4, 4, 5, 3, 4]),
      ...dim('D4', [2, 1, 2, 3, 2]), ...dim('D5', [3, 4, 2, 3, 3]), ...dim('D6', [3, 3, 4, 2, 3]),
    }
    const r = resumo(resp)
    expect(r.medias.D1).toBeCloseTo(4.2, 9)
    expect(r.medias.D2).toBeCloseTo(3.0, 9)
    expect(r.medias.D3).toBeCloseTo(4.0, 9)
    expect(r.medias.D4).toBeCloseTo(2.0, 9)
    expect(r.medias.D5).toBeCloseTo(3.0, 9)
    expect(r.medias.D6).toBeCloseTo(3.0, 9)
    expect(r.geral).toBeCloseTo(19.2 / 6, 9)
    expect(formatarNota(r.geral)).toBe('3,20')
    expect(r.faixa.estagio).toBe('Consolidado')
  })
})

describe('classificar', () => {
  it('limites e null', () => {
    expect(classificar(2).id).toBe('inicial')
    expect(classificar(2.0000000001).id).toBe('inicial')
    expect(classificar(2.01).id).toBe('desenvolvimento')
    expect(classificar(3).id).toBe('desenvolvimento')
    expect(classificar(3.01).id).toBe('consolidado')
    expect(classificar(4).id).toBe('consolidado')
    expect(classificar(4.01).id).toBe('referencia')
    expect(classificar(null)).toBeNull()
  })
})

describe('progresso', () => {
  it('conta por dimensão e completo', () => {
    expect(progresso({})).toEqual({
      respondidos: 0, total: 30, porDimensao: { D1: 0, D2: 0, D3: 0, D4: 0, D5: 0, D6: 0 }, completo: false,
    })
    const p = progresso({ ...tudo(3), 'D4.2': undefined })
    expect(p.respondidos).toBe(29)
    expect(p.porDimensao.D4).toBe(4)
    expect(p.completo).toBe(false)
    expect(progresso(tudo(3)).completo).toBe(true)
  })
})

describe('respostas inválidas são ignoradas', () => {
  it('em todas as funções', () => {
    const resp = { 'D1.1': 3.5, 'D1.2': '4', 'D1.3': 0, 'D1.4': 6, 'D1.5': 5, 'X9.9': 5 }
    expect(mediaDimensao(resp, 'D1')).toBe(5)
    expect(progresso(resp).respondidos).toBe(1)
    expect(pontuacaoGeral({ ...tudo(4), 'D6.5': 'abc' })).toBeNull()
    expect(resumo(resp).atencao).toEqual([])
  })
})

describe('resumo', () => {
  it('prioridades com empate seguem D1, D3, D2, D4, D5, D6', () => {
    expect(resumo(tudo(3)).prioridades).toEqual(['D1', 'D3', 'D2', 'D4', 'D5', 'D6'])
  })
  it('prioridades por média crescente; sem resposta no fim', () => {
    const resp = { ...dim('D1', [5, 5, 5, 5, 5]), ...dim('D2', [1, 1, 1, 1, 1]), ...dim('D4', [3, 3, 3, 3, 3]) }
    expect(resumo(resp).prioridades).toEqual(['D2', 'D4', 'D1', 'D3', 'D5', 'D6'])
  })
  it('maisForte/maisFraca só com todas as dimensões respondidas', () => {
    const parcial = resumo({ 'D1.1': 5 })
    expect(parcial.maisForte).toBeNull()
    expect(parcial.maisFraca).toBeNull()
  })
  it('maisForte e maisFraca com todas as dimensões', () => {
    const resp = { ...tudo(3), ...dim('D5', [5, 5, 5, 5, 5]), ...dim('D4', [1, 1, 1, 1, 1]) }
    const r = resumo(resp)
    expect(r.maisForte).toBe('D5')
    expect(r.maisFraca).toBe('D4')
  })
  it('empate: maisForte pela ordem D1..D6; maisFraca pela ordem de prioridade', () => {
    const r = resumo(tudo(3))
    expect(r.maisForte).toBe('D1')
    expect(r.maisFraca).toBe('D1')
    const r2 = resumo({ ...tudo(4), ...dim('D2', [2, 2, 2, 2, 2]), ...dim('D3', [2, 2, 2, 2, 2]) })
    expect(r2.maisFraca).toBe('D3')
    expect(r2.maisForte).toBe('D1')
  })
  it('atencao lista indicadores com nota <= 2 na ordem do framework', () => {
    const resp = { ...tudo(4), 'D6.1': 1, 'D2.3': 2, 'D1.5': 2, 'D3.1': 3 }
    expect(resumo(resp).atencao).toEqual(['D1.5', 'D2.3', 'D6.1'])
  })
})

describe('formatarNota', () => {
  it('formata em pt-BR', () => {
    expect(formatarNota(3.4)).toBe('3,40')
    expect(formatarNota(5)).toBe('5,00')
    expect(formatarNota(null)).toBe('—')
    expect(formatarNota(undefined)).toBe('—')
  })
})
