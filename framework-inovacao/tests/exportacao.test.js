import { describe, it, expect } from 'vitest'
import { DIMENSOES } from '../src/dados/framework.js'
import { exportarJSON, importarJSON, paraCSV } from '../src/lib/exportacao.js'

const IDS = DIMENSOES.flatMap((d) => d.indicadores.map((i) => i.id))

function diag(extra = {}) {
  return {
    id: 'abc-123',
    versaoFramework: '1.0',
    criadoEm: '2026-12-10T12:00:00.000Z',
    atualizadoEm: '2026-12-11T12:00:00.000Z',
    empresa: { nome: 'Padaria Boa', setor: 'Comércio', porte: 'Microempresa', municipio: 'Rio Verde', uf: 'GO', respondente: 'Ana', cargo: 'Dona' },
    respostas: Object.fromEntries(IDS.map((id) => [id, 4])),
    concluido: true,
    ...extra,
  }
}

const envelope = (d, extra = {}) => JSON.stringify({ tipo: 'inovapme/diagnostico', versaoFormato: 1, exportadoEm: 'x', diagnostico: d, ...extra })

describe('JSON', () => {
  it('ida e volta preserva o diagnóstico', () => {
    const d = diag()
    const r = importarJSON(exportarJSON(d))
    expect(r.ok).toBe(true)
    expect(r.diagnostico).toEqual(d)
  })
  it('exportação tem o envelope do plano', () => {
    const o = JSON.parse(exportarJSON(diag()))
    expect(o.tipo).toBe('inovapme/diagnostico')
    expect(o.versaoFormato).toBe(1)
    expect(typeof o.exportadoEm).toBe('string')
  })
  it('gera novo id se faltar', () => {
    const d = diag()
    delete d.id
    const r = importarJSON(envelope(d))
    expect(r.ok).toBe(true)
    expect(typeof r.diagnostico.id).toBe('string')
    expect(r.diagnostico.id.length).toBeGreaterThan(5)
  })
  it('aceita diagnóstico parcial', () => {
    const r = importarJSON(envelope(diag({ respostas: { 'D1.1': 3 }, concluido: false })))
    expect(r.ok).toBe(true)
  })
  const rejeita = (texto, trecho) => {
    const r = importarJSON(texto)
    expect(r.ok).toBe(false)
    expect(r.erro).toContain(trecho)
  }
  it('rejeita JSON inválido', () => rejeita('{ não é json', 'JSON válido'))
  it('rejeita tipo errado', () => rejeita(JSON.stringify({ tipo: 'outro', diagnostico: diag() }), 'tipo desconhecido'))
  it('rejeita versão de formato', () => rejeita(envelope(diag(), { versaoFormato: 2 }), 'formato'))
  it('rejeita versão do framework', () => rejeita(envelope(diag({ versaoFramework: '2.0' })), 'framework'))
  it('rejeita nota decimal', () => rejeita(envelope(diag({ respostas: { 'D1.1': 3.5 } })), 'D1.1'))
  it('rejeita nota fora da faixa', () => rejeita(envelope(diag({ respostas: { 'D1.1': 6 } })), 'D1.1'))
  it('rejeita nota em texto', () => rejeita(envelope(diag({ respostas: { 'D2.2': '3' } })), 'D2.2'))
  it('rejeita indicador inexistente', () => rejeita(envelope(diag({ respostas: { 'D9.1': 3 } })), 'D9.1'))
  it('rejeita sem diagnóstico', () => rejeita(JSON.stringify({ tipo: 'inovapme/diagnostico', versaoFormato: 1 }), 'diagnóstico'))
})

describe('CSV', () => {
  const csv = paraCSV([diag()])
  const linhas = csv.split('\r\n')
  const esperado = [
    'empresa', 'setor', 'porte', 'municipio', 'uf', 'data', ...IDS,
    'media_D1', 'media_D2', 'media_D3', 'media_D4', 'media_D5', 'media_D6', 'geral', 'estagio',
  ].join(';')

  it('começa com BOM', () => expect(csv.charCodeAt(0)).toBe(0xfeff))
  it('cabeçalho exato', () => expect(linhas[0].slice(1)).toBe(esperado))
  it('linha de dados com vírgula decimal, data ISO e estágio', () => {
    const c = linhas[1].split(';')
    expect(c.slice(0, 6)).toEqual(['Padaria Boa', 'Comércio', 'Microempresa', 'Rio Verde', 'GO', '2026-12-10'])
    expect(c.slice(-8)).toEqual(['4,00', '4,00', '4,00', '4,00', '4,00', '4,00', '4,00', 'Consolidado'])
    expect(c.length).toBe(6 + 30 + 6 + 2)
  })
  it('incompleto deixa geral e estágio vazios', () => {
    const c = paraCSV([diag({ respostas: { 'D1.1': 5 } })]).split('\r\n')[1].split(';')
    expect(c.slice(-2)).toEqual(['', ''])
    expect(c.slice(-8)[0]).toBe('5,00')
  })
  it('escapa ; aspas e quebra de linha', () => {
    const d = diag({ empresa: { nome: 'A; "B"\nC', setor: '', porte: '', municipio: '', uf: '' } })
    const saida = paraCSV([d])
    expect(saida).toContain('"A; ""B""\nC";')
  })
  it('lista vazia gera só o cabeçalho', () => {
    expect(paraCSV([]).split('\r\n')).toHaveLength(1)
  })
})
