import { HashRouter, Routes, Route, Link } from 'react-router-dom'
import { Layout } from './components/ui.jsx'
import Inicio from './pages/Inicio.jsx'
import Diagnostico from './pages/Diagnostico.jsx'
import Resultado from './pages/Resultado.jsx'
import Historico from './pages/Historico.jsx'
import Painel from './pages/Painel.jsx'
import Sobre from './pages/Sobre.jsx'

function NaoEncontrada() {
  return (
    <>
      <h1>Página não encontrada</h1>
      <p>
        O endereço pedido não existe. <Link to="/">Voltar ao início</Link>.
      </p>
    </>
  )
}

export default function App() {
  return (
    <HashRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/diagnostico" element={<Diagnostico />} />
          <Route path="/resultado" element={<Resultado />} />
          <Route path="/historico" element={<Historico />} />
          <Route path="/painel" element={<Painel />} />
          <Route path="/sobre" element={<Sobre />} />
          <Route path="*" element={<NaoEncontrada />} />
        </Routes>
      </Layout>
    </HashRouter>
  )
}
