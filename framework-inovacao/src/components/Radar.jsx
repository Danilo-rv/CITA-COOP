// Radar SVG próprio (escala 0–5, 6 eixos), acessível.
import { useId } from 'react'
import { DIMENSOES } from '../dados/framework.js'
import { formatarNota } from '../lib/calculo.js'

const LARGURA = 560
const ALTURA = 440
const CX = LARGURA / 2
const CY = ALTURA / 2
const RAIO = 175 // margem lateral suficiente para os rótulos de duas linhas
const MAX = 5

const CORES_PADRAO = ['#0f5c6e', '#b45309', '#6d28d9', '#047857']

function ponto(indice, valor) {
  const ang = -Math.PI / 2 + (indice * 2 * Math.PI) / DIMENSOES.length
  const r = (Math.max(0, Math.min(MAX, valor)) / MAX) * RAIO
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
          const pts = DIMENSOES.map((_, i) => ponto(i, nivel).slice(0, 2).map(fmt).join(',')).join(' ')
          return <polygon key={nivel} points={pts} fill="none" stroke="#cbd5db" strokeWidth={nivel === 5 ? 1.5 : 1} />
        })}
        {/* eixos */}
        {DIMENSOES.map((d, i) => {
          const [x, y] = ponto(i, MAX)
          return <line key={d.id} x1={CX} y1={CY} x2={fmt(x)} y2={fmt(y)} stroke="#cbd5db" strokeWidth="1" />
        })}
        {/* números dos anéis */}
        {[1, 2, 3, 4, 5].map((nivel) => (
          <text key={nivel} x={CX + 4} y={CY - (nivel / MAX) * RAIO - 2} fontSize="11" fill="#5b6b73">
            {nivel}
          </text>
        ))}

        {/* séries */}
        {series.map((s, k) => {
          const cor = s.cor || CORES_PADRAO[k % CORES_PADRAO.length]
          const pts = DIMENSOES.map((d, i) => ponto(i, s.valores?.[d.id] ?? 0))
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
          const [x, y, ang] = ponto(i, MAX + 0.45)
          const cos = Math.cos(ang)
          const ancora = Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end'
          const linhas = quebrar(d.nomeCurto)
          const y0 = y - ((linhas.length - 1) * 7) + 4
          return (
            <text key={d.id} x={fmt(x)} y={fmt(y0)} textAnchor={ancora} fontSize="13" fontWeight="600" fill="#1f2d33">
              {linhas.map((l, j) => (
                <tspan key={j} x={fmt(x)} dy={j === 0 ? 0 : 15}>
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
