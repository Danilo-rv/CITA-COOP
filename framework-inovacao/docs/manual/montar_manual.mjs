// Monta docs/manual/manual.html a partir de manual.fonte.html, trocando os marcadores
// <!--ESCALA-->, <!--FAIXAS-->, <!--DIMENSOES-->, <!--ANEXO_A-->, <!--ANEXO_B--> por HTML gerado
// diretamente de src/dados/framework.js (os textos do instrumento não são digitados à mão).
// Uso (a partir de framework-inovacao/): node docs/manual/montar_manual.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CREDITOS, DIMENSOES, ESCALA, FAIXAS, TOTAL_INDICADORES, VERSAO_FRAMEWORK } from '../../src/dados/framework.js'

const aqui = dirname(fileURLToPath(import.meta.url))
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const escala = `<table class="escala-tab">
<thead><tr><th>Nota</th><th>Rótulo</th><th>O que significa</th></tr></thead>
<tbody>
${ESCALA.map((e) => `<tr><td>${e.valor}</td><td><b>${esc(e.rotulo)}</b></td><td>${esc(e.descricao)}</td></tr>`).join('\n')}
</tbody></table>`

const faixas = `<table>
<thead><tr><th style="width:24%">Nota geral</th><th style="width:22%">Estágio</th><th>O que a plataforma diz</th></tr></thead>
<tbody>
${FAIXAS.map((f) => `<tr><td><b>${esc(f.rotuloFaixa)}</b></td><td class="faixa-nome">${esc(f.estagio)}</td><td>${esc(f.texto)}</td></tr>`).join('\n')}
</tbody></table>`

const dimensoes = `<ol>
${DIMENSOES.map((d) => `<li><b>${esc(d.nome)}</b></li>`).join('\n')}
</ol>`

const anexoA = `<h2>A.1 Escala de pontuação</h2>
${escala}
<h2>A.2 Os ${TOTAL_INDICADORES} indicadores, por dimensão</h2>
${DIMENSOES.map(
  (d) => `<div class="anexo-dim">
<h3>Dimensão ${d.numero} — ${esc(d.nome)}</h3>
<table>
<thead><tr><th>Código</th><th>Indicador</th></tr></thead>
<tbody>
${d.indicadores.map((i) => `<tr><td class="cod">${i.id}</td><td>${esc(i.texto)}</td></tr>`).join('\n')}
</tbody></table>
</div>`,
).join('\n')}`

const caixas = [1, 2, 3, 4, 5].map(() => '<td class="c">&#9744;</td>').join('')
const anexoB = `<div class="papel">
${DIMENSOES.map(
  (d, k) => `<div class="dim${k === 3 ? ' quebra' : ''}">
<h3>Dimensão ${d.numero} — ${esc(d.nome)}</h3>
<table>
<thead><tr><th>Cód.</th><th>Indicador</th>${ESCALA.map((e) => `<th>${e.valor}</th>`).join('')}</tr></thead>
<tbody>
${d.indicadores.map((i) => `<tr><td class="id">${i.id}</td><td>${esc(i.texto)}</td>${caixas}</tr>`).join('\n')}
<tr class="soma"><td colspan="7">Soma das 5 notas: <span class="linha"></span> &divide; 5 = <b>média da dimensão ${d.numero}:</b> <span class="linha"></span></td></tr>
</tbody></table>
</div>`,
).join('\n')}
<div class="geral quebra">
<h3>Resumo das médias</h3>
<table>
<thead><tr><th>Dimensão</th><th style="width:34mm">Média (de 1 a 5)</th></tr></thead>
<tbody>
${DIMENSOES.map((d) => `<tr><td>${d.numero}. ${esc(d.nome)}</td><td></td></tr>`).join('\n')}
<tr class="soma"><td>Soma das 6 médias &divide; 6 = <b>nota geral</b></td><td></td></tr>
</tbody></table>
<h3>Em que estágio está a nota geral?</h3>
<table>
<thead><tr><th>Nota geral</th><th>Estágio</th><th style="width:12mm">Marque</th></tr></thead>
<tbody>
${FAIXAS.map((f) => `<tr><td>${esc(f.rotuloFaixa)}</td><td>${esc(f.estagio)}</td><td class="c">&#9744;</td></tr>`).join('\n')}
</tbody></table>
</div>
</div>`

const trocas = {
  ESCALA: escala,
  FAIXAS: faixas,
  DIMENSOES: dimensoes,
  ANEXO_A: anexoA,
  ANEXO_B: anexoB,
  AUTOR: esc(CREDITOS.autor),
  ORIENTADORA: esc(CREDITOS.orientadora),
  PROGRAMA: esc(CREDITOS.programa),
  ANO: String(CREDITOS.ano),
  TITULO_DISSERTACAO: esc(CREDITOS.titulo),
  VERSAO_FRAMEWORK: esc(VERSAO_FRAMEWORK),
}

let html = readFileSync(join(aqui, 'manual.fonte.html'), 'utf8')
for (const [k, v] of Object.entries(trocas)) html = html.split(`<!--${k}-->`).join(v)
const sobra = html.match(/<!--[A-Z_]+-->/g)
if (sobra) throw new Error('Marcadores sem troca: ' + sobra.join(', '))
writeFileSync(join(aqui, 'manual.html'), html)
console.log('manual.html gerado')
