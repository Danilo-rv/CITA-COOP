// Componentes de interface compartilhados.
import { useState } from 'react'
import { NavLink, Link } from 'react-router-dom'
import { CREDITOS } from '../dados/framework.js'

// Seis cores distintas com contraste AA (>= 4,5:1) sobre branco.
export const CORES_DIMENSAO = {
  D1: '#0f5c6e', // azul-petróleo
  D2: '#b3261e', // vermelho
  D3: '#6d28d9', // violeta
  D4: '#8a5200', // âmbar escuro
  D5: '#2d6a1f', // verde
  D6: '#a21caf', // magenta
}

const MENU = [
  { para: '/', rotulo: 'Início', fim: true },
  { para: '/diagnostico', rotulo: 'Diagnóstico' },
  { para: '/resultado', rotulo: 'Resultado' },
  { para: '/historico', rotulo: 'Histórico' },
  { para: '/painel', rotulo: 'Painel do consultor' },
  { para: '/sobre', rotulo: 'Sobre' },
]

export function Layout({ children }) {
  const [aberto, setAberto] = useState(false)
  return (
    <div className="layout">
      <a className="pular-link" href="#conteudo">
        Pular para o conteúdo
      </a>
      <header className="cabecalho">
        <div className="cabecalho-interno">
          <Link to="/" className="marca" onClick={() => setAberto(false)}>
            Diagnóstico de Inovação PME
          </Link>
          <button
            type="button"
            className="menu-botao"
            aria-expanded={aberto}
            aria-controls="menu-principal"
            onClick={() => setAberto((v) => !v)}
          >
            {aberto ? 'Fechar menu' : 'Menu'}
          </button>
          <nav id="menu-principal" className={'menu' + (aberto ? ' aberto' : '')} aria-label="Principal">
            {MENU.map((m) => (
              <NavLink
                key={m.para}
                to={m.para}
                end={m.fim}
                className={({ isActive }) => 'menu-link' + (isActive ? ' ativo' : '')}
                onClick={() => setAberto(false)}
              >
                {m.rotulo}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main id="conteudo" className="conteudo" tabIndex={-1}>
        {children}
      </main>
      <footer className="rodape">
        <p>
          Instrumento de {CREDITOS.autor} (PPGA/IF Goiano, Campus Rio Verde, {CREDITOS.ano}). Os dados ficam apenas
          neste aparelho.{' '}
          <a href="./Manual_Diagnostico_Inovacao_PME.pdf" target="_blank" rel="noopener">
            Manual de utilização (PDF)
          </a>
        </p>
      </footer>
    </div>
  )
}

/** variacao: 'primario' | 'secundario' | 'perigo'. Se `para` for informado, renderiza um link. */
export function Botao({ variacao = 'primario', para, className = '', type = 'button', children, ...resto }) {
  const classe = `botao botao-${variacao} ${className}`.trim()
  if (para) {
    return (
      <Link to={para} className={classe} {...resto}>
        {children}
      </Link>
    )
  }
  return (
    <button type={type} className={classe} {...resto}>
      {children}
    </button>
  )
}

export function Cartao({ titulo, cor, className = '', children, ...resto }) {
  return (
    <section className={('cartao ' + className).trim()} style={cor ? { borderTopColor: cor } : undefined} {...resto}>
      {titulo && <h2 className="cartao-titulo">{titulo}</h2>}
      {children}
    </section>
  )
}

export function BarraProgresso({ valor, total, rotulo = 'Progresso', cor }) {
  const pct = total > 0 ? Math.round((valor / total) * 100) : 0
  return (
    <div className="progresso">
      <div className="progresso-texto">
        <span>{rotulo}</span>
        <strong>
          {valor}/{total}
        </strong>
      </div>
      <div
        className="progresso-trilho"
        role="progressbar"
        aria-label={rotulo}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={valor}
        aria-valuetext={`${valor} de ${total}`}
      >
        <div className="progresso-barra" style={{ width: pct + '%', background: cor || undefined }} />
      </div>
    </div>
  )
}

/** tipo: 'info' | 'alerta'. */
export function Aviso({ tipo = 'info', titulo, className = '', children }) {
  return (
    <div className={`aviso aviso-${tipo} ${className}`.trim()} role={tipo === 'alerta' ? 'alert' : 'note'}>
      {titulo && <strong className="aviso-titulo">{titulo}</strong>}
      <div>{children}</div>
    </div>
  )
}
