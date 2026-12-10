// Persistência em localStorage (prefixo "inovapme:"), tolerante a falhas.
import { useCallback, useEffect, useState } from 'react'
import { VERSAO_FRAMEWORK } from '../dados/framework.js'

const PREFIXO = 'inovapme:'
const CHAVE_LISTA = PREFIXO + 'diagnosticos'
const CHAVE_ATUAL = PREFIXO + 'atual'
const EVENTO = 'inovapme:mudou'

function ler(chave) {
  try {
    return window.localStorage.getItem(chave)
  } catch {
    return null
  }
}

function escrever(chave, valor) {
  try {
    if (valor === null) window.localStorage.removeItem(chave)
    else window.localStorage.setItem(chave, valor)
    return true
  } catch {
    return false
  }
}

function avisar() {
  try {
    window.dispatchEvent(new Event(EVENTO))
  } catch {
    /* sem window: ignora */
  }
}

function gerarId() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  } catch {
    /* usa o fallback */
  }
  return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10)
}

/** Lista de diagnósticos salvos (mais recentes primeiro pela ordem de gravação). */
export function listar() {
  try {
    const bruto = ler(CHAVE_LISTA)
    if (!bruto) return []
    const lista = JSON.parse(bruto)
    return Array.isArray(lista) ? lista.filter((d) => d && typeof d === 'object' && d.id) : []
  } catch {
    return []
  }
}

export function obter(id) {
  return listar().find((d) => d.id === id) || null
}

/** Cria ou atualiza (por id); atualiza `atualizadoEm`. Devolve o diagnóstico gravado. */
export function salvar(diag, { preservarData = false } = {}) {
  const gravado = preservarData && diag.atualizadoEm ? { ...diag } : { ...diag, atualizadoEm: new Date().toISOString() }
  const lista = listar()
  const pos = lista.findIndex((d) => d.id === gravado.id)
  if (pos >= 0) lista[pos] = gravado
  else lista.push(gravado)
  escrever(CHAVE_LISTA, JSON.stringify(lista))
  avisar()
  return gravado
}

export function excluir(id) {
  escrever(CHAVE_LISTA, JSON.stringify(listar().filter((d) => d.id !== id)))
  if (obterAtualId() === id) escrever(CHAVE_ATUAL, null)
  avisar()
}

/** Monta um diagnóstico novo (não grava). */
export function novoDiagnostico(empresa = {}) {
  const agora = new Date().toISOString()
  return {
    id: gerarId(),
    versaoFramework: VERSAO_FRAMEWORK,
    criadoEm: agora,
    atualizadoEm: agora,
    empresa: { nome: '', setor: '', porte: '', municipio: '', uf: '', respondente: '', cargo: '', ...empresa },
    respostas: {},
    concluido: false,
  }
}

export function definirAtual(id) {
  escrever(CHAVE_ATUAL, id === null || id === undefined ? null : String(id))
  avisar()
}

export function obterAtualId() {
  return ler(CHAVE_ATUAL)
}

/** Hook: lista de diagnósticos + operações; reage a mudanças locais e de outras abas. */
export function useDiagnosticos() {
  const [diagnosticos, setDiagnosticos] = useState(() => listar())
  const [atualId, setAtualId] = useState(() => obterAtualId())

  useEffect(() => {
    const atualizar = () => {
      setDiagnosticos(listar())
      setAtualId(obterAtualId())
    }
    const aoMudarStorage = (e) => {
      if (!e.key || e.key.startsWith(PREFIXO)) atualizar()
    }
    window.addEventListener(EVENTO, atualizar)
    window.addEventListener('storage', aoMudarStorage)
    atualizar()
    return () => {
      window.removeEventListener(EVENTO, atualizar)
      window.removeEventListener('storage', aoMudarStorage)
    }
  }, [])

  const criar = useCallback((empresa) => {
    const diag = novoDiagnostico(empresa)
    const gravado = salvar(diag)
    definirAtual(gravado.id)
    return gravado
  }, [])

  return { diagnosticos, salvar, excluir, criar, atualId, definirAtual }
}

/**
 * Hook: diagnóstico em andamento (cria um se não houver).
 * Devolve { diagnostico, responder(idIndicador, nota), atualizarEmpresa(campos) }.
 */
export function useDiagnosticoAtual() {
  const { diagnosticos, atualId, criar } = useDiagnosticos()
  const diagnostico = (atualId && diagnosticos.find((d) => d.id === atualId)) || null

  useEffect(() => {
    // Confere o armazenamento para não criar duplicado (StrictMode executa o efeito duas vezes).
    if (!diagnostico && !obter(obterAtualId())) criar()
  }, [diagnostico, criar])

  const responder = useCallback((idIndicador, nota) => {
    const atual = obter(obterAtualId())
    if (!atual) return
    const respostas = { ...atual.respostas }
    if (nota === null || nota === undefined) delete respostas[idIndicador]
    else respostas[idIndicador] = nota
    salvar({ ...atual, respostas })
  }, [])

  const atualizarEmpresa = useCallback((campos) => {
    const atual = obter(obterAtualId())
    if (!atual) return
    salvar({ ...atual, empresa: { ...atual.empresa, ...campos } })
  }, [])

  return { diagnostico, responder, atualizarEmpresa }
}
