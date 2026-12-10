// Histórico: diagnósticos deste aparelho, importação, comparação entre dois.
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { DIMENSOES } from '../dados/framework.js'
import { Aviso, Botao, Cartao } from '../components/ui.jsx'
import Radar from '../components/Radar.jsx'
import { classificar, formatarNota, pontuacaoGeral, progresso, resumo } from '../lib/calculo.js'
import { listar, novoDiagnostico, useDiagnosticos } from '../lib/armazenamento.js'
import { baixarArquivo, exportarJSON, importarJSON, paraCSV } from '../lib/exportacao.js'
import { diferenca } from '../lib/agregacao.js'
import './painel.css'

// Grava o importado preservando atualizadoEm (salvar() o sobrescreveria com "agora", o que
// bagunçaria datas e a ordem da comparação). Mesma chave/evento de armazenamento.js.
function guardarImportado(diag) {
  const lista = listar()
  const pos = lista.findIndex((d) => d.id === diag.id)
  if (pos >= 0) lista[pos] = diag
  else lista.push(diag)
  try {
    window.localStorage.setItem('inovapme:diagnosticos', JSON.stringify(lista))
  } catch {
    return false
  }
  window.dispatchEvent(new Event('inovapme:mudou'))
  return true
}

export function formatarData(iso) {
  const t = new Date(iso)
  if (!iso || Number.isNaN(t.getTime())) return '—'
  return t.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

const nomeDe = (d) => d.empresa?.nome?.trim() || 'Sem nome'

function nomeArquivo(d, ext) {
  const base = nomeDe(d).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'diagnostico'
  return `diagnostico-${base}.${ext}`
}

/** Variação com seta, sinal e vírgula (B − A). */
export function Delta({ valor }) {
  if (valor === null || valor === undefined) return <span className="delta delta-igual">—</span>
  const arred = Math.round(valor * 100) / 100
  if (arred === 0) return <span className="delta delta-igual">= 0,00</span>
  const sobe = arred > 0
  return (
    <span className={'delta ' + (sobe ? 'delta-sobe' : 'delta-desce')}>
      <span aria-hidden="true">{sobe ? '↑' : '↓'}</span> {sobe ? '+' : '−'}
      {formatarNota(Math.abs(arred))}
      <span className="sr-only">{sobe ? ' (melhorou)' : ' (piorou)'}</span>
    </span>
  )
}

export default function Historico() {
  const navegar = useNavigate()
  const { diagnosticos, excluir, definirAtual } = useDiagnosticos()
  const [mensagens, setMensagens] = useState([])
  const [comparar, setComparar] = useState([])

  const lista = useMemo(
    () => [...diagnosticos].sort((a, b) => String(b.atualizadoEm || '').localeCompare(String(a.atualizadoEm || ''))),
    [diagnosticos],
  )

  const abrir = (d) => {
    definirAtual(d.id)
    navegar('/resultado?id=' + encodeURIComponent(d.id))
  }
  const continuar = (d) => {
    definirAtual(d.id)
    navegar('/diagnostico')
  }
  const remover = (d) => {
    if (window.confirm(`Excluir o diagnóstico de "${nomeDe(d)}"? Esta ação não pode ser desfeita.`)) {
      excluir(d.id)
      setComparar((c) => c.filter((x) => x !== d.id))
    }
  }

  async function importar(e) {
    const arquivos = Array.from(e.target.files || [])
    e.target.value = ''
    const novas = []
    for (const arq of arquivos) {
      let texto
      try {
        texto = await arq.text()
      } catch {
        novas.push({ ok: false, texto: `${arq.name}: não foi possível ler o arquivo.` })
        continue
      }
      const r = importarJSON(texto)
      if (!r.ok) {
        novas.push({ ok: false, texto: `${arq.name}: ${r.erro}` })
        continue
      }
      let diag = r.diagnostico
      let como = 'importado'
      const existe = diagnosticos.some((x) => x.id === diag.id)
      if (existe) {
        const substituir = window.confirm(
          `Já existe neste aparelho um diagnóstico com o mesmo identificador ("${nomeDe(diag)}").\n\nOK = substituir o existente.\nCancelar = importar como uma cópia nova.`,
        )
        if (!substituir) {
          diag = { ...diag, id: novoDiagnostico().id }
          como = 'importado como cópia'
        } else como = 'substituído'
      }
      if (!guardarImportado(diag)) {
        novas.push({ ok: false, texto: `${arq.name}: não foi possível gravar neste aparelho (armazenamento cheio ou bloqueado).` })
        continue
      }
      novas.push({ ok: true, texto: `${arq.name}: ${nomeDe(diag)} ${como} com sucesso.` })
    }
    setMensagens(novas)
  }

  const alternar = (id) =>
    setComparar((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 2 ? c : [...c, id]))

  const par = comparar
    .map((id) => diagnosticos.find((d) => d.id === id))
    .filter(Boolean)
    .sort((a, b) => String(a.atualizadoEm).localeCompare(String(b.atualizadoEm)))

  const rotulo = (d) => `${nomeDe(d)} (${formatarData(d.atualizadoEm)})`
  const dif = par.length === 2 ? diferenca(par[0], par[1]) : null

  return (
    <>
      <h1>Histórico</h1>
      <p className="sub">Diagnósticos guardados neste aparelho. Nada é enviado para fora do navegador.</p>

      <Cartao titulo="Importar diagnósticos">
        <p>Escolha um ou mais arquivos <strong>.json</strong> exportados por esta plataforma (por exemplo, de outro aparelho).</p>
        <div className="campo-arquivo">
          <label htmlFor="importar-json" className="sr-only">Importar arquivos de diagnóstico (.json)</label>
          <input id="importar-json" type="file" accept=".json,application/json" multiple onChange={importar} />
        </div>
        {mensagens.length > 0 && (
          <ul className="msgs" aria-live="polite">
            {mensagens.map((m, i) => (
              <li key={i} className={m.ok ? 'ok' : 'erro'}>
                <strong>{m.ok ? 'Sucesso. ' : 'Erro. '}</strong>
                {m.texto}
              </li>
            ))}
          </ul>
        )}
      </Cartao>

      {lista.length === 0 ? (
        <Cartao titulo="Nenhum diagnóstico por aqui ainda">
          <p>Quando você fizer um autodiagnóstico, ele aparecerá nesta lista. Também é possível importar arquivos acima.</p>
          <Botao para="/diagnostico">Começar diagnóstico</Botao>
        </Cartao>
      ) : (
        <>
          <div className="acoes">
            <Botao variacao="secundario" onClick={() => baixarArquivo('diagnosticos-todos.csv', paraCSV(lista), 'text/csv;charset=utf-8')}>
              Baixar CSV de todos
            </Botao>
          </div>
          <h2>Seus diagnósticos ({lista.length})</h2>
          <p className="sub">Para acompanhar a evolução, marque dois diagnósticos completos (por exemplo, antes e depois de 6 a 12 meses).</p>
          <ul className="lista-hist">
            {lista.map((d) => {
              const p = progresso(d.respostas)
              const geral = pontuacaoGeral(d.respostas)
              const faixa = classificar(geral)
              const marcado = comparar.includes(d.id)
              const idCheck = 'cmp-' + d.id
              return (
                <li key={d.id} className={'item-hist' + (marcado ? ' selecionado' : '')}>
                  <div className="escolha">
                    <input
                      id={idCheck}
                      type="checkbox"
                      checked={marcado}
                      disabled={!p.completo || (!marcado && comparar.length >= 2)}
                      onChange={() => alternar(d.id)}
                    />
                    <label htmlFor={idCheck} className="sr-only">Comparar {nomeDe(d)}</label>
                  </div>
                  <div>
                    <h3>{nomeDe(d)}</h3>
                    <div className="hist-meta">
                      <span>Atualizado em <strong>{formatarData(d.atualizadoEm)}</strong></span>
                      <span>Progresso <strong>{p.respondidos}/{p.total}</strong></span>
                      <span>Pontuação <strong>{formatarNota(geral)}</strong></span>
                      <span>Estágio <strong>{faixa ? faixa.estagio : 'Incompleto'}</strong></span>
                    </div>
                    {!p.completo && <span className="rotulo-escolha">Complete os 30 indicadores para poder comparar.</span>}
                    <div className="hist-acoes">
                      <Botao variacao="primario" onClick={() => abrir(d)} aria-label={`Abrir resultado de ${nomeDe(d)}`}>Abrir resultado</Botao>
                      {!p.completo && (
                        <Botao variacao="secundario" onClick={() => continuar(d)} aria-label={`Continuar diagnóstico de ${nomeDe(d)}`}>Continuar</Botao>
                      )}
                      <Botao
                        variacao="secundario"
                        onClick={() => baixarArquivo(nomeArquivo(d, 'json'), exportarJSON(d), 'application/json;charset=utf-8')}
                        aria-label={`Baixar JSON de ${nomeDe(d)}`}
                      >
                        Baixar JSON
                      </Botao>
                      <Botao variacao="perigo" onClick={() => remover(d)} aria-label={`Excluir diagnóstico de ${nomeDe(d)}`}>Excluir</Botao>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>

          <h2>Comparar dois diagnósticos</h2>
          {par.length < 2 ? (
            <Aviso>Marque dois diagnósticos completos na lista ({comparar.length}/2 escolhidos) para ver os radares sobrepostos e a diferença por dimensão.</Aviso>
          ) : (
            <Cartao titulo="Evolução entre os dois diagnósticos" aria-live="polite">
              <p className="sub">Diferença = mais recente menos mais antigo. Seta para cima indica melhora.</p>
              <div className="radar-caixa">
              <Radar
                titulo="Comparação dos radares"
                series={par.map((d) => ({ rotulo: rotulo(d), valores: resumo(d.respostas).medias }))}
              />
              </div>
              <div className="tabela-rolagem">
                <table>
                  <caption className="sr-only">Diferença por dimensão</caption>
                  <thead>
                    <tr>
                      <th scope="col">Dimensão</th>
                      <th scope="col" className="num">{rotulo(par[0])}</th>
                      <th scope="col" className="num">{rotulo(par[1])}</th>
                      <th scope="col">Diferença</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DIMENSOES.map((dim) => (
                      <tr key={dim.id}>
                        <th scope="row">{dim.nomeCurto}</th>
                        <td>{formatarNota(resumo(par[0].respostas).medias[dim.id])}</td>
                        <td>{formatarNota(resumo(par[1].respostas).medias[dim.id])}</td>
                        <td><Delta valor={dif[dim.id]} /></td>
                      </tr>
                    ))}
                    <tr>
                      <th scope="row">Pontuação geral</th>
                      <td><strong>{formatarNota(resumo(par[0].respostas).geral)}</strong></td>
                      <td><strong>{formatarNota(resumo(par[1].respostas).geral)}</strong></td>
                      <td><Delta valor={dif.geral} /></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </Cartao>
          )}
        </>
      )}
    </>
  )
}
