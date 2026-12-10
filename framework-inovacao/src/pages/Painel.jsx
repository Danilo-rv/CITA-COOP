// Painel do consultor: consolida vários diagnósticos (JSON importados) de um grupo de PMEs.
import { useEffect, useMemo, useState } from 'react'
import { DIMENSOES, FAIXAS } from '../dados/framework.js'
import { Aviso, Botao, Cartao } from '../components/ui.jsx'
import Radar from '../components/Radar.jsx'
import { classificar, formatarNota, progresso, resumo } from '../lib/calculo.js'
import { useDiagnosticos } from '../lib/armazenamento.js'
import { baixarArquivo, importarJSON, paraCSV } from '../lib/exportacao.js'
import { agregar, deduplicar, filtrar } from '../lib/agregacao.js'
import './painel.css'

const CHAVE = 'inovapme:painel'

function lerPainel() {
  try {
    const l = JSON.parse(window.localStorage.getItem(CHAVE) || '[]')
    return Array.isArray(l) ? l.filter((d) => d && typeof d === 'object' && d.id) : []
  } catch {
    return []
  }
}

const nomeDe = (d) => d.empresa?.nome?.trim() || 'Sem nome'
const pct = (n, total) => (total > 0 ? Math.round((n / total) * 100) : 0)

const COLUNAS = [
  { chave: 'empresa', rotulo: 'Empresa', texto: true },
  { chave: 'setor', rotulo: 'Setor', texto: true },
  { chave: 'porte', rotulo: 'Porte', texto: true },
  { chave: 'municipio', rotulo: 'Município', texto: true },
  ...DIMENSOES.map((d) => ({ chave: d.id, rotulo: d.id, titulo: d.nomeCurto })),
  { chave: 'geral', rotulo: 'Geral' },
  { chave: 'estagio', rotulo: 'Estágio', texto: true },
]

function linha(d) {
  const r = resumo(d.respostas)
  const e = d.empresa || {}
  return {
    id: d.id,
    empresa: nomeDe(d),
    setor: e.setor || '',
    porte: e.porte || '',
    municipio: e.municipio || '',
    ...r.medias,
    geral: r.geral,
    estagio: r.faixa ? r.faixa.estagio : '',
    ordemEstagio: r.geral,
  }
}

export default function Painel() {
  const { diagnosticos: locais } = useDiagnosticos()
  const [painel, setPainel] = useState(lerPainel)
  const [mensagens, setMensagens] = useState([])
  const [setor, setSetor] = useState('')
  const [porte, setPorte] = useState('')
  const [ordem, setOrdem] = useState({ chave: 'empresa', dir: 'asc' })
  const [verTodos, setVerTodos] = useState(false)

  useEffect(() => {
    try {
      window.localStorage.setItem(CHAVE, JSON.stringify(painel))
    } catch {
      /* sem armazenamento: o painel segue só em memória */
    }
  }, [painel])

  async function importar(e) {
    const arquivos = Array.from(e.target.files || [])
    e.target.value = ''
    const novas = []
    const aceitos = []
    for (const arq of arquivos) {
      let texto
      try {
        texto = await arq.text()
      } catch {
        novas.push({ ok: false, texto: `${arq.name}: não foi possível ler o arquivo.` })
        continue
      }
      const r = importarJSON(texto)
      if (r.ok) {
        aceitos.push(r.diagnostico)
        novas.push({ ok: true, texto: `${arq.name}: ${nomeDe(r.diagnostico)} incluído.` })
      } else novas.push({ ok: false, texto: `${arq.name}: ${r.erro}` })
    }
    if (aceitos.length) setPainel((p) => deduplicar([...p, ...aceitos]))
    setMensagens(novas)
  }

  function incluirLocais() {
    setPainel((p) => deduplicar([...p, ...locais]))
    setMensagens([{ ok: true, texto: `${locais.length} diagnóstico(s) deste aparelho incluído(s) no painel.` }])
  }

  function limpar() {
    if (window.confirm('Limpar o painel? Os diagnósticos importados aqui serão removidos do painel (o Histórico deste aparelho não muda).')) {
      setPainel([])
      setMensagens([])
      setSetor('')
      setPorte('')
    }
  }

  const setores = useMemo(() => [...new Set(painel.map((d) => d.empresa?.setor).filter(Boolean))].sort(), [painel])
  const portes = useMemo(() => [...new Set(painel.map((d) => d.empresa?.porte).filter(Boolean))].sort(), [painel])

  const filtrados = useMemo(() => filtrar(painel, { setor, porte }), [painel, setor, porte])
  const ag = useMemo(() => agregar(filtrados), [filtrados])
  const completos = useMemo(() => filtrados.filter((d) => progresso(d.respostas).completo), [filtrados])
  const faixaMedia = classificar(ag.mediaGeral)

  const linhas = useMemo(() => {
    const ls = completos.map(linha)
    const { chave, dir } = ordem
    const col = COLUNAS.find((c) => c.chave === chave)
    const f = dir === 'asc' ? 1 : -1
    return ls.sort((a, b) => {
      const va = chave === 'estagio' ? a.ordemEstagio : a[chave]
      const vb = chave === 'estagio' ? b.ordemEstagio : b[chave]
      if (col?.texto && chave !== 'estagio') {
        // vazios sempre por último
        if (!va && vb) return 1
        if (va && !vb) return -1
        return String(va).localeCompare(String(vb), 'pt-BR') * f
      }
      return (va - vb) * f
    })
  }, [completos, ordem])

  const alternarOrdem = (chave) =>
    setOrdem((o) => (o.chave === chave ? { chave, dir: o.dir === 'asc' ? 'desc' : 'asc' } : { chave, dir: 'asc' }))

  const frageis = verTodos ? ag.mediasIndicador : ag.mediasIndicador.slice(0, 10)

  return (
    <>
      <h1>Painel do consultor</h1>
      <p>
        Pensado para o piloto com várias PMEs (Sebrae, associações). Cada empresa faz o autodiagnóstico, baixa o
        arquivo <strong>.json</strong> do seu resultado e o envia ao consultor, que importa os arquivos aqui para ver o
        retrato do grupo. <strong>Nada sai do navegador:</strong> os dados ficam só neste aparelho.
      </p>

      <Cartao titulo="Dados do painel">
        <div className="campo-arquivo">
          <label htmlFor="painel-json">Importar diagnósticos (.json, um ou mais arquivos)</label>
          <input id="painel-json" type="file" accept=".json,application/json" multiple onChange={importar} />
        </div>
        <div className="acoes">
          <Botao variacao="secundario" onClick={incluirLocais} disabled={locais.length === 0}>
            Incluir os diagnósticos deste aparelho ({locais.length})
          </Botao>
          <Botao variacao="perigo" onClick={limpar} disabled={painel.length === 0}>
            Limpar painel
          </Botao>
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
        <p className="sub">No painel agora: {painel.length} diagnóstico(s).</p>
      </Cartao>

      {painel.length > 0 && (
        <Cartao titulo="Filtros">
          <div className="filtros">
            <div className="campo">
              <label htmlFor="f-setor">Setor</label>
              <select id="f-setor" value={setor} onChange={(e) => setSetor(e.target.value)}>
                <option value="">Todos os setores</option>
                {setores.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="campo">
              <label htmlFor="f-porte">Porte</label>
              <select id="f-porte" value={porte} onChange={(e) => setPorte(e.target.value)}>
                <option value="">Todos os portes</option>
                {portes.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
        </Cartao>
      )}

      {ag.n < 1 ? (
        <Aviso titulo={painel.length === 0 ? 'O painel está vazio' : 'Nenhuma empresa completa neste filtro'}>
          {painel.length === 0 ? (
            <>Importe os arquivos .json dos diagnósticos ou inclua os deste aparelho para ver as médias do grupo.</>
          ) : (
            <>Só diagnósticos com os 30 indicadores respondidos entram nas médias
              {ag.ignorados > 0 ? ` (${ag.ignorados} incompleto(s) ignorado(s))` : ''}. Ajuste os filtros ou importe outros arquivos.</>
          )}
        </Aviso>
      ) : (
        <>
          <div className="kpis">
            <Cartao titulo="Empresas">
              <div className="kpi-valor">{ag.n}</div>
              <p className="kpi-nota">
                {ag.ignorados > 0
                  ? `${ag.ignorados} ignorada(s) por estarem incompletas`
                  : 'Todas com diagnóstico completo'}
              </p>
            </Cartao>
            <Cartao titulo="Média geral">
              <div className="kpi-valor">{formatarNota(ag.mediaGeral)}</div>
              <p className="kpi-nota">Escala de 1 a 5</p>
            </Cartao>
            <Cartao titulo="Estágio da média">
              <div className="kpi-valor" style={{ fontSize: '1.5rem' }}>{faixaMedia ? faixaMedia.estagio : '—'}</div>
              <p className="kpi-nota">{faixaMedia ? `Faixa ${faixaMedia.rotuloFaixa}` : ''}</p>
            </Cartao>
          </div>

          <Cartao titulo="Distribuição por estágio">
            <ul className="barras">
              {FAIXAS.map((f) => {
                const c = ag.distribuicaoEstagios[f.id]
                const p = pct(c, ag.n)
                return (
                  <li key={f.id} className="barra-linha">
                    <span>{f.estagio}</span>
                    <div className="barra-trilho" aria-hidden="true">
                      <div className={'barra-preench est-' + f.id} style={{ width: p + '%' }} />
                    </div>
                    <span className="barra-valor">
                      <strong>{c}</strong> {c === 1 ? 'empresa' : 'empresas'} ({p}%)
                    </span>
                  </li>
                )
              })}
            </ul>
          </Cartao>

          <div className="duas-colunas">
            <Cartao titulo="Radar médio do grupo">
              <div className="radar-caixa"><Radar titulo="Radar médio do grupo" series={[{ rotulo: `Média do grupo (${ag.n} empresas)`, valores: ag.mediasDimensao }]} /></div>
            </Cartao>
            <Cartao titulo="Média por dimensão">
              <div className="tabela-rolagem">
                <table>
                  <thead>
                    <tr><th scope="col">Dimensão</th><th scope="col">Média</th></tr>
                  </thead>
                  <tbody>
                    {DIMENSOES.map((d) => (
                      <tr key={d.id}>
                        <th scope="row">{d.id} · {d.nomeCurto}</th>
                        <td>{formatarNota(ag.mediasDimensao[d.id])}</td>
                      </tr>
                    ))}
                    <tr><th scope="row">Média geral</th><td><strong>{formatarNota(ag.mediaGeral)}</strong></td></tr>
                  </tbody>
                </table>
              </div>
            </Cartao>
          </div>

          <h2>Empresas</h2>
          <p className="sub">Clique no título de uma coluna para ordenar. D1 a D6 são as médias das dimensões.</p>
          <div className="tabela-rolagem">
            <table className="tabela-painel">
              <caption className="sr-only">Diagnósticos completos por empresa</caption>
              <thead>
                <tr>
                  {COLUNAS.map((c) => {
                    const ativo = ordem.chave === c.chave
                    return (
                      <th
                        key={c.chave}
                        scope="col"
                        className={c.texto ? '' : 'num'}
                        aria-sort={ativo ? (ordem.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
                      >
                        <button type="button" className="ordenar" onClick={() => alternarOrdem(c.chave)} title={c.titulo}>
                          {c.rotulo}
                          <span aria-hidden="true">{ativo ? (ordem.dir === 'asc' ? '▲' : '▼') : '↕'}</span>
                          {c.titulo && <span className="sr-only"> ({c.titulo})</span>}
                        </button>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {linhas.map((l) => (
                  <tr key={l.id}>
                    <th scope="row">{l.empresa}</th>
                    <td>{l.setor || '—'}</td>
                    <td>{l.porte || '—'}</td>
                    <td>{l.municipio || '—'}</td>
                    {DIMENSOES.map((d) => <td key={d.id} className="num">{formatarNota(l[d.id])}</td>)}
                    <td className="num"><strong>{formatarNota(l.geral)}</strong></td>
                    <td>{l.estagio}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2>Indicadores mais frágeis do grupo</h2>
          <p className="sub">Média de cada indicador, do menor para o maior. Bons candidatos a ação coletiva.</p>
          <ol className="frageis">
            {frageis.map((i) => (
              <li key={i.id} className="fragil">
                <span className="fragil-media">{formatarNota(i.media)}</span>
                <span>
                  <span className="fragil-id">{i.id} · {DIMENSOES.find((d) => d.id === i.dimensao)?.nomeCurto}</span>
                  <br />
                  {i.texto}
                </span>
              </li>
            ))}
          </ol>
          <div className="acoes">
            <Botao variacao="secundario" onClick={() => setVerTodos((v) => !v)} aria-expanded={verTodos}>
              {verTodos ? 'Mostrar só os 10 mais frágeis' : 'Ver todos os 30 indicadores'}
            </Botao>
          </div>

          <div className="acoes">
            <Botao onClick={() => baixarArquivo('painel-consolidado.csv', paraCSV(completos), 'text/csv;charset=utf-8')}>
              Exportar CSV consolidado
            </Botao>
          </div>
        </>
      )}
    </>
  )
}
