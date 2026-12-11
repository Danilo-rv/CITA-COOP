import { useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { CREDITOS, DIMENSOES, FAIXAS, TITULO, TOTAL_INDICADORES } from '../dados/framework.js'
import { useDiagnosticos } from '../lib/armazenamento.js'
import { formatarNota, progresso, resumo } from '../lib/calculo.js'
import { baixarArquivo, exportarJSON, paraCSV } from '../lib/exportacao.js'
import Radar from '../components/Radar.jsx'
import { Aviso, Botao, CORES_DIMENSAO, Cartao } from '../components/ui.jsx'
import './diagnostico.css'

const dimPorId = Object.fromEntries(DIMENSOES.map((d) => [d.id, d]))
const indPorId = Object.fromEntries(DIMENSOES.flatMap((d) => d.indicadores.map((i) => [i.id, { ...i, dim: d.id }])))

function slug(texto) {
  const s = (texto || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return s || 'empresa'
}

function hojeISO() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function formatarData(iso) {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('pt-BR')
}

function BarraDim({ valor, cor }) {
  const pct = valor === null ? 0 : (valor / 5) * 100
  return (
    <div className="barra-dim" aria-hidden="true">
      <div className="barra-dim-preench" style={{ width: pct + '%', background: cor }} />
    </div>
  )
}

export default function Resultado() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { diagnosticos, atualId, salvar, criar, definirAtual } = useDiagnosticos()
  const idPedido = params.get('id')
  const diag = diagnosticos.find((d) => d.id === (idPedido || atualId)) || null
  const marcou = useRef(null)

  const prog = progresso(diag ? diag.respostas : {})
  const res = resumo(diag ? diag.respostas : {})

  useEffect(() => {
    if (diag && prog.completo && !diag.concluido && marcou.current !== diag.id) {
      marcou.current = diag.id
      salvar({ ...diag, concluido: true })
    }
  }, [diag, prog.completo, salvar])

  if (!diag) {
    return (
      <>
        <h1>Resultado</h1>
        <Aviso titulo={idPedido ? 'Diagnóstico não encontrado' : 'Nenhum diagnóstico em andamento'}>
          <p>
            {idPedido
              ? 'Não encontramos este diagnóstico neste aparelho. Ele pode ter sido excluído.'
              : 'Responda o diagnóstico para ver o seu resultado.'}
          </p>
          <Botao para="/diagnostico">Ir para o diagnóstico</Botao>
        </Aviso>
      </>
    )
  }

  const nomeEmpresa = (diag.empresa && diag.empresa.nome) || 'Sua empresa'
  const data = formatarData(diag.criadoEm)
  const faltam = TOTAL_INDICADORES - prog.respondidos

  const baixarJSON = () =>
    baixarArquivo(
      `diagnostico-inovacao-${slug(diag.empresa && diag.empresa.nome)}-${hojeISO()}.json`,
      exportarJSON(diag),
      'application/json;charset=utf-8',
    )
  const baixarCSV = () =>
    baixarArquivo(
      `diagnostico-inovacao-${slug(diag.empresa && diag.empresa.nome)}-${hojeISO()}.csv`,
      paraCSV([diag]),
      'text/csv;charset=utf-8',
    )
  const novo = () => {
    if (window.confirm('Começar um novo diagnóstico? O atual continua salvo no Histórico.')) {
      criar()
      navigate('/diagnostico')
    }
  }
  const editar = () => {
    if (diag.id !== atualId) definirAtual(diag.id)
  }

  const acoes = (
    <div className="acoes nao-imprimir">
      {prog.completo && (
        <Botao onClick={() => window.print()}>Imprimir / salvar PDF</Botao>
      )}
      {prog.completo && (
        <Botao variacao="secundario" onClick={baixarJSON}>
          Baixar JSON
        </Botao>
      )}
      {prog.completo && (
        <Botao variacao="secundario" onClick={baixarCSV}>
          Baixar CSV
        </Botao>
      )}
      <Botao variacao="secundario" para="/diagnostico" onClick={editar}>
        Editar respostas
      </Botao>
      <Botao variacao="secundario" onClick={novo}>
        Novo diagnóstico
      </Botao>
    </div>
  )

  const tabelaDimensoes = (
    <div className="tabela-rolagem">
      <table className="tabela-dimensoes">
        <caption className="sr-only">Média por dimensão</caption>
        <thead>
          <tr>
            <th scope="col">Dimensão</th>
            <th scope="col">{prog.completo ? 'Média' : 'Média parcial'}</th>
            <th scope="col">De 0 a 5</th>
          </tr>
        </thead>
        <tbody>
          {DIMENSOES.map((d) => (
            <tr key={d.id}>
              <th scope="row">
                <span className="ponto-cor" style={{ background: CORES_DIMENSAO[d.id] }} aria-hidden="true" />
                {d.nome}
              </th>
              <td className="num">
                {formatarNota(res.medias[d.id])}
                {!prog.completo && prog.porDimensao[d.id] < 5 && (
                  <small className="parcial"> ({prog.porDimensao[d.id]}/5)</small>
                )}
              </td>
              <td className="col-barra">
                <BarraDim valor={res.medias[d.id]} cor={CORES_DIMENSAO[d.id]} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )

  const topoImpressao = (
    <div className="so-impressao impressao-topo">
      <strong>{TITULO}</strong>
    </div>
  )
  const rodapeImpressao = (
    <p className="so-impressao impressao-rodape">
      {TITULO}. Instrumento de {CREDITOS.autor}, orientação de {CREDITOS.orientadora}. {CREDITOS.programa}, {CREDITOS.ano}.
    </p>
  )

  if (!prog.completo) {
    return (
      <>
        {topoImpressao}
        <h1>Resultado parcial</h1>
        <p className="meta-resultado">
          {nomeEmpresa}
          {data && ` · ${data}`}
        </p>
        <Aviso tipo="alerta" titulo="Diagnóstico incompleto">
          <p>
            Faltam {faltam} {faltam === 1 ? 'indicador' : 'indicadores'} para completar os {TOTAL_INDICADORES}. A
            pontuação geral e o estágio só aparecem com todos respondidos.
          </p>
          <Botao para="/diagnostico" onClick={editar}>
            Continuar o diagnóstico
          </Botao>
        </Aviso>
        <Cartao titulo="Médias parciais por dimensão">
          <p>Estas médias usam só os indicadores já respondidos.</p>
          {tabelaDimensoes}
        </Cartao>
        {acoes}
        {rodapeImpressao}
      </>
    )
  }

  const faixa = res.faixa
  const atencaoPorDim = DIMENSOES.map((d) => ({
    dim: d,
    itens: res.atencao.filter((id) => indPorId[id].dim === d.id).map((id) => indPorId[id]),
  })).filter((g) => g.itens.length > 0)

  return (
    <>
      {topoImpressao}
      <h1>Resultado do diagnóstico</h1>
      <p className="meta-resultado">
        <strong>{nomeEmpresa}</strong>
        {data && ` · ${data}`}
      </p>
      {acoes}

      <Cartao className="destaque-geral">
        <p className="rotulo-geral">Pontuação geral (de 1 a 5)</p>
        <p className="valor-geral" aria-label={`Pontuação geral ${formatarNota(res.geral)}`}>
          {formatarNota(res.geral)}
        </p>
        <h2 className="estagio">{faixa.estagio}</h2>
        <p>{faixa.texto}</p>
      </Cartao>

      <div className="grade-resultado">
        <Cartao titulo="Radar das seis dimensões">
          <div className="radar-caixa">
            <Radar series={[{ rotulo: nomeEmpresa, valores: res.medias, cor: '#0f5c6e' }]} />
          </div>
        </Cartao>
        <Cartao titulo="Média por dimensão">{tabelaDimensoes}</Cartao>
      </div>

      <Cartao titulo="Faixas de interpretação">
        <div className="tabela-rolagem">
          <table className="tabela-faixas">
            <thead>
              <tr>
                <th scope="col">Pontuação</th>
                <th scope="col">Estágio</th>
                <th scope="col">O que significa</th>
              </tr>
            </thead>
            <tbody>
              {FAIXAS.map((f) => {
                const atual = f.id === faixa.id
                return (
                  <tr key={f.id} className={atual ? 'faixa-atual' : undefined} aria-current={atual ? 'true' : undefined}>
                    <td>{f.rotuloFaixa}</td>
                    <th scope="row">
                      {f.estagio}
                      {atual && <span className="selo-atual"> (você está aqui)</span>}
                    </th>
                    <td>{f.texto}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Cartao>

      <div className="grade-resultado">
        <Cartao titulo="Ponto mais forte" cor={CORES_DIMENSAO[res.maisForte]}>
          <p className="destaque-dim">{dimPorId[res.maisForte].nome}</p>
          <p>Média {formatarNota(res.medias[res.maisForte])}</p>
        </Cartao>
        <Cartao titulo="Ponto que mais precisa de atenção" cor={CORES_DIMENSAO[res.maisFraca]}>
          <p className="destaque-dim">{dimPorId[res.maisFraca].nome}</p>
          <p>Média {formatarNota(res.medias[res.maisFraca])}</p>
        </Cartao>
      </div>

      <Cartao titulo="Ordem sugerida para agir">
        <p>Comece pela dimensão com a menor média. Em caso de empate, Estratégia e Cultura vêm primeiro, porque sustentam as demais.</p>
        <ol className="prioridades">
          {res.prioridades.map((id) => (
            <li key={id}>
              <span className="ponto-cor" style={{ background: CORES_DIMENSAO[id] }} aria-hidden="true" />
              {dimPorId[id].nome} <span className="prioridade-media">(média {formatarNota(res.medias[id])})</span>
            </li>
          ))}
        </ol>
      </Cartao>

      <Cartao titulo="Pontos de atenção">
        {atencaoPorDim.length === 0 ? (
          <p>Nenhum indicador ficou com nota 1 ou 2. Continue acompanhando e mantendo as boas práticas.</p>
        ) : (
          <>
            <p>Indicadores com nota 1 ou 2 são os primeiros candidatos a melhoria.</p>
            {atencaoPorDim.map(({ dim, itens }) => (
              <section key={dim.id} className="atencao-grupo" style={{ '--cor-dim': CORES_DIMENSAO[dim.id] }}>
                <h3>{dim.nome}</h3>
                <ul>
                  {itens.map((i) => (
                    <li key={i.id}>
                      {i.texto} <strong className="nota-atencao">Nota {diag.respostas[i.id]}</strong>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </>
        )}
      </Cartao>

      {rodapeImpressao}
    </>
  )
}
