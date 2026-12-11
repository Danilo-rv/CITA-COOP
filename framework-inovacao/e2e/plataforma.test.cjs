// Testes de ponta a ponta (Chromium headless via Playwright, executados com node:test).
// Pré-requisito: `npm run build` e `npm run preview` (porta 4174). BASE_URL sobrescreve o endereço.
const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { chromium } = require('playwright')

const BASE = (process.env.BASE_URL || 'http://localhost:4174').replace(/\/$/, '')
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'inovapme-e2e-'))
let navegador

before(async () => {
  navegador = await chromium.launch()
})
after(async () => {
  await navegador.close()
  fs.rmSync(TMP, { recursive: true, force: true })
})

const CASO = [
  [5, 4, 4, 3, 5],
  [3, 3, 2, 4, 3],
  [4, 4, 5, 3, 4],
  [2, 1, 2, 3, 2],
  [3, 4, 2, 3, 3],
  [3, 3, 4, 2, 3],
]
const CASO_B = CASO.map((d) => d.map((n) => (n === 5 ? 4 : n === 1 ? 2 : n))) // variação do caso, para comparar
const tudo = (n) => Array.from({ length: 6 }, () => Array(5).fill(n))

// Abre uma nova página com contexto limpo (localStorage vazio) e registra erros de console.
async function novaPagina(opcoes = {}) {
  const ctx = await navegador.newContext({ viewport: { width: 1280, height: 900 }, locale: 'pt-BR', acceptDownloads: true, ...opcoes })
  const p = await ctx.newPage()
  p.erros = []
  p.on('pageerror', (e) => p.erros.push(e.message))
  p.on('console', (m) => m.type() === 'error' && p.erros.push(m.text()))
  return p
}
async function ir(p, rota) {
  await p.goto(`${BASE}/#${rota}`, { waitUntil: 'networkidle' })
  await p.waitForSelector('h1')
}
// Responde as dimensões 1..6; `notas` é uma matriz 6x5 (null = pular o indicador).
async function responder(p, notas, dims = [1, 2, 3, 4, 5, 6]) {
  for (const n of dims) {
    await ir(p, `/diagnostico?passo=${n}`)
    for (let i = 0; i < 5; i++) {
      const v = notas[n - 1][i]
      if (v !== null) await p.click(`label[for="D${n}.${i + 1}-${v}"]`)
    }
  }
}
const corpo = (p) => p.locator('main').innerText()
async function baixar(p, textoBotao) {
  const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: textoBotao }).click()])
  const arq = path.join(TMP, `${Date.now()}-${Math.random().toString(36).slice(2)}-${dl.suggestedFilename()}`)
  await dl.saveAs(arq)
  return arq
}
async function nomear(p, nome) {
  await ir(p, '/diagnostico?passo=0')
  await p.fill('#emp-nome', nome)
}
async function fazerArquivo(notas, nome) {
  const p = await novaPagina()
  await nomear(p, nome)
  await responder(p, notas)
  await ir(p, '/resultado')
  const arq = await baixar(p, 'Baixar JSON')
  await p.context().close()
  return arq
}

test('a) as 6 rotas carregam sem erro de console e com um único h1', async () => {
  const p = await novaPagina()
  for (const rota of ['/', '/diagnostico', '/resultado', '/historico', '/painel', '/sobre']) {
    await ir(p, rota)
    assert.equal(await p.locator('h1').count(), 1, `h1 em ${rota}`)
  }
  assert.deepEqual(p.erros, [])
  await p.context().close()
})

test('b) fluxo completo do caso de referência', async () => {
  const p = await novaPagina()
  await ir(p, '/')
  await p.getByRole('link', { name: 'Começar diagnóstico' }).click()
  await p.waitForSelector('#emp-nome')
  await p.fill('#emp-nome', 'Empresa Teste')
  await p.getByRole('button', { name: 'Começar a responder' }).click()
  await responder(p, CASO)
  await ir(p, '/diagnostico?passo=6')
  await p.getByRole('button', { name: 'Ver resultado' }).click()
  await p.waitForSelector('text=Resultado do diagnóstico')
  const t = await corpo(p)
  assert.match(t, /3,20/)
  assert.match(t, /Consolidado/)
  const fraca = await p.locator('.cartao, section, div').filter({ hasText: 'Ponto que mais precisa de atenção' }).last().innerText()
  assert.match(fraca, /Parcerias e Cooperação Externa/)
  const atual = p.locator('tr[aria-current="true"]')
  assert.equal(await atual.count(), 1)
  assert.match(await atual.innerText(), /Consolidado/)
  assert.deepEqual(p.erros, [])
  await p.context().close()
})

test('c) limites das faixas', async () => {
  const casos = [
    [tudo(2), '2,00', 'Estágio inicial'],
    [tudo(5), '5,00', 'Referência'],
    [tudo(2).map((d, i) => (i === 0 ? [3, 2, 2, 2, 2] : d)), '2,03', 'Em desenvolvimento'],
  ]
  for (const [notas, geral, estagio] of casos) {
    const p = await novaPagina()
    await responder(p, notas)
    await ir(p, '/resultado')
    assert.equal((await p.locator('.valor-geral').innerText()).trim(), geral)
    assert.equal((await p.locator('h2.estagio').innerText()).trim(), estagio)
    await p.context().close()
  }
})

test('d) resultado bloqueado com 29/30 e aviso no resultado incompleto', async () => {
  const p = await novaPagina()
  const notas = tudo(3)
  notas[5][4] = null
  await responder(p, notas)
  await ir(p, '/diagnostico?passo=6')
  assert.ok(await p.getByRole('button', { name: 'Ver resultado' }).isDisabled())
  const t = await corpo(p)
  assert.match(t, /Ainda faltam respostas/)
  assert.match(t, /Resultados e Desempenho Inovador: 1 indicador/)
  await ir(p, '/resultado')
  const r = await corpo(p)
  assert.match(r, /Diagnóstico incompleto/)
  assert.match(r, /Faltam 1 indicador/)
  assert.doesNotMatch(r, /Pontuação geral/)
  assert.equal(await p.locator('.valor-geral').count(), 0)
  await p.context().close()
})

test('e) persistência após recarregar', async () => {
  const p = await novaPagina()
  await responder(p, CASO, [1, 2, 3])
  await p.reload({ waitUntil: 'networkidle' })
  await p.waitForSelector('h1')
  assert.ok(await p.locator('input[id="D3.5-4"]').isChecked(), 'resposta mantida')
  await ir(p, '/')
  await p.getByRole('link', { name: 'Continuar diagnóstico (15 de 30)' }).waitFor()
  await p.context().close()
})

test('f) exportar JSON e CSV, importar em novo contexto no Histórico e no Painel', async () => {
  const p = await novaPagina()
  await nomear(p, 'Empresa Teste')
  await responder(p, CASO)
  await ir(p, '/resultado')
  const json = await baixar(p, 'Baixar JSON')
  const env = JSON.parse(fs.readFileSync(json, 'utf8'))
  assert.equal(env.tipo, 'inovapme/diagnostico')
  assert.equal(env.versaoFormato, 1)
  assert.equal(env.diagnostico.empresa.nome, 'Empresa Teste')
  assert.equal(Object.keys(env.diagnostico.respostas).length, 30)
  const csv = fs.readFileSync(await baixar(p, 'Baixar CSV'), 'utf8')
  assert.equal(csv.charCodeAt(0), 0xfeff, 'BOM')
  const [cab, linha] = csv.slice(1).split('\r\n')
  assert.match(cab, /^empresa;setor;porte;municipio;uf;data;D1\.1;/)
  assert.match(cab, /;geral;estagio$/)
  assert.match(linha, /^Empresa Teste;/)
  assert.match(linha, /;3,20;Consolidado$/)
  await p.context().close()

  const h = await novaPagina()
  await ir(h, '/historico')
  await h.setInputFiles('#importar-json', json)
  await h.waitForSelector('text=importado com sucesso')
  assert.match(await corpo(h), /Empresa Teste/)
  await h.context().close()

  const q = await novaPagina()
  await ir(q, '/painel')
  await q.setInputFiles('#painel-json', json)
  await q.waitForSelector('.kpis')
  const kpis = await q.locator('.kpis').innerText()
  assert.match(kpis, /Empresas\s*1\b/)
  assert.match(kpis, /3,20/)
  await q.context().close()
})

test('g) histórico: importar dois diagnósticos e comparar', async () => {
  const a = await fazerArquivo(CASO, 'Empresa A')
  const b = await fazerArquivo(CASO_B, 'Empresa B')
  const p = await novaPagina()
  await ir(p, '/historico')
  await p.setInputFiles('#importar-json', [a, b])
  await p.waitForSelector('.lista-hist li >> nth=1')
  await p.getByLabel('Comparar Empresa A').check()
  await p.getByLabel('Comparar Empresa B').check()
  const tab = p.locator('table', { has: p.locator('caption', { hasText: 'Diferença por dimensão' }) })
  await tab.waitFor()
  const t = await tab.innerText()
  assert.match(t, /Pontuação geral/)
  assert.match(t, /3,20/)
  assert.match(t, /(↑|↓)/)
  assert.deepEqual(p.erros, [])
  await p.context().close()
})

test('h) celular 390x844 sem rolagem horizontal', async () => {
  const p = await novaPagina({ viewport: { width: 390, height: 844 } })
  await responder(p, CASO)
  for (const rota of ['/diagnostico?passo=1', '/diagnostico?passo=6', '/resultado']) {
    await ir(p, rota)
    const larg = await p.evaluate(() => document.documentElement.scrollWidth)
    assert.ok(larg <= 390, `${rota} tem scrollWidth ${larg}`)
  }
  await p.context().close()
})

test('i) início com diagnóstico concluído oferece ver resultado e novo diagnóstico', async () => {
  const p = await novaPagina()
  await responder(p, CASO)
  await ir(p, '/resultado')
  await ir(p, '/')
  await p.getByRole('link', { name: 'Ver resultado' }).waitFor()
  await p.getByRole('button', { name: 'Fazer novo diagnóstico' }).click()
  await p.waitForURL(/#\/diagnostico/)
  assert.match(await p.locator('main').innerText(), /0\/30/)
  await ir(p, '/')
  assert.ok(await p.getByRole('link', { name: 'Começar diagnóstico' }).isVisible(), 'novo começa zerado')
  await ir(p, '/historico')
  assert.match(await p.locator('h2').filter({ hasText: 'Seus diagnósticos' }).innerText(), /\(2\)/)
  assert.match(await corpo(p), /30\/30/)
  await p.context().close()
})
