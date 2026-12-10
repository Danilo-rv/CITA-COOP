import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { DIMENSOES, ESCALA, TOTAL_INDICADORES } from '../dados/framework.js'
import { useDiagnosticoAtual } from '../lib/armazenamento.js'
import { progresso } from '../lib/calculo.js'
import { Aviso, BarraProgresso, Botao, CORES_DIMENSAO, Cartao } from '../components/ui.jsx'
import './diagnostico.css'

const SETORES = ['Agronegócio e agroindústria', 'Indústria', 'Comércio', 'Serviços', 'Tecnologia', 'Outro']
const PORTES = ['Microempresa', 'Pequena empresa', 'Média empresa']
const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
  'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
]

function primeiroPassoIncompleto(prog) {
  if (prog.respondidos === 0) return 0
  const i = DIMENSOES.findIndex((d) => prog.porDimensao[d.id] < d.indicadores.length)
  return i === -1 ? DIMENSOES.length : i + 1
}

function CampoTexto({ id, rotulo, valor, onChange, ...resto }) {
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <input id={id} type="text" value={valor} onChange={(e) => onChange(e.target.value)} {...resto} />
    </div>
  )
}

function CampoSelect({ id, rotulo, valor, onChange, opcoes }) {
  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <select id={id} value={valor} onChange={(e) => onChange(e.target.value)}>
        <option value="">Prefiro não informar</option>
        {opcoes.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </div>
  )
}

function PassoEmpresa({ empresa, atualizarEmpresa, onSeguir }) {
  const e = empresa || {}
  return (
    <Cartao titulo="Passo 0 · Sobre a empresa">
      <p>
        Estas informações são opcionais e ficam apenas neste aparelho. Servem para identificar o diagnóstico no
        histórico e no resultado.
      </p>
      <div className="campos-grade">
        <CampoTexto id="emp-nome" rotulo="Nome da empresa" valor={e.nome || ''} onChange={(v) => atualizarEmpresa({ nome: v })} autoComplete="organization" />
        <CampoSelect id="emp-setor" rotulo="Setor" valor={e.setor || ''} onChange={(v) => atualizarEmpresa({ setor: v })} opcoes={SETORES} />
        <CampoSelect id="emp-porte" rotulo="Porte" valor={e.porte || ''} onChange={(v) => atualizarEmpresa({ porte: v })} opcoes={PORTES} />
        <CampoTexto id="emp-municipio" rotulo="Município" valor={e.municipio || ''} onChange={(v) => atualizarEmpresa({ municipio: v })} autoComplete="address-level2" />
        <div className="campo">
          <label htmlFor="emp-uf">UF</label>
          <select id="emp-uf" value={e.uf || ''} onChange={(ev) => atualizarEmpresa({ uf: ev.target.value })}>
            <option value="">Prefiro não informar</option>
            {UFS.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
        <CampoTexto id="emp-respondente" rotulo="Nome de quem responde" valor={e.respondente || ''} onChange={(v) => atualizarEmpresa({ respondente: v })} autoComplete="name" />
        <CampoTexto id="emp-cargo" rotulo="Cargo" valor={e.cargo || ''} onChange={(v) => atualizarEmpresa({ cargo: v })} autoComplete="organization-title" />
      </div>
      <div className="acoes">
        <Botao variacao="secundario" onClick={onSeguir}>
          Pular
        </Botao>
        <Botao onClick={onSeguir}>Começar a responder</Botao>
      </div>
    </Cartao>
  )
}

function ComoPontuar() {
  return (
    <details className="como-pontuar">
      <summary>Como pontuar</summary>
      <dl>
        {ESCALA.map((n) => (
          <div key={n.valor} className="como-pontuar-item">
            <dt>
              {n.valor} · {n.rotulo}
            </dt>
            <dd>{n.descricao}</dd>
          </div>
        ))}
      </dl>
    </details>
  )
}

function Indicador({ indicador, indice, nota, cor, onResponder }) {
  return (
    <fieldset className="indicador" style={{ '--cor-dim': cor }}>
      <legend className="indicador-legenda">
        <span className="indicador-numero">{indicador.id}</span> {indicador.texto}
      </legend>
      <div className="notas">
        {ESCALA.map((n) => {
          const idInput = `${indicador.id}-${n.valor}`
          return (
            <div className="nota" key={n.valor}>
              <input
                type="radio"
                id={idInput}
                name={indicador.id}
                value={n.valor}
                checked={nota === n.valor}
                onChange={() => onResponder(indicador.id, n.valor)}
              />
              <label htmlFor={idInput} title={n.descricao}>
                <span className="nota-valor">{n.valor}</span>
                <span className="nota-rotulo">{n.rotulo}</span>
              </label>
            </div>
          )
        })}
      </div>
      <span className="sr-only">Indicador {indice + 1} de 5</span>
    </fieldset>
  )
}

export default function Diagnostico() {
  const { diagnostico, responder, atualizarEmpresa } = useDiagnosticoAtual()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const [inicial, setInicial] = useState(null)
  const topoRef = useRef(null)
  const primeiraVez = useRef(true)

  const respostas = diagnostico ? diagnostico.respostas : {}
  const prog = progresso(respostas)

  useEffect(() => {
    if (diagnostico && inicial === null) setInicial(primeiroPassoIncompleto(progresso(diagnostico.respostas)))
  }, [diagnostico, inicial])

  const brutoParam = params.get('passo')
  const paramNum = brutoParam !== null && /^[0-6]$/.test(brutoParam) ? Number(brutoParam) : null
  const passo = paramNum !== null ? paramNum : inicial ?? 0

  // Ao trocar de passo, rola para o topo (menos na primeira exibição).
  useEffect(() => {
    if (primeiraVez.current) {
      primeiraVez.current = false
      return
    }
    window.scrollTo(0, 0)
    if (topoRef.current) topoRef.current.focus({ preventScroll: true })
  }, [passo])

  if (!diagnostico) return <p>Carregando…</p>

  const irPara = (n) => setParams({ passo: String(n) })
  const dimensao = passo >= 1 ? DIMENSOES[passo - 1] : null
  const cor = dimensao ? CORES_DIMENSAO[dimensao.id] : undefined
  const incompletas = DIMENSOES.filter((d) => prog.porDimensao[d.id] < d.indicadores.length)

  return (
    <>
      <h1 ref={topoRef} tabIndex={-1} className="titulo-passo">
        Diagnóstico
      </h1>

      <BarraProgresso valor={prog.respondidos} total={TOTAL_INDICADORES} rotulo="Indicadores respondidos" />

      <nav aria-label="Passos do diagnóstico">
        <ol className="passos">
          {[0, 1, 2, 3, 4, 5, 6].map((n) => {
            const d = n >= 1 ? DIMENSOES[n - 1] : null
            const respondidos = d ? prog.porDimensao[d.id] : null
            const feito = d && respondidos === d.indicadores.length
            return (
              <li key={n}>
                <button
                  type="button"
                  className={'passo' + (n === passo ? ' atual' : '') + (feito ? ' feito' : '')}
                  style={d ? { '--cor-dim': CORES_DIMENSAO[d.id] } : undefined}
                  aria-current={n === passo ? 'step' : undefined}
                  aria-label={d ? `Passo ${n}: ${d.nomeCurto}, ${respondidos} de 5 respondidos` : 'Passo 0: Sobre a empresa'}
                  onClick={() => irPara(n)}
                >
                  <span className="passo-num">{n === 0 ? 'Empresa' : `D${n}`}</span>
                  <span className="passo-cont">{d ? `${respondidos}/5` : 'opcional'}</span>
                </button>
              </li>
            )
          })}
        </ol>
      </nav>

      {passo === 0 && (
        <PassoEmpresa empresa={diagnostico.empresa} atualizarEmpresa={atualizarEmpresa} onSeguir={() => irPara(1)} />
      )}

      {dimensao && (
        <section aria-labelledby="titulo-dim" className="dimensao" style={{ '--cor-dim': cor }}>
          <h2 id="titulo-dim" className="dimensao-titulo">
            Passo {dimensao.numero} de 6 · {dimensao.nome}
          </h2>
          <p className="dimensao-resp">{prog.porDimensao[dimensao.id]} de 5 indicadores respondidos nesta dimensão.</p>
          <ComoPontuar />
          {dimensao.indicadores.map((ind, i) => (
            <Indicador key={ind.id} indicador={ind} indice={i} nota={respostas[ind.id]} cor={cor} onResponder={responder} />
          ))}

          {passo === 6 && (
            <div className="fechamento">
              {prog.completo ? (
                <Aviso titulo="Tudo respondido">Os 30 indicadores foram respondidos. Você já pode ver o resultado.</Aviso>
              ) : (
                <Aviso tipo="alerta" titulo="Ainda faltam respostas">
                  <p>Para ver o resultado, responda todos os 30 indicadores. Faltam:</p>
                  <ul className="faltas">
                    {incompletas.map((d) => {
                      const falta = d.indicadores.length - prog.porDimensao[d.id]
                      return (
                        <li key={d.id}>
                          <span>
                            {d.nome}: {falta} {falta === 1 ? 'indicador' : 'indicadores'}
                          </span>{' '}
                          <Botao variacao="secundario" className="botao-pequeno" onClick={() => irPara(d.numero)}>
                            Ir para esta dimensão
                          </Botao>
                        </li>
                      )
                    })}
                  </ul>
                </Aviso>
              )}
            </div>
          )}
        </section>
      )}

      {passo >= 1 && (
        <div className="acoes navegacao">
          <Botao variacao="secundario" onClick={() => irPara(passo - 1)}>
            Anterior
          </Botao>
          {passo < 6 ? (
            <Botao onClick={() => irPara(passo + 1)}>Próxima</Botao>
          ) : (
            <Botao disabled={!prog.completo} onClick={() => prog.completo && navigate('/resultado')}>
              Ver resultado
            </Botao>
          )}
        </div>
      )}
    </>
  )
}
