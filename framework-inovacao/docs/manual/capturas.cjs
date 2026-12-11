// Gera as capturas de tela anotadas usadas no manual.
// Uso: node docs/manual/capturas.cjs   (com a plataforma servida em http://localhost:4174;
// MANUAL_URL sobrescreve o endereço). Todos os dados são fictícios e injetados no localStorage.
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

const BASE = (process.env.MANUAL_URL || 'http://localhost:4174').replace(/\/$/, '')
const IMG = path.join(__dirname, 'img')
fs.mkdirSync(IMG, { recursive: true })

// ---------- dados fictícios ----------
const MATRIZ_A = [
  [3, 3, 2, 3, 3],
  [2, 2, 2, 3, 3],
  [4, 3, 3, 4, 4],
  [2, 3, 2, 3, 3],
  [3, 4, 2, 3, 4],
  [2, 3, 3, 2, 3],
]
const MATRIZ_A2 = [
  [4, 3, 3, 4, 4],
  [3, 3, 3, 4, 3],
  [4, 4, 4, 4, 5],
  [3, 3, 3, 4, 4],
  [3, 4, 3, 4, 4],
  [3, 3, 4, 3, 4],
]
const MATRIZ_B = [
  [5, 4, 4, 3, 5],
  [3, 3, 2, 4, 3],
  [4, 4, 5, 3, 4],
  [2, 1, 2, 3, 2],
  [3, 4, 2, 3, 3],
  [3, 3, 4, 2, 3],
]
const MATRIZ_C = [
  [3, 4, 3, 3, 4],
  [3, 3, 3, 3, 4],
  [4, 4, 3, 4, 4],
  [3, 3, 3, 3, 3],
  [4, 3, 3, 3, 4],
  [3, 4, 3, 3, 4],
]

function respostas(matriz, ate = 30) {
  const r = {}
  let n = 0
  matriz.forEach((linha, d) =>
    linha.forEach((v, i) => {
      if (n++ < ate) r[`D${d + 1}.${i + 1}`] = v
    }),
  )
  return r
}

function diag(id, empresa, matriz, data, ate = 30) {
  return {
    id,
    versaoFramework: '1.0',
    criadoEm: data,
    atualizadoEm: data,
    empresa: { nome: '', setor: '', porte: '', municipio: '', uf: '', respondente: '', cargo: '', ...empresa },
    respostas: respostas(matriz, ate),
    concluido: ate === 30,
  }
}

const EXEMPLO = diag('exemplo-0001', { nome: 'Empresa Exemplo', setor: 'Serviços', porte: 'Pequena empresa', municipio: 'Rio Verde', uf: 'GO', respondente: 'Maria Silva', cargo: 'Sócia-gerente' }, MATRIZ_B, '2026-11-20T14:00:00.000Z')

const HIST = [
  diag('hist-a-nov', { nome: 'Empresa A', setor: 'Comércio', porte: 'Pequena empresa' }, MATRIZ_A2, '2026-11-18T14:00:00.000Z'),
  diag('hist-b', { nome: 'Empresa B', setor: 'Serviços', porte: 'Microempresa' }, MATRIZ_B, '2026-09-02T14:00:00.000Z'),
  diag('hist-c', { nome: 'Empresa C', setor: 'Indústria', porte: 'Média empresa' }, MATRIZ_C, '2026-07-15T14:00:00.000Z', 17),
  diag('hist-a-mar', { nome: 'Empresa A', setor: 'Comércio', porte: 'Pequena empresa' }, MATRIZ_A, '2026-03-10T14:00:00.000Z'),
]

// Painel: oito empresas fictícias, com variação de notas.
function variar(base, desloca) {
  return base.map((l, d) => l.map((v, i) => Math.max(1, Math.min(5, v + desloca[(d * 5 + i) % desloca.length]))))
}
const PAINEL = [
  diag('p1', { nome: 'Empresa A', setor: 'Comércio', porte: 'Pequena empresa', municipio: 'Rio Verde' }, MATRIZ_A2, '2026-11-01T12:00:00.000Z'),
  diag('p2', { nome: 'Empresa B', setor: 'Serviços', porte: 'Microempresa', municipio: 'Rio Verde' }, MATRIZ_B, '2026-11-02T12:00:00.000Z'),
  diag('p3', { nome: 'Empresa C', setor: 'Indústria', porte: 'Média empresa', municipio: 'Jataí' }, MATRIZ_C, '2026-11-03T12:00:00.000Z'),
  diag('p4', { nome: 'Empresa D', setor: 'Agronegócio e agroindústria', porte: 'Pequena empresa', municipio: 'Rio Verde' }, variar(MATRIZ_A, [-1, 0, 0, -1, 1]), '2026-11-04T12:00:00.000Z'),
  diag('p5', { nome: 'Empresa E', setor: 'Tecnologia', porte: 'Microempresa', municipio: 'Rio Verde' }, variar(MATRIZ_B, [1, 0, 1, 0, 0, -1]), '2026-11-05T12:00:00.000Z'),
  diag('p6', { nome: 'Empresa F', setor: 'Comércio', porte: 'Microempresa', municipio: 'Montividiu' }, variar(MATRIZ_A, [-1, -1, 0, 0, -1]), '2026-11-06T12:00:00.000Z'),
  diag('p7', { nome: 'Empresa G', setor: 'Serviços', porte: 'Pequena empresa', municipio: 'Rio Verde' }, variar(MATRIZ_C, [0, 1, 0, 1, 0, 0, -1]), '2026-11-07T12:00:00.000Z'),
  diag('p8', { nome: 'Empresa H', setor: 'Agronegócio e agroindústria', porte: 'Média empresa', municipio: 'Santa Helena' }, variar(MATRIZ_B, [-1, 0, 0, 1]), '2026-11-08T12:00:00.000Z'),
  diag('p9', { nome: 'Empresa I', setor: 'Indústria', porte: 'Pequena empresa', municipio: 'Rio Verde' }, MATRIZ_A, '2026-11-09T12:00:00.000Z', 22),
]

// ---------- marcadores ----------
// m = { sel, n, idx?, txt?, pos?: 'esq'|'dir'|'baixo' }. Sem retângulo se não achar o elemento.
async function marcar(p, marcas) {
  const faltou = await p.evaluate((ms) => {
    document.querySelectorAll('.__marca').forEach((e) => e.remove())
    const perdidos = []
    for (const m of ms) {
      let lista = Array.from(document.querySelectorAll(m.sel))
      if (m.txt) lista = lista.filter((e) => e.textContent.includes(m.txt))
      const el = lista[m.idx || 0]
      if (!el) {
        perdidos.push(m.sel + (m.txt ? ` [${m.txt}]` : ''))
        continue
      }
      const r = el.getBoundingClientRect()
      const cx = document.createElement('div')
      cx.className = '__marca'
      cx.style.cssText = `position:fixed;left:${r.left - 5}px;top:${r.top - 5}px;width:${r.width + 10}px;height:${r.height + 10}px;border:2.5px solid #d6336c;border-radius:12px;z-index:99998;pointer-events:none;box-shadow:0 0 0 3px rgba(214,51,108,.18)`
      const n = document.createElement('div')
      n.className = '__marca'
      n.textContent = m.n
      const px = m.pos === 'dir' || m.pos === 'dirbaixo' ? r.right + 2 : r.left - 40
      const py = m.pos === 'baixo' || m.pos === 'dirbaixo' ? r.bottom - 10 : r.top - 10
      n.style.cssText = `position:fixed;left:${Math.max(4, px)}px;top:${Math.max(4, py)}px;width:30px;height:30px;border-radius:50%;background:#d6336c;color:#fff;font:700 15px/30px Inter,system-ui,sans-serif;text-align:center;z-index:99999;box-shadow:0 2px 8px rgba(0,0,0,.3);pointer-events:none`
      document.body.append(cx, n)
    }
    return perdidos
  }, marcas)
  if (faltou.length) console.warn('  AVISO: marcador sem elemento:', faltou.join(', '))
}

;(async () => {
  const b = await chromium.launch({ args: ['--lang=pt-BR'] })
  const novoCtx = async (extra = {}) =>
    b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, locale: 'pt-BR', ...extra })

  // Prepara um contexto: abre a plataforma e grava os dados no localStorage.
  async function preparar(ctx, { lista = [], atual = null, painel = null } = {}) {
    const p = await ctx.newPage()
    await p.goto(`${BASE}/#/sobre`, { waitUntil: 'networkidle' })
    await p.evaluate(
      ([l, a, pn]) => {
        localStorage.clear()
        if (l.length) localStorage.setItem('inovapme:diagnosticos', JSON.stringify(l))
        if (a) localStorage.setItem('inovapme:atual', a)
        if (pn) localStorage.setItem('inovapme:painel', JSON.stringify(pn))
      },
      [lista, atual, painel],
    )
    return p
  }
  const ir = async (p, rota) => {
    await p.goto(`${BASE}/#${rota}`, { waitUntil: 'networkidle' })
    await p.reload({ waitUntil: 'networkidle' })
    await p.waitForSelector('h1')
    await p.evaluate(() => window.scrollTo(0, 0))
    await p.waitForTimeout(500)
  }
  // Rola para que o topo do elemento fique a `folga` px do alto da janela.
  const rolar = async (p, sel, txt, folga = 70) => {
    await p.evaluate(([s, t, f]) => {
      let l = Array.from(document.querySelectorAll(s))
      if (t) l = l.filter((e) => e.textContent.includes(t))
      const el = l[0]
      if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - f)
    }, [sel, txt || '', folga])
    await p.waitForTimeout(350)
  }
  const foto = async (p, nome, marcas = []) => {
    await marcar(p, marcas)
    await p.screenshot({ path: path.join(IMG, nome + '.jpg'), type: 'jpeg', quality: 88 })
    await marcar(p, [])
    console.log('ok', nome)
  }

  // 1) Início e diagnóstico em andamento (contexto A)
  {
    const ctx = await novoCtx()
    const p = await preparar(ctx, {})
    await ir(p, '/')
    await foto(p, '01-inicio', [
      { sel: '.cabecalho .marca', n: 1 },
      { sel: '.menu', n: 2 },
      { sel: '.acoes', n: 3 },
      { sel: '.bloco-conteudo', n: 4 },
    ])
    await rolar(p, '.bloco-conteudo h2', 'As seis dimensões', 20)
    await foto(p, '02-inicio-dimensoes', [
      { sel: '.grade', n: 1 },
      { sel: '.recolhivel summary', n: 2, pos: 'dir' },
    ])
    await p.getByRole('link', { name: 'Começar diagnóstico' }).click().catch(() => {})
    await ir(p, '/diagnostico?passo=0')
    await p.fill('#emp-nome', 'Empresa Exemplo')
    await p.selectOption('#emp-setor', 'Serviços')
    await p.selectOption('#emp-porte', 'Pequena empresa')
    await p.fill('#emp-municipio', 'Rio Verde')
    await p.selectOption('#emp-uf', 'GO')
    await p.fill('#emp-respondente', 'Maria Silva')
    await p.fill('#emp-cargo', 'Sócia-gerente')
    await foto(p, '03-diagnostico-empresa', [
      { sel: '.progresso', n: 1 },
      { sel: 'nav[aria-label="Passos do diagnóstico"]', n: 2 },
      { sel: '.campos-grade', n: 3 },
      { sel: '.acoes', idx: 0, n: 4, pos: 'baixo' },
    ])
    // Passo 1 completo e passo 2 parcial, com "Como pontuar" aberto.
    for (let i = 0; i < 5; i++) await (async () => { await ir(p, '/diagnostico?passo=1'); await p.click(`label[for="D1.${i + 1}-${MATRIZ_B[0][i]}"]`) })()
    await ir(p, '/diagnostico?passo=2')
    for (let i = 0; i < 3; i++) await p.click(`label[for="D2.${i + 1}-${MATRIZ_B[1][i]}"]`)
    await p.click('details.como-pontuar summary')
    await p.waitForTimeout(300)
    await rolar(p, 'details.como-pontuar', '', 120)
    await foto(p, '04-diagnostico-dimensao', [
      { sel: 'details.como-pontuar', n: 1 },
      { sel: '.indicador', idx: 0, n: 2 },
      { sel: '.notas', idx: 0, n: 3, pos: 'dir' },
    ])
    await rolar(p, '.indicador', '', 520)
    await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await p.waitForTimeout(300)
    await foto(p, '05-diagnostico-navegacao', [
      { sel: '.indicador', idx: 4, n: 1 },
      { sel: '.navegacao', n: 2 },
    ])
    await ctx.close()
  }

  // 2) Bloqueio com 29/30
  {
    const ctx = await novoCtx()
    const d = diag('bloq-1', { nome: 'Empresa Exemplo', setor: 'Serviços', porte: 'Pequena empresa' }, MATRIZ_B, '2026-11-20T14:00:00.000Z', 29)
    const p = await preparar(ctx, { lista: [d], atual: d.id })
    await ir(p, '/diagnostico?passo=6')
    await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await p.waitForTimeout(300)
    await foto(p, '06-bloqueio-resultado', [
      { sel: '.aviso-alerta', n: 1 },
      { sel: '.faltas .botao', n: 2, pos: 'dir' },
      { sel: '.navegacao .botao-primario', n: 3 },
    ])
    await ctx.close()
  }

  // 3) Resultado
  {
    const ctx = await novoCtx()
    const p = await preparar(ctx, { lista: [EXEMPLO], atual: EXEMPLO.id })
    await ir(p, '/resultado')
    await foto(p, '07-resultado-topo', [
      { sel: '.meta-resultado', n: 1 },
      { sel: '.acoes', n: 2 },
      { sel: '.valor-geral', n: 3 },
      { sel: 'h2.estagio', n: 4, pos: 'baixo' },
    ])
    await rolar(p, '.grade-resultado', '', 20)
    await foto(p, '08-resultado-radar', [
      { sel: '.radar-caixa', n: 1 },
      { sel: '.tabela-dimensoes', n: 2 },
    ])
    await rolar(p, '.tabela-faixas', '', 120)
    await foto(p, '09-resultado-faixas', [
      { sel: '.tabela-faixas', n: 1 },
      { sel: 'tr.faixa-atual', n: 2, pos: 'dir' },
    ])
    await rolar(p, '.cartao-titulo', 'Ponto mais forte', 20)
    await foto(p, '10-resultado-prioridades', [
      { sel: '.cartao', txt: 'Ponto mais forte', idx: 0, n: 1 },
      { sel: '.cartao', txt: 'Ponto que mais precisa', idx: 0, n: 2 },
      { sel: '.prioridades', n: 3 },
    ])
    await rolar(p, '.cartao-titulo', 'Pontos de atenção', 20)
    await foto(p, '11-resultado-atencao', [{ sel: '.atencao-grupo', idx: 0, n: 1 }, { sel: '.atencao-grupo', idx: 1, n: 2 }])
    await ctx.close()
  }

  // 4) Histórico
  {
    const ctx = await novoCtx()
    const p = await preparar(ctx, { lista: HIST, atual: HIST[0].id })
    await ir(p, '/historico')
    await foto(p, '12-historico-lista', [
      { sel: '.cartao', idx: 0, n: 1 },
      { sel: '.item-hist', idx: 0, n: 2, pos: 'dir' },
      { sel: '.item-hist .escolha', idx: 0, n: 3 },
      { sel: '.item-hist .hist-acoes', idx: 0, n: 4, pos: 'dir' },
    ])
    await rolar(p, '.item-hist', '', 40)
    await foto(p, '12b-historico-lista-incompleta', [
      { sel: '.item-hist', idx: 2, n: 1 },
      { sel: '.rotulo-escolha', n: 2 },
      { sel: '.item-hist .botao-secundario', txt: 'Continuar', idx: 0, n: 3, pos: 'dirbaixo' },
    ])
    await p.locator('.item-hist input[type=checkbox]').nth(0).check()
    await p.locator('.item-hist input[type=checkbox]').nth(3).check()
    await p.waitForTimeout(400)
    await rolar(p, 'h2', 'Comparar dois', 20)
    await foto(p, '13-historico-comparacao', [
      { sel: '.cartao[aria-live]', n: 1 },
      { sel: '.radar-caixa', n: 2 },
      { sel: 'table', txt: 'Pontuação geral', idx: 0, n: 3 },
    ])
    await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await p.waitForTimeout(300)
    await foto(p, '14-historico-diferenca', [{ sel: '.delta', idx: 0, n: 1, pos: 'dir' }, { sel: '.cartao[aria-live] .tabela-rolagem tbody tr:last-child', n: 2, pos: 'dir' }])
    await ctx.close()
  }

  // 5) Painel
  {
    const ctx = await novoCtx()
    const p = await preparar(ctx, { lista: HIST.slice(0, 3), painel: PAINEL })
    await ir(p, '/painel')
    await foto(p, '15-painel-importacao', [
      { sel: '.campo-arquivo', n: 1 },
      { sel: '.acoes .botao-secundario', idx: 0, n: 2 },
      { sel: '.acoes .botao-perigo', idx: 0, n: 3, pos: 'dir' },
      { sel: '.cartao', txt: 'Filtros', idx: 0, n: 4 },
    ])
    await rolar(p, '.kpis', '', 20)
    await foto(p, '16-painel-cartoes', [
      { sel: '.kpis .cartao', idx: 0, n: 1 },
      { sel: '.kpis .cartao', idx: 1, n: 2 },
      { sel: '.kpis .cartao', idx: 2, n: 3 },
      { sel: '.barras', n: 4 },
    ])
    await rolar(p, '.duas-colunas', '', 20)
    await foto(p, '17-painel-radar', [{ sel: '.duas-colunas .radar-caixa', n: 1 }, { sel: '.duas-colunas .tabela-rolagem', n: 2 }])
    await rolar(p, 'h2', 'Empresas', 20)
    await p.getByRole('button', { name: /Geral/ }).click()
    await p.waitForTimeout(300)
    await foto(p, '18-painel-tabela', [{ sel: '.tabela-painel thead', n: 1 }, { sel: '.tabela-painel tbody', n: 2 }])
    await rolar(p, 'h2', 'Indicadores mais frágeis', 20)
    await foto(p, '19-painel-frageis', [{ sel: '.frageis', n: 1, pos: 'dir' }, { sel: '.fragil-media', idx: 0, n: 2 }])
    await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await p.waitForTimeout(300)
    await foto(p, '20-painel-botoes', [{ sel: '.acoes .botao-secundario', txt: '30 indicadores', n: 1 }, { sel: '.acoes .botao-primario', txt: 'CSV', n: 2 }])
    await p.getByRole('button', { name: /Ver todos os 30/ }).click().catch(() => {})
    await p.selectOption('#f-setor', 'Comércio').catch(() => {})
    await rolar(p, '.cartao', 'Filtros', 40).catch(() => {})
    await p.evaluate(() => window.scrollTo(0, 0))
    await p.waitForTimeout(400)
    await rolar(p, '.kpis', '', 160)
    await foto(p, '21-painel-filtro', [{ sel: '.filtros', n: 1 }, { sel: '.kpis', n: 2 }])
    await ctx.close()
  }

  // 6) Sobre
  {
    const ctx = await novoCtx()
    const p = await preparar(ctx, {})
    await ir(p, '/sobre')
    await foto(p, '22-sobre', [
      { sel: '.bloco-conteudo', idx: 0, n: 1 },
      { sel: '.bloco-conteudo', idx: 1, n: 2 },
    ])
    await rolar(p, '.bloco-conteudo h2', 'Manual', 30)
    await foto(p, '23-sobre-manual', [{ sel: '.bloco-conteudo', txt: 'Manual de utilização (PDF)', idx: 0, n: 1 }, { sel: '.rodape a', n: 2 }])
    await ctx.close()
  }

  // 7) Celular
  {
    const cel = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }
    const ctx = await novoCtx(cel)
    const d = diag('cel-1', { nome: 'Empresa Exemplo' }, MATRIZ_B, '2026-11-20T14:00:00.000Z', 12)
    const p = await preparar(ctx, { lista: [d], atual: d.id })
    await ir(p, '/diagnostico?passo=3')
    await foto(p, '24-celular-diagnostico')
    await p.click('.menu-botao')
    await p.waitForTimeout(400)
    await foto(p, '25-celular-menu')
    await ctx.close()
    const ctx2 = await novoCtx(cel)
    const p2 = await preparar(ctx2, { lista: [EXEMPLO], atual: EXEMPLO.id })
    await ir(p2, '/resultado')
    await foto(p2, '26-celular-resultado')
    await ctx2.close()
  }

  await b.close()
})()
