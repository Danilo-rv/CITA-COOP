// Converte docs/manual/manual.html em docs/manual/Manual_Diagnostico_Inovacao_PME.pdf
// (A4, fundos impressos, rodapé com o título e "página / total").
// Uso (a partir de framework-inovacao/): node docs/manual/gerar_pdf.cjs
const { chromium } = require('playwright')
const path = require('path')

const TITULO = 'Manual de utilização — Diagnóstico de Inovação para PMEs'
const ENTRADA = path.join(__dirname, 'manual.html')
const SAIDA = path.join(__dirname, 'Manual_Diagnostico_Inovacao_PME.pdf')

;(async () => {
  const b = await chromium.launch()
  const p = await b.newPage()
  await p.goto('file://' + ENTRADA, { waitUntil: 'networkidle' })
  await p.evaluate(() => document.fonts.ready)
  await p.pdf({
    path: SAIDA,
    format: 'A4',
    printBackground: true,
    displayHeaderFooter: true,
    preferCSSPageSize: true,
    headerTemplate: '<span></span>',
    footerTemplate: `<div style="width:100%;font-family:Inter,Arial,sans-serif;font-size:7.5pt;color:#5d737b;padding:0 16mm;display:flex;justify-content:space-between"><span>${TITULO}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`,
  })
  console.log('pdf', SAIDA)
  await b.close()
})()
