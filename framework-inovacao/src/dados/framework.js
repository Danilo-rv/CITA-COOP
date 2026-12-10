// Contrato de dados do Framework de Indicadores de Gestão da Inovação para PMEs.
// Transcrição fiel da planilha "FRAMEWORK_DE_INDICADORES_DE_INOVAÇÃO.xlsx" (produto técnico-tecnológico
// da dissertação de Eduardo Faustino dos Santos Lima, PPGA/IF Goiano, Campus Rio Verde, 2026).
// NÃO altere textos, ordem ou faixas sem registrar uma nova versão em VERSAO_FRAMEWORK.

export const VERSAO_FRAMEWORK = '1.0'

export const TITULO = 'Framework de Indicadores de Gestão da Inovação para PMEs'
export const SUBTITULO =
  'Matriz de autodiagnóstico — desenvolvida a partir do mapeamento cienciométrico da produção científica sobre inovação em pequenas e médias empresas (2015-2025)'

export const ORIGEM =
  'As seis dimensões deste framework derivam diretamente da análise de coocorrência de palavras-chave e do mapeamento de clusters temáticos realizado sobre um corpus de 13.314 documentos científicos (Web of Science, Scopus, SciELO e Google Scholar, 2015-2025). Não se trata de um instrumento genérico de gestão adaptado à realidade de PMEs, mas de um framework construído a partir da estrutura conceitual que a própria literatura científica internacional sobre o tema revelou.'

// Escala Likert de 1 a 5 (somente inteiros na plataforma web).
export const ESCALA = [
  { valor: 1, rotulo: 'Não implementado', descricao: 'a prática não existe na empresa.' },
  { valor: 2, rotulo: 'Iniciando', descricao: 'a prática existe de forma esporádica ou muito recente.' },
  { valor: 3, rotulo: 'Em desenvolvimento', descricao: 'a prática existe, mas de forma parcial ou inconsistente.' },
  { valor: 4, rotulo: 'Implementado', descricao: 'a prática é consistente e faz parte da rotina da empresa.' },
  { valor: 5, rotulo: 'Consolidado', descricao: 'a prática é referência, plenamente madura e institucionalizada.' },
]

// 6 dimensões × 5 indicadores = 30 indicadores. Ids estáveis: D<dimensão>.<indicador>.
// `nome` é o título da aba "Autodiagnóstico"; `nomeCurto` é o rótulo usado na aba "Resultado" e no radar.
export const DIMENSOES = [
  {
    id: 'D1', numero: 1, nome: 'Estratégia e Liderança para Inovação', nomeCurto: 'Estratégia e Liderança',
    indicadores: [
      { id: 'D1.1', texto: 'A empresa possui uma visão ou estratégia explícita para inovação, comunicada à equipe.' },
      { id: 'D1.2', texto: 'A liderança aloca tempo e recursos próprios para iniciativas de inovação.' },
      { id: 'D1.3', texto: 'Existem metas ou indicadores de inovação acompanhados pela direção.' },
      { id: 'D1.4', texto: 'A empresa assume riscos calculados na busca por novas soluções.' },
      { id: 'D1.5', texto: 'Decisões de inovação são tomadas de forma proativa, antecipando mudanças de mercado.' },
    ],
  },
  {
    id: 'D2', numero: 2, nome: 'Processos e Estrutura Organizacional', nomeCurto: 'Processos e Estrutura',
    indicadores: [
      { id: 'D2.1', texto: 'Existe um processo definido para captar, avaliar e selecionar novas ideias.' },
      { id: 'D2.2', texto: 'A empresa tem rotina para testar ou prototipar ideias antes de implementá-las.' },
      { id: 'D2.3', texto: 'Falhas em iniciativas de inovação são tratadas como aprendizado, não como punição.' },
      { id: 'D2.4', texto: 'Existe algum tipo de responsável (mesmo informal) por conduzir projetos de inovação.' },
      { id: 'D2.5', texto: 'A empresa revisa e melhora seus processos internos com regularidade.' },
    ],
  },
  {
    id: 'D3', numero: 3, nome: 'Cultura e Pessoas', nomeCurto: 'Cultura e Pessoas',
    indicadores: [
      { id: 'D3.1', texto: 'Colaboradores se sentem à vontade para propor ideias e sugestões.' },
      { id: 'D3.2', texto: 'A empresa investe em capacitação ou treinamento da equipe.' },
      { id: 'D3.3', texto: 'Existe reconhecimento (formal ou informal) para quem contribui com inovações.' },
      { id: 'D3.4', texto: 'A comunicação interna sobre mudanças e novidades é clara e frequente.' },
      { id: 'D3.5', texto: 'A equipe demonstra abertura a mudanças e novas formas de trabalhar.' },
    ],
  },
  {
    id: 'D4', numero: 4, nome: 'Parcerias e Cooperação Externa', nomeCurto: 'Parcerias Externas',
    indicadores: [
      { id: 'D4.1', texto: 'A empresa mantém algum tipo de relação com universidades, institutos ou consultorias.' },
      { id: 'D4.2', texto: 'Já participou de programas de apoio à inovação (Sebrae, incubadoras, associações etc.).' },
      { id: 'D4.3', texto: 'Busca ativamente conhecimento ou tecnologia junto a fornecedores ou parceiros.' },
      { id: 'D4.4', texto: 'Troca informações e boas práticas com outras empresas do setor.' },
      { id: 'D4.5', texto: 'Considera parcerias externas parte da sua estratégia de crescimento.' },
    ],
  },
  {
    id: 'D5', numero: 5, nome: 'Recursos Financeiros e Tecnológicos', nomeCurto: 'Recursos Fin. e Tecnológicos',
    indicadores: [
      { id: 'D5.1', texto: 'A empresa destina parte do orçamento, mesmo que pequena, para inovação.' },
      { id: 'D5.2', texto: 'Utiliza ferramentas digitais para gestão (financeira, estoque, vendas etc.).' },
      { id: 'D5.3', texto: 'Tem conhecimento sobre linhas de crédito ou editais de fomento à inovação.' },
      { id: 'D5.4', texto: 'Avalia com regularidade a adoção de novas tecnologias (automação, IA, plataformas digitais).' },
      { id: 'D5.5', texto: 'Possui infraestrutura tecnológica básica adequada às necessidades do negócio.' },
    ],
  },
  {
    id: 'D6', numero: 6, nome: 'Resultados e Desempenho Inovador', nomeCurto: 'Resultados e Desempenho',
    indicadores: [
      { id: 'D6.1', texto: 'A empresa lançou novos produtos ou serviços nos últimos 2 anos.' },
      { id: 'D6.2', texto: 'Consegue medir o impacto de mudanças ou inovações implementadas.' },
      { id: 'D6.3', texto: 'Percebe melhoria de competitividade decorrente de iniciativas de inovação.' },
      { id: 'D6.4', texto: 'Clientes reconhecem a empresa como inovadora no seu segmento.' },
      { id: 'D6.5', texto: 'A empresa se sente preparada para os desafios de transformação digital do setor.' },
    ],
  },
]

// Faixas de interpretação da pontuação geral (aba "Resultado").
// Regra da planilha: <=2 inicial; <=3 em desenvolvimento; <=4 consolidado; >4 referência.
export const FAIXAS = [
  {
    id: 'inicial', min: 1.0, max: 2.0, rotuloFaixa: '1,00 – 2,00', estagio: 'Estágio inicial',
    texto: 'A gestão da inovação ainda não é uma prática estruturada na empresa. Recomenda-se começar pelas dimensões de Estratégia e Cultura, que sustentam as demais.',
  },
  {
    id: 'desenvolvimento', min: 2.01, max: 3.0, rotuloFaixa: '2,01 – 3,00', estagio: 'Em desenvolvimento',
    texto: 'Existem iniciativas pontuais de inovação, mas ainda pouco consistentes. O foco deve ser transformar boas práticas isoladas em rotinas.',
  },
  {
    id: 'consolidado', min: 3.01, max: 4.0, rotuloFaixa: '3,01 – 4,00', estagio: 'Consolidado',
    texto: 'A gestão da inovação já é parte do funcionamento da empresa. Vale investir nas dimensões com menor pontuação individual para equilibrar o perfil.',
  },
  {
    id: 'referencia', min: 4.01, max: 5.0, rotuloFaixa: '4,01 – 5,00', estagio: 'Referência',
    texto: 'A empresa apresenta maturidade elevada em gestão da inovação, podendo servir de referência para outras PMEs do setor.',
  },
]

export const TOTAL_INDICADORES = DIMENSOES.reduce((n, d) => n + d.indicadores.length, 0) // 30

export const CREDITOS = {
  autor: 'Eduardo Faustino dos Santos Lima',
  orientadora: 'Prof.ª Dr.ª Haihani Silva Passos',
  programa: 'Programa de Pós-Graduação Profissional em Administração — Instituto Federal Goiano, Campus Rio Verde',
  linha: 'Estratégia e Inovação Organizacional',
  ano: 2026,
  titulo: 'Inovação em pequenas e médias empresas: do mapeamento cienciométrico ao framework de gestão aplicado',
}
