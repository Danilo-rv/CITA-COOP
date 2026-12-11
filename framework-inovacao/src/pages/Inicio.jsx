import { Link, useNavigate } from 'react-router-dom'
import { Botao, Cartao, CORES_DIMENSAO } from '../components/ui.jsx'
import { DIMENSOES, ESCALA, FAIXAS, TOTAL_INDICADORES } from '../dados/framework.js'
import { useDiagnosticos } from '../lib/armazenamento.js'
import { progresso } from '../lib/calculo.js'
import './conteudo.css'

function maiuscula(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

export default function Inicio() {
  const { diagnosticos, atualId, criar } = useDiagnosticos()
  const navigate = useNavigate()
  const novo = () => {
    criar()
    navigate('/diagnostico')
  }
  const atual = diagnosticos.find((d) => d.id === atualId) || null
  const prog = atual ? progresso(atual.respostas) : null
  const emAndamento = Boolean(prog && prog.respondidos > 0 && !prog.completo)
  const concluido = Boolean(prog && prog.completo)

  return (
    <>
      <h1>Diagnóstico de Maturidade em Gestão da Inovação</h1>
      <p className="intro">
        Autodiagnóstico gratuito para pequenas e médias empresas: são 30 perguntas, que levam cerca de 10 a 15
        minutos. Não é preciso se cadastrar. As respostas ficam somente neste aparelho.
      </p>

      <div className="acoes">
        {emAndamento && (
          <Botao para="/diagnostico">
            Continuar diagnóstico ({prog.respondidos} de {TOTAL_INDICADORES})
          </Botao>
        )}
        {concluido && <Botao para="/resultado">Ver resultado</Botao>}
        {concluido && (
          <Botao variacao="secundario" onClick={novo}>
            Fazer novo diagnóstico
          </Botao>
        )}
        {!emAndamento && !concluido && <Botao para="/diagnostico">Começar diagnóstico</Botao>}
      </div>

      <section className="bloco-conteudo">
        <h2>O que você recebe</h2>
        <ul className="indicadores-lista">
          <li>
            <strong>Nota geral de 1 a 5</strong>, calculada a partir das suas respostas.
          </li>
          <li>
            <strong>Estágio de maturidade</strong>, em um de quatro níveis: {FAIXAS.map((f) => f.estagio).join(', ')}.
          </li>
          <li>
            <strong>Gráfico radar</strong> com as seis dimensões, para ver de forma rápida onde a empresa está forte e
            onde precisa melhorar.
          </li>
          <li>
            <strong>Prioridades de ação</strong>, com a ordem sugerida para começar as melhorias e os indicadores que
            pedem atenção.
          </li>
        </ul>
      </section>

      <section className="bloco-conteudo">
        <h2>As seis dimensões</h2>
        <p>
          O diagnóstico avalia a gestão da inovação em seis dimensões. Cada uma tem cinco indicadores. Abra a lista de
          cada dimensão para ver o que é avaliado.
        </p>
        <div className="grade">
          {DIMENSOES.map((d) => (
            <Cartao key={d.id} cor={CORES_DIMENSAO[d.id]}>
              <div className="dimensao-cabecalho">
                <span className="dimensao-numero" style={{ background: CORES_DIMENSAO[d.id] }}>
                  {d.numero}
                </span>
                <h3 className="dimensao-titulo">{d.nome}</h3>
              </div>
              <details className="recolhivel">
                <summary>Ver os 5 indicadores</summary>
                <ol>
                  {d.indicadores.map((i) => (
                    <li key={i.id}>{i.texto}</li>
                  ))}
                </ol>
              </details>
            </Cartao>
          ))}
        </div>
      </section>

      <section className="bloco-conteudo">
        <h2>Como pontuar</h2>
        <p>
          Cada uma das 30 perguntas recebe uma nota de 1 a 5, escolhida em botões. Escolha a nota que melhor descreve
          a situação atual da empresa.
        </p>
        <div className="tabela-rolagem">
          <table className="tabela-escala">
            <caption className="sr-only">Escala de notas de 1 a 5</caption>
            <thead>
              <tr>
                <th scope="col">Nota</th>
                <th scope="col">Rótulo</th>
                <th scope="col">O que significa</th>
              </tr>
            </thead>
            <tbody>
              {ESCALA.map((e) => (
                <tr key={e.valor}>
                  <td>{e.valor}</td>
                  <td>{e.rotulo}</td>
                  <td>{maiuscula(e.descricao)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="faixa-final">
        <h2>Desenvolvido a partir de pesquisa científica</h2>
        <p>
          O instrumento veio de uma dissertação que analisou 13.314 documentos científicos sobre inovação em pequenas e
          médias empresas. <Link to="/sobre">Saiba de onde ele vem</Link>.
        </p>
      </section>
    </>
  )
}
