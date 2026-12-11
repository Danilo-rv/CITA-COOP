# Plataforma web do Framework de Indicadores de Gestão da Inovação para PMEs

Plano de desenvolvimento. Documento de referência para todos os agentes que constroem a plataforma.

## 1. Origem e objetivo

A dissertação *Inovação em pequenas e médias empresas: do mapeamento cienciométrico ao framework de gestão aplicado* (Eduardo Faustino dos Santos Lima, PPGA/IF Goiano, Campus Rio Verde, 2026; orientadora Prof.ª Dr.ª Haihani Silva Passos) mapeou 13.314 documentos (10.702 em análise de rede, 2015–2025) e encontrou quatro clusters temáticos: Inovação; Desempenho; Capacidades e orientação estratégica; PME e transformação digital (o menos consolidado). Desse mapa saiu o produto técnico-tecnológico: uma **matriz de autodiagnóstico** em planilha, com 30 indicadores em 6 dimensões, notas de 1 a 5, média por dimensão, pontuação geral, gráfico radar e interpretação por faixa.

O plano de intervenção da dissertação prevê três etapas: validação do conteúdo; **aplicação piloto com PMEs de Rio Verde-GO** (parceria com Sebrae e associações); e **disponibilização pública e gratuita em formato digital**. A plataforma web atende às duas últimas: qualquer gestor faz o autodiagnóstico no navegador, sem cadastro, e um consultor consolida os resultados de um grupo de empresas no piloto.

## 2. Como a planilha funciona (comportamento a reproduzir)

| Aba | Conteúdo | Regra |
|---|---|---|
| Instruções | Como usar, escala, origem do instrumento | Texto fixo |
| Autodiagnóstico | 6 blocos de 5 indicadores; coluna "Pontuação (1-5)" | Média da dimensão = `IFERROR(AVERAGE(5 notas),0)`; geral = `AVERAGE(6 médias)` |
| Resultado | Tabela das 6 médias + geral, radar, 4 faixas, "Seu estágio atual" | `<=2` Estágio inicial; `<=3` Em desenvolvimento; `<=4` Consolidado; senão Referência; `0` → "(preencha o autodiagnóstico)" |

Os textos, a escala e as faixas estão transcritos em `src/dados/framework.js`, que é o **contrato de dados**: nenhum agente altera esse arquivo.

### Defeitos da planilha que a web corrige (e documenta na tela Sobre)

1. A validação aceita decimais (1,5; 3,7). **Na web só existem notas inteiras de 1 a 5**, escolhidas por botões.
2. Dimensão vazia vira 0 e puxa a média geral para baixo (ex.: 5 dimensões com nota 5 e uma em branco dão 4,17). **Na web a média de uma dimensão usa só os indicadores respondidos; a pontuação geral e o estágio só aparecem com os 30 indicadores respondidos.** Com tudo respondido, o resultado é idêntico ao da planilha (média das 6 médias = média das 30 notas, pois cada dimensão tem 5 indicadores).
3. A planilha interpreta só a nota geral. **A web acrescenta, sem mudar o instrumento:** dimensão mais forte e mais fraca, ordem sugerida de prioridade (menor média primeiro; em empate, a ordem D1, D3, D2, D4, D5, D6, porque a faixa "Estágio inicial" manda começar por Estratégia e Cultura) e os indicadores com nota 1 ou 2 como pontos de atenção.

## 3. Regras de cálculo (`src/lib/calculo.js`)

Funções puras, sem React, cobertas por testes unitários:

- `mediaDimensao(respostas, dimensao)` → número ou `null` se nenhum indicador respondido.
- `progresso(respostas)` → `{ respondidos, total: 30, porDimensao: {D1: n, ...}, completo }`.
- `pontuacaoGeral(respostas)` → média das 6 médias se completo, senão `null`.
- `classificar(pontuacao)` → objeto de `FAIXAS`. Regra exata: `p <= 2` inicial; `p <= 3` desenvolvimento; `p <= 4` consolidado; senão referência. `null` → `null`.
- `resumo(respostas)` → `{ medias: {D1..D6}, geral, faixa, maisForte, maisFraca, prioridades: [ids], atencao: [ids de indicadores com nota <= 2] }`.
- `formatarNota(n)` → `"3,40"` (pt-BR, 2 casas); `null` → `"—"`.
- Validação: `notaValida(v)` aceita só inteiros 1–5. Respostas inválidas são ignoradas.

Casos de teste obrigatórios: tudo 1 → 1,00 inicial; tudo 2 → 2,00 inicial (limite); um único 3 e o resto 2 → 2,03 desenvolvimento; tudo 3 → desenvolvimento; tudo 4 → consolidado (limite); tudo 5 → referência; incompleto → geral `null`; dimensão vazia → `null` (não 0); equivalência com a planilha num caso misto calculado à mão.

## 4. Modelo de dados e armazenamento

Sem servidor nesta versão. Tudo fica no `localStorage` do navegador (prefixo `inovapme:`), como no protótipo CITA-COOP.

```js
// Diagnóstico
{
  id: 'uuid',                       // crypto.randomUUID()
  versaoFramework: '1.0',
  criadoEm: '2026-12-10T12:00:00.000Z',
  atualizadoEm: '...',
  empresa: { nome: '', setor: '', porte: '', municipio: '', uf: '', respondente: '', cargo: '' }, // todos opcionais
  respostas: { 'D1.1': 3, ... },    // só inteiros 1–5
  concluido: false                  // true quando os 30 estão respondidos e o usuário viu o resultado
}
```

Chaves: `inovapme:diagnosticos` (lista), `inovapme:atual` (id do diagnóstico em andamento).
Porte (opcional, lista): Microempresa, Pequena empresa, Média empresa. Setor (opcional, lista): Agronegócio e agroindústria, Indústria, Comércio, Serviços, Tecnologia, Outro.

**Arquivo de exportação** (`.json`, um diagnóstico por arquivo):
```json
{ "tipo": "inovapme/diagnostico", "versaoFormato": 1, "exportadoEm": "...", "diagnostico": { ... } }
```
A importação valida `tipo`, `versaoFramework` e cada nota; rejeita com mensagem clara o que não confere.

**CSV** (separador `;`, decimais com vírgula, UTF-8 com BOM para abrir no Excel): uma linha por diagnóstico, colunas `empresa;setor;porte;municipio;uf;data;D1.1…D6.5;media_D1…media_D6;geral;estagio`.

## 5. Telas e navegação

Menu: Início · Diagnóstico · Resultado · Histórico · Painel do consultor · Sobre. Linguagem simples, para gestor sem formação em pesquisa (princípio central da dissertação, Seção 4.6).

| Rota | Tela | Conteúdo |
|---|---|---|
| `/` | Início | O que é, para quem, 10–15 minutos, sem cadastro, dados ficam no aparelho. Botões "Começar diagnóstico" / "Continuar diagnóstico". As 6 dimensões em cartões. |
| `/diagnostico` | Diagnóstico | Passo 0: dados da empresa (opcionais, pode pular). Passos 1–6: uma dimensão por vez, 5 indicadores, cada um com 5 botões (rádio) mostrando número e rótulo da escala; descrição da escala visível. Barra de progresso (n/30) e marcadores por dimensão. Salva a cada clique. "Anterior"/"Próxima"; "Ver resultado" habilitado só com 30/30 (senão lista o que falta, com link para o passo). |
| `/resultado` | Resultado | Radar das 6 dimensões (0–5); tabela das médias; pontuação geral grande; estágio com o texto da faixa; as 4 faixas com a atual destacada; mais forte/mais fraca; prioridades; pontos de atenção. Botões: Imprimir/Salvar PDF (CSS de impressão, A4), Baixar JSON, Baixar CSV, Novo diagnóstico. Se incompleto: aviso e link para continuar. |
| `/historico` | Histórico | Lista dos diagnósticos do aparelho (empresa, data, geral, estágio), abrir, excluir (com confirmação), importar JSON. Comparar dois: radares sobrepostos e diferença por dimensão (reaplicação após 6–12 meses). |
| `/painel` | Painel do consultor | Para o piloto (Sebrae/associações). Importa vários JSON de uma vez (ou usa os do Histórico). Mostra: n empresas, média geral, distribuição por estágio (barras), radar médio, tabela por empresa ordenável, média por indicador (os 30, do menor para o maior). Filtros por setor e porte. Exporta CSV consolidado. Nada sai do navegador. |
| `/sobre` | Sobre | Origem científica (corpus, bases, clusters → dimensões), como a escala e as faixas funcionam, as diferenças em relação à planilha (Seção 2), créditos, como citar, limites. |

Rotas com `HashRouter` (site estático hospedável em qualquer servidor de arquivos, inclusive GitHub Pages).

## 6. Arquitetura

```
framework-inovacao/
  index.html  package.json  vite.config.js
  src/
    main.jsx  App.jsx  styles.css
    dados/framework.js        # contrato (não editar)
    lib/calculo.js            # regras puras
    lib/armazenamento.js      # localStorage, CRUD de diagnósticos, hook useDiagnosticos
    lib/exportacao.js         # JSON (exportar/importar/validar) e CSV
    components/Radar.jsx      # SVG próprio, 1..n séries, acessível (role="img", <title>, tabela alternativa)
    components/ui.jsx         # Botao, Cartao, BarraProgresso, Aviso, Layout com menu
    pages/Inicio.jsx Diagnostico.jsx Resultado.jsx Historico.jsx Painel.jsx Sobre.jsx
  tests/calculo.test.js  tests/exportacao.test.js
  e2e/plataforma.test.cjs     # Playwright via node:test, como no CITA-COOP
```

Pilha: React 18, Vite 5, react-router-dom 6 (HashRouter), Vitest 2. Sem biblioteca de gráficos (radar em SVG). Sem dependências de UI. Fonte do sistema. Mesma pilha do `app/` do CITA-COOP para facilitar manutenção.

Visual: sóbrio, institucional, legível no celular (gestor responde no telefone). Uma cor por dimensão (6 cores com contraste AA sobre branco), usadas no radar, nos cartões e nos passos. Alvos de toque ≥ 44 px. Navegação por teclado nos botões de nota (grupo de rádio). `lang="pt-BR"`.

## 7. Fases e divisão do trabalho entre modelos

O planejamento, o contrato de dados e a revisão final ficam com o modelo Opus. A construção fica com modelos menores:

| Fase | Agente | Entrega | Depende de |
|---|---|---|---|
| 1 | Sonnet | Projeto Vite, `calculo.js`, `armazenamento.js`, `exportacao.js`, `Radar.jsx`, `ui.jsx`, `App.jsx` com rotas e páginas-esqueleto, testes unitários passando, build passando | — |
| 2a | Sonnet | `Diagnostico.jsx` e `Resultado.jsx` (inclui CSS de impressão) | 1 |
| 2b | Sonnet | `Historico.jsx` e `Painel.jsx` | 1 |
| 2c | Haiku | `Inicio.jsx` e `Sobre.jsx` (conteúdo textual a partir deste plano e de `framework.js`) | 1 |
| 3 | Sonnet | Testes ponta a ponta (Playwright), README, capturas de tela, build final | 2 |
| 4 | Opus | Revisão de fidelidade à planilha e ao plano, correções, commit | 3 |

Regras para os agentes: cada um só edita os arquivos da sua fase; não altera `src/dados/framework.js`; não faz commit (o commit é feito na revisão); roda `npm test` e `npm run build` antes de terminar; relata o que fez e o que ficou pendente.

## 8. Fora do escopo desta versão (próximas etapas)

- Conta de usuário e banco central (Supabase) para o piloto em larga escala; esquema a projetar a partir do modelo da Seção 4.
- Conteúdo do Guia Prático (estrutura tripartite: o que a evidência mostra / por que importa para a PME / como aplicar) ligado a cada dimensão no resultado. O texto do guia não está neste repositório; quando o autor fornecê-lo, entra como `src/dados/guia.js` e aparece na tela Resultado, junto às prioridades.
- Benchmark regional (média das PMEs de Rio Verde) a partir dos dados do piloto.
