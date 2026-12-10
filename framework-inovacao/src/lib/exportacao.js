// Exportação e importação de diagnósticos (JSON e CSV).
import { DIMENSOES, VERSAO_FRAMEWORK } from '../dados/framework.js'
import { notaValida, resumo } from './calculo.js'
import { novoDiagnostico } from './armazenamento.js'

const TIPO = 'inovapme/diagnostico'
const VERSAO_FORMATO = 1
const CAMPOS_EMPRESA = ['nome', 'setor', 'porte', 'municipio', 'uf', 'respondente', 'cargo']
const IDS_INDICADORES = new Set(DIMENSOES.flatMap((d) => d.indicadores.map((i) => i.id)))

/** Serializa um diagnóstico no formato de arquivo do plano (Seção 4). */
export function exportarJSON(diag) {
  return JSON.stringify(
    { tipo: TIPO, versaoFormato: VERSAO_FORMATO, exportadoEm: new Date().toISOString(), diagnostico: diag },
    null,
    2,
  )
}

/** Valida e lê um arquivo exportado. { ok: true, diagnostico } | { ok: false, erro } */
export function importarJSON(texto) {
  let dados
  try {
    dados = JSON.parse(texto)
  } catch {
    return { ok: false, erro: 'O arquivo não é um JSON válido.' }
  }
  if (!dados || typeof dados !== 'object' || Array.isArray(dados) || dados.tipo !== TIPO) {
    return { ok: false, erro: 'Este arquivo não é um diagnóstico exportado por esta plataforma (tipo desconhecido).' }
  }
  if (dados.versaoFormato !== VERSAO_FORMATO) {
    return { ok: false, erro: 'Versão do formato de arquivo não suportada.' }
  }
  const d = dados.diagnostico
  if (!d || typeof d !== 'object' || Array.isArray(d)) {
    return { ok: false, erro: 'O arquivo não contém um diagnóstico.' }
  }
  if (d.versaoFramework !== VERSAO_FRAMEWORK) {
    return {
      ok: false,
      erro: `Versão do framework incompatível (arquivo: ${d.versaoFramework ?? 'ausente'}; esperada: ${VERSAO_FRAMEWORK}).`,
    }
  }
  if (!d.respostas || typeof d.respostas !== 'object' || Array.isArray(d.respostas)) {
    return { ok: false, erro: 'O diagnóstico não possui respostas válidas.' }
  }
  for (const [id, nota] of Object.entries(d.respostas)) {
    if (!IDS_INDICADORES.has(id)) return { ok: false, erro: `Indicador desconhecido no arquivo: ${id}.` }
    if (!notaValida(nota)) {
      return { ok: false, erro: `Nota inválida para o indicador ${id}: use apenas inteiros de 1 a 5.` }
    }
  }
  const base = novoDiagnostico()
  const empresa = { ...base.empresa }
  if (d.empresa && typeof d.empresa === 'object') {
    for (const c of CAMPOS_EMPRESA) if (typeof d.empresa[c] === 'string') empresa[c] = d.empresa[c]
  }
  const diagnostico = {
    id: typeof d.id === 'string' && d.id ? d.id : base.id,
    versaoFramework: VERSAO_FRAMEWORK,
    criadoEm: typeof d.criadoEm === 'string' ? d.criadoEm : base.criadoEm,
    atualizadoEm: typeof d.atualizadoEm === 'string' ? d.atualizadoEm : base.atualizadoEm,
    empresa,
    respostas: { ...d.respostas },
    concluido: d.concluido === true,
  }
  return { ok: true, diagnostico }
}

function escapar(valor) {
  const s = valor === null || valor === undefined ? '' : String(valor)
  return /[;"\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s
}

function numero(n) {
  return n === null || n === undefined ? '' : n.toFixed(2).replace('.', ',')
}

/** CSV para Excel pt-BR: BOM, separador ";", decimais com vírgula, uma linha por diagnóstico. */
export function paraCSV(listaDiagnosticos) {
  const idsInd = DIMENSOES.flatMap((d) => d.indicadores.map((i) => i.id))
  const cabecalho = [
    'empresa', 'setor', 'porte', 'municipio', 'uf', 'data',
    ...idsInd,
    ...DIMENSOES.map((d) => 'media_' + d.id),
    'geral', 'estagio',
  ]
  const linhas = [cabecalho.join(';')]
  for (const diag of listaDiagnosticos || []) {
    const e = diag.empresa || {}
    const r = diag.respostas || {}
    const res = resumo(r)
    const data = String(diag.criadoEm || diag.atualizadoEm || '').slice(0, 10)
    const campos = [
      e.nome, e.setor, e.porte, e.municipio, e.uf, data,
      ...idsInd.map((id) => (notaValida(r[id]) ? r[id] : '')),
      ...DIMENSOES.map((d) => numero(res.medias[d.id])),
      numero(res.geral),
      res.faixa ? res.faixa.estagio : '',
    ]
    linhas.push(campos.map(escapar).join(';'))
  }
  return '﻿' + linhas.join('\r\n')
}

/** Dispara o download de um arquivo no navegador. */
export function baixarArquivo(nome, conteudo, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([conteudo], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nome
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
