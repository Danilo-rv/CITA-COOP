# Diagnóstico de Inovação para PMEs

Plataforma web gratuita de autodiagnóstico de gestão da inovação para pequenas e médias empresas. Ela implementa o framework da dissertação *Inovação em pequenas e médias empresas: do mapeamento cienciométrico ao framework de gestão aplicado* (Eduardo Faustino dos Santos Lima, PPGA/IF Goiano, Campus Rio Verde, 2026; orientação da Prof.ª Dr.ª Haihani Silva Passos).

O instrumento tem **30 indicadores** em **6 dimensões** (5 por dimensão), pontuados de 1 a 5. A plataforma calcula a média por dimensão, a pontuação geral, o estágio de maturidade (quatro faixas) e mostra um gráfico radar. Reproduz o comportamento da planilha original, com as diferenças descritas mais abaixo.

![Tela inicial](docs/capturas/inicio.png)

## Telas

| Tela | O que faz |
|---|---|
| Início | Apresenta o instrumento, as seis dimensões e a escala; oferece começar, continuar, ver o resultado ou fazer um novo diagnóstico. |
| Diagnóstico | Dados opcionais da empresa e seis passos (uma dimensão por vez). Salva a cada resposta. |
| Resultado | Pontuação geral, estágio, radar, média por dimensão, faixas, ponto mais forte e mais fraco, ordem sugerida de ação e pontos de atenção. Imprime/salva em PDF e baixa JSON e CSV. |
| Histórico | Lista os diagnósticos do aparelho, importa arquivos JSON e compara dois diagnósticos completos (radares sobrepostos e diferença por dimensão). |
| Painel do consultor | Consolida vários arquivos JSON: média do grupo, distribuição por estágio, radar médio, tabela por empresa e indicadores mais frágeis; filtros por setor e porte; exporta CSV consolidado. |
| Sobre | Origem científica, funcionamento da escala e das faixas, diferenças em relação à planilha e créditos. |

![Diagnóstico](docs/capturas/diagnostico.png)

![Resultado](docs/capturas/resultado.png)

![Histórico: comparação](docs/capturas/historico-comparacao.png)

![Painel do consultor](docs/capturas/painel.png)

No celular:

<img src="docs/capturas/resultado-celular.png" alt="Tela de resultado no celular" width="320">

## Versão publicada

Publicada em https://diagnostico-inovacao-pme.lovable.app (projeto no Lovable, recriado a partir deste código: os arquivos de cálculo, dados e telas são cópias idênticas; o roteamento usa TanStack Router, com endereços como `/resultado` em vez de `/#/resultado`, e os endereços antigos com `#/` são redirecionados). Alterações feitas aqui precisam ser levadas também ao projeto do Lovable.

## Como executar

Requer Node 20 ou superior.

```bash
npm install
npm run dev       # servidor de desenvolvimento
npm run build     # gera dist/
npm run preview   # serve dist/ em http://localhost:4174
```

## Como testar

```bash
npm test          # testes unitários (Vitest): cálculo, exportação/importação, agregação
npm run test:e2e  # testes de ponta a ponta (Playwright + node:test)
```

Os testes e2e usam o Chromium do Playwright e esperam o site em `http://localhost:4174`. Rode antes `npm run build` e, em outro terminal, `npm run preview`. Para apontar para outro endereço, defina `BASE_URL`. Os cenários cobrem as rotas, o fluxo completo, os limites das faixas, o bloqueio com 29/30, a persistência, exportação e importação, comparação no histórico, o layout em celular (390 px) e o início de um novo diagnóstico.

## Como publicar

`npm run build` gera a pasta `dist/`, um site estático. Como as rotas usam `HashRouter` (`/#/resultado`), ele funciona em qualquer hospedagem de arquivos (GitHub Pages, servidor web comum, armazenamento de objetos), sem configuração de redirecionamento. O `vite.config.js` usa `base: './'`, então o site também funciona em subcaminhos.

## Privacidade

Não há servidor, cadastro nem envio de dados. Tudo fica no `localStorage` do navegador (chaves com prefixo `inovapme:`). Limpar os dados do navegador apaga os diagnósticos; por isso o Resultado oferece o download do arquivo JSON. Os dados da empresa são opcionais.

## Formato dos arquivos

**JSON** (um diagnóstico por arquivo):

```json
{
  "tipo": "inovapme/diagnostico",
  "versaoFormato": 1,
  "exportadoEm": "2026-12-10T12:00:00.000Z",
  "diagnostico": {
    "id": "uuid",
    "versaoFramework": "1.0",
    "criadoEm": "...",
    "atualizadoEm": "...",
    "empresa": { "nome": "", "setor": "", "porte": "", "municipio": "", "uf": "", "respondente": "", "cargo": "" },
    "respostas": { "D1.1": 3, "D1.2": 4 },
    "concluido": true
  }
}
```

A importação valida o tipo, a versão do formato e do framework, os identificadores dos indicadores e as notas (somente inteiros de 1 a 5), e rejeita o arquivo com uma mensagem quando algo não confere.

**CSV**: separador `;`, decimais com vírgula, UTF-8 com BOM (abre direto no Excel), uma linha por diagnóstico. Colunas: `empresa;setor;porte;municipio;uf;data;D1.1 … D6.5;media_D1 … media_D6;geral;estagio`.

## Diferenças em relação à planilha

1. A planilha aceita notas decimais; aqui só existem notas inteiras de 1 a 5, escolhidas por botões.
2. Na planilha, uma dimensão em branco conta como 0 e puxa a média geral para baixo. Aqui a média de uma dimensão usa só os indicadores respondidos, e a pontuação geral e o estágio só aparecem com os 30 indicadores respondidos. Com tudo respondido, o resultado é idêntico ao da planilha.
3. Acréscimos, sem alterar o instrumento: dimensão mais forte e mais fraca, ordem sugerida de prioridade e lista de indicadores com nota 1 ou 2.

Faixas: até 2,00 Estágio inicial; até 3,00 Em desenvolvimento; até 4,00 Consolidado; acima disso, Referência.

## Manual de utilização

O manual (PDF, com imagens) está em `docs/manual/Manual_Diagnostico_Inovacao_PME.pdf`; uma cópia em `public/` é servida pela plataforma (links no rodapé e na página Sobre). Para regenerar:

```bash
npm run build
npx vite preview --port 4174 --host &      # deixe rodando
node docs/manual/capturas.cjs               # gera as imagens em docs/manual/img/
node docs/manual/montar_manual.mjs          # monta manual.html a partir de manual.fonte.html e framework.js
node docs/manual/gerar_pdf.cjs              # gera o PDF
cp docs/manual/Manual_Diagnostico_Inovacao_PME.pdf public/
```

## Créditos

Instrumento e textos: Eduardo Faustino dos Santos Lima (autor), orientação da Prof.ª Dr.ª Haihani Silva Passos, Programa de Pós-Graduação Profissional em Administração, Instituto Federal Goiano, Campus Rio Verde, 2026. Os dados de créditos estão em `src/dados/framework.js` (`CREDITOS`).

## Estrutura de pastas

```
index.html  package.json  vite.config.js
src/
  main.jsx  App.jsx  styles.css
  dados/framework.js      # textos, escala e faixas do instrumento (contrato de dados)
  lib/calculo.js          # regras de cálculo (funções puras)
  lib/armazenamento.js    # localStorage e hooks
  lib/exportacao.js       # JSON e CSV
  lib/agregacao.js        # consolidação do painel e diferença entre diagnósticos
  components/             # Radar (SVG próprio) e componentes de interface
  pages/                  # Inicio, Diagnostico, Resultado, Historico, Painel, Sobre
tests/                    # testes unitários
e2e/plataforma.test.cjs   # testes de ponta a ponta
docs/PLANO.md             # plano de desenvolvimento
docs/capturas/            # capturas de tela
```

## Limites desta versão

- Os dados ficam só no navegador; não há conta de usuário nem banco central. Para o piloto, as empresas enviam o arquivo JSON ao consultor.
- O conteúdo do Guia Prático (o que a evidência mostra, por que importa, como aplicar) ainda não está na plataforma; o plano prevê ligá-lo às prioridades da tela Resultado.
