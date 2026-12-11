// Radar SVG próprio (escala 0–5, 6 eixos), acessível.
import { useEffect, useId, useState } from 'react'
import { DIMENSOES } from '../dados/framework.js'
import { formatarNota } from '../lib/calculo.js'

const LARGURA = 560
const ALTURA = 460
const CX = LARGURA / 2
const CY = ALTURA / 2
// Em telas estreitas o SVG encolhe; o raio menor abre espaço para rótulos maiores e legíveis.
const LAYOUTS = {
  normal: { raio: 175, fonte: 13, linha: 15 },
  compacto: { raio: 132, fonte: 19, linha: 21 },
}
const CONSULTA_ESTREITA = '(max-width: 600px)'

function useTelaEstreita() {
  const consulta = () => typeof window !== 'undefined' && window.matchMedia?.(CONSULTA_ESTREITA).matches
  const [estreita, setEstreita] = useState(consulta)
  useEffect(() => {
    const mq = window.matchMedia?.(CONSULTA_ESTREITA)
    if (!mq) return
    const mudou = () => setEstreita(mq.matches)
    mq.addEventListener('change', mudou)
    return () => mq.removeEventListener('change', mudou)
  }, [])
  return Boolean(estreita)
}
const MAX = 5

const CORES_PADRAO = ['#0f5c6e', '#b45309', '#6d28d9', '#047857']

function ponto(indice, valor, raio) {
  const ang = -Math.PI / 2 + (indice * 2 * Math.PI) / DIMENSOES.length
  const r = (Math.max(0, Math.min(MAX, valor)) / MAX) * raio
  return [CX + r * Math.cos(ang), CY + r * Math.sin(ang), ang]
}

const fmt = (n) => n.toFixed(1)

/** Divide o rótulo em até duas linhas para caber ao lado do eixo. */
function quebrar(texto) {
  const palavras = texto.split(' ')
  if (texto.length <= 14 || palavras.length < 2) return [texto]
  let melhor = 1
  let dif = Infinity
  for (let i = 1; i < palavras.length; i++) {
    const a = palavras.slice(0, i).join(' ').length
    const b = palavras.slice(i).join(' ').length
    if (Math.abs(a - b) < dif) {
      dif = Math.abs(a - b)
      melhor = i
    }
  }
  return [palavras.slice(0, melhor).join(' '), palavras.slice(melhor).join(' ')]
}

/**
 * Props: series = [{ rotulo, valores: { D1: n|null, ... }, cor }], titulo (opcional).
 * Valores null são desenhados como 0.
 */
export default function Radar({ series = [], titulo = 'Radar das seis dimensões (escala de 0 a 5)' }) {
  const idTitulo = useId()
  const { raio, fonte, linha } = LAYOUTS[useTelaEstreita() ? 'compacto' : 'normal']
  const descricao =
    titulo +
    '. ' +
    series
      .map(
        (s) =>
          `${s.rotulo}: ` + DIMENSOES.map((d) => `${d.nomeCurto} ${formatarNota(s.valores?.[d.id] ?? null)}`).join('; '),
      )
      .join('. ')

  return (
    <figure className="radar">
      <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} role="img" aria-labelledby={idTitulo} className="radar-svg">
        <title id={idTitulo}>{descricao}</title>

        {/* anéis 1..5 */}
        {[1, 2, 3, 4, 5].map((nivel) => {
          const pts = DIMENSOES.map((_, i) => ponto(i, nivel, raio).slice(0, 2).map(fmt).join(',')).join(' ')
          return <polygon key={nivel} points={pts} fill="none" stroke="#cbd5db" strokeWidth={nivel === 5 ? 1.5 : 1} />
        })}
        {/* eixos */}
        {DIMENSOES.map((d, i) => {
          const [x, y] = ponto(i, MAX, raio)
          return <line key={d.id} x1={CX} y1={CY} x2={fmt(x)} y2={fmt(y)} stroke="#cbd5db" strokeWidth="1" />
        })}
        {/* números dos anéis */}
        {[1, 2, 3, 4].map((nivel) => (
          <text key={nivel} x={CX + 4} y={CY - (nivel / MAX) * raio - 2} fontSize="11" fill="#5b6b73">
            {nivel}
          </text>
        ))}

        {/* séries */}
        {series.map((s, k) => {
          const cor = s.cor || CORES_PADRAO[k % CORES_PADRAO.length]
          const pts = DIMENSOES.map((d, i) => ponto(i, s.valores?.[d.id] ?? 0, raio))
          return (
            <g key={k}>
              <polygon
                points={pts.map((p) => `${fmt(p[0])},${fmt(p[1])}`).join(' ')}
                fill={cor}
                fillOpacity="0.18"
                stroke={cor}
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              {pts.map((p, i) => (
                <circle key={i} cx={fmt(p[0])} cy={fmt(p[1])} r="4" fill={cor} />
              ))}
            </g>
          )
        })}

        {/* rótulos dos eixos */}
        {DIMENSOES.map((d, i) => {
          const [x, y, ang] = ponto(i, MAX + 0.6, raio)
          const cos = Math.cos(ang)
          const ancora = Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end'
          const linhas = quebrar(d.nomeCurto)
          const sen = Math.sin(ang)
          // Rótulos do topo crescem para cima e os da base para baixo, para não encostar no polígono.
          const y0 = sen < -0.5 ? y - (linhas.length - 1) * linha - 4 : sen > 0.5 ? y + fonte - 1 : y - ((linhas.length - 1) * linha) / 2 + 4
          return (
            <text key={d.id} x={fmt(x)} y={fmt(y0)} textAnchor={ancora} fontSize={fonte} fontWeight="600" fill="#1f2d33">
              {linhas.map((l, j) => (
                <tspan key={j} x={fmt(x)} dy={j === 0 ? 0 : linha}>
                  {l}
                </tspan>
              ))}
            </text>
          )
        })}
      </svg>

      {series.length > 1 && (
        <ul className="radar-legenda">
          {series.map((s, k) => (
            <li key={k}>
              <span className="radar-cor" style={{ background: s.cor || CORES_PADRAO[k % CORES_PADRAO.length] }} aria-hidden="true" />
              {s.rotulo}
            </li>
          ))}
        </ul>
      )}

      <table className="sr-only">
        <caption>{titulo}</caption>
        <thead>
          <tr>
            <th scope="col">Dimensão</th>
            {series.map((s, k) => (
              <th scope="col" key={k}>
                {s.rotulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DIMENSOES.map((d) => (
            <tr key={d.id}>
              <th scope="row">{d.nomeCurto}</th>
              {series.map((s, k) => (
                <td key={k}>{formatarNota(s.valores?.[d.id] ?? null)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
