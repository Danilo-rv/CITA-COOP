import { CREDITOS, FAIXAS, ORIGEM, VERSAO_FRAMEWORK } from '../dados/framework.js'
import './conteudo.css'

// Sobrenome em maiúsculas (LIMA), como manda a ABNT; demais nomes como estão.
function autorAbnt(nome) {
  const partes = nome.split(' ')
  const sobrenome = partes.pop()
  return `${sobrenome.toUpperCase()}, ${partes.join(' ')}`
}

// Título com inicial maiúscula só no começo (o restante do texto não é alterado).
function citacaoAbnt() {
  const titulo = CREDITOS.titulo.charAt(0).toUpperCase() + CREDITOS.titulo.slice(1)
  return (
    `${autorAbnt(CREDITOS.autor)}. ${titulo}. ${CREDITOS.ano}. ` +
    `Dissertação (Mestrado Profissional em Administração) – Instituto Federal Goiano, Campus Rio Verde, ` +
    `Rio Verde, ${CREDITOS.ano}.`
  )
}

export default function Sobre() {
  return (
    <>
      <h1>Sobre o instrumento</h1>

      <section className="bloco-conteudo">
        <h2>De onde vem este instrumento</h2>
        <p>{ORIGEM}</p>
        <p>
          O mapa temático da pesquisa encontrou quatro grupos de temas: Inovação; Desempenho; Capacidades e
          orientação estratégica; e PME e transformação digital, este último o menos consolidado. As seis dimensões
          do diagnóstico saíram desse mapa.
        </p>
      </section>

      <section className="bloco-conteudo">
        <h2>Como a nota é calculada</h2>
        <ul>
          <li>
            <strong>Média de cada dimensão:</strong> soma das notas dos seus 5 indicadores, dividida por 5.
          </li>
          <li>
            <strong>Nota geral:</strong> média das 6 médias de dimensão.
          </li>
          <li>
            A nota geral e o estágio só aparecem quando os 30 indicadores estiverem respondidos.
          </li>
        </ul>
        <p>A tabela mostra cada faixa da nota geral e o que ela significa.</p>
        <div className="tabela-rolagem">
          <table className="tabela-faixas">
            <caption className="sr-only">Faixas da nota geral</caption>
            <thead>
              <tr>
                <th scope="col">Nota geral</th>
                <th scope="col">Estágio</th>
                <th scope="col">O que significa</th>
              </tr>
            </thead>
            <tbody>
              {FAIXAS.map((f) => (
                <tr key={f.id}>
                  <td>{f.rotuloFaixa}</td>
                  <td>{f.estagio}</td>
                  <td>{f.texto}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="bloco-conteudo">
        <h2>Diferenças em relação à planilha original</h2>
        <p>A versão web segue a planilha, com três ajustes:</p>
        <ol>
          <li>
            Na planilha, a validação aceita notas com decimais, como 1,5 ou 3,7. Na plataforma, só existem notas
            inteiras de 1 a 5, escolhidas em botões.
          </li>
          <li>
            Na planilha, uma dimensão em branco conta como zero e puxa a média geral para baixo. Na plataforma, a média
            de uma dimensão usa só os indicadores respondidos, e a nota geral e o estágio só aparecem com os 30
            indicadores respondidos. Com tudo respondido, o resultado é igual ao da planilha.
          </li>
          <li>
            A planilha interpreta só a nota geral. A plataforma acrescenta, sem mudar o instrumento: a dimensão mais
            forte e a mais fraca, uma ordem sugerida de prioridades e os indicadores com nota 1 ou 2 como pontos de
            atenção.
          </li>
        </ol>
      </section>

      <section className="bloco-conteudo">
        <h2>Privacidade</h2>
        <p>
          Os diagnósticos ficam guardados somente no navegador deste aparelho. Nada é enviado para a internet nem para
          outras pessoas.
        </p>
        <p>
          Se você limpar os dados do navegador, os diagnósticos são apagados. Para guardar uma cópia, use o botão{' '}
          <strong>Baixar JSON</strong> na tela Resultado.
        </p>
      </section>

      <section className="bloco-conteudo">
        <h2>Créditos</h2>
        <dl className="lista-creditos">
          <dt>Autor</dt>
          <dd>{CREDITOS.autor}</dd>
          <dt>Orientadora</dt>
          <dd>{CREDITOS.orientadora}</dd>
          <dt>Programa</dt>
          <dd>{CREDITOS.programa}</dd>
          <dt>Linha de pesquisa</dt>
          <dd>{CREDITOS.linha}</dd>
          <dt>Ano</dt>
          <dd>{CREDITOS.ano}</dd>
          <dt>Título da dissertação</dt>
          <dd>{CREDITOS.titulo}</dd>
        </dl>
      </section>

      <section className="bloco-conteudo">
        <h2>Como citar</h2>
        <p className="citacao">{citacaoAbnt()}</p>
      </section>

      <section className="bloco-conteudo">
        <h2>Manual</h2>
        <p>
          Um guia passo a passo, com imagens, explica cada tela da plataforma.{' '}
          <a href="./Manual_Diagnostico_Inovacao_PME.pdf" target="_blank" rel="noopener">
            Manual de utilização (PDF)
          </a>
        </p>
      </section>

      <section className="bloco-conteudo">
        <h2>Versão</h2>
        <p>Versão do framework: {VERSAO_FRAMEWORK}.</p>
      </section>
    </>
  )
}
