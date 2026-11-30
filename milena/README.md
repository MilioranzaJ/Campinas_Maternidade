# O cuidado que faltou — pré-natal e raça em Campinas (2016–2025)

Este repositório guarda o código que extrai e analisa os nascimentos de mães residentes em Campinas (SP) registrados no SINASC. A pergunta é como o acesso ao pré-natal e os desfechos do parto se distribuem por raça/cor da mãe.

Trabalho da disciplina **MO810 – Data Feminism** (IC/Unicamp, Profa. Sandra Avila).
Grupo: Amaru Villasante Leon, Julia Milioranza Gomes e Milena de Faria Silva.

## De onde vêm os dados

| Fonte | Tabela na Base dos Dados | Uso |
|---|---|---|
| SINASC (Ministério da Saúde) | `basedosdados.br_ms_sinasc.microdados` | Uma linha por nascido vivo, a partir da Declaração de Nascido Vivo |
| CNES (Ministério da Saúde) | `basedosdados.br_ms_cnes.estabelecimento` | Características do hospital do parto (SUS/privado, natureza jurídica) |
| Dicionários | `br_ms_sinasc.dicionario`, `br_ms_cnes.dicionario` | Tradução dos códigos |

- **Recorte:** mães com município de residência Campinas (`id_municipio_residencia = '3509502'`), de 2016 a 2025.
- **Ressalva sobre 2025:** os dados são **preliminares**.
- **Tamanho da base final:** 134.750 nascimentos.

## Como reproduzir

```
Rode de dentro da pasta milena/:
extracao/extracao_sinasc_cnes_por_ano.sql  →  dados/sinasc_campinas_<ano>.csv  (BigQuery, 1 ano por vez)
  ou extracao/00_extrair.py                →  idem, pelo Python/VS Code
extracao/01_carregar.py                    →  dados/base.pkl
extracao/02_analise.py                     →  resultados/*.json  (todos os números)
visualizacao/03_visualizacoes.py           →  saida/paginas/*.html e saida/slides/*.html
visualizacao/04_videos.py                  →  saida/videos/*.mp4  (opcional)
extracao/05_conferir_datasus.py            →  compara a extração com os arquivos do DATASUS  (opcional)
```

1. **Extração.** Você precisa de um projeto Google Cloud próprio; a Base dos Dados explica como configurar. Há duas opções:
   - **Console do BigQuery:** abra `extracao/extracao_sinasc_cnes_por_ano.sql`, troque o ano na linha `<<< MUDE O ANO AQUI` e exporte como `dados/sinasc_campinas_<ano>.csv`. Repita para cada ano de 2016 a 2025. É um ano por vez porque o console não baixa tudo de uma vez: com todos os anos juntos, vieram só 57.673 de 155.281 linhas.
   - **VS Code:** `pip install basedosdados` e `python extracao/00_extrair.py --projeto SEU-PROJETO`.
2. **Instale:** `pip install -r requirements.txt`.
3. **Rode em ordem:** `extracao/01_carregar.py`, `extracao/02_analise.py`, `visualizacao/03_visualizacoes.py`. Os números da apresentação ficam em `resultados/P.json`; as visualizações, em `saida/`.
4. **Confira (opcional):** `pip install pyreaddbc` e `python extracao/05_conferir_datasus.py`. O script baixa os arquivos originais do SINASC de SP no FTP do DATASUS (cerca de 280 MB) e compara com a extração: total por ano, cada campo, registro a registro e os indicadores principais. Na nossa conferência, os 134.750 registros foram idênticos.

Os CSVs não estão no repositório (cerca de 48 MB). Eles saem da consulta acima.

## Definições usadas

| Indicador | Definição |
|---|---|
| Pré-natal inadequado | Índice de Kotelchuck (`classificacao_pre_natal`) = "Inadequado" ou "Não fez pré-natal" |
| Início tardio | Primeira consulta no 4º mês de gestação ou depois (`mes_inicio_pre_natal >= 4`) |
| Escolaridade | 3 grupos (escolaridade 2010): até o fundamental / médio / superior |
| Prematuro, baixo peso, Apgar baixo | < 37 semanas; < 2.500 g; Apgar no 5º minuto < 7 |
| Gestação de baixo risco (Robson 1–5) | Feto único, cefálico, a termo |
| Excesso | Padronização indireta: casos observados menos os casos esperados se mães pretas e pardas tivessem as taxas das mães brancas da mesma idade (e escolaridade) |
| Razões de chances | Regressão logística com controles progressivos: idade, estado civil e ano; + escolaridade; + hospital |
| Hospital | Natureza jurídica do CNES: 1xxx pública, 2xxx privada, 3xxx filantrópica |

## O que os dados não contam

Seguindo *Data Feminism* (D'Ignazio e Klein), tratamos a ausência de dado como informação:

- **Quem preenche os dados:** a raça/cor é a declarada na Declaração de Nascido Vivo. Quem preenche a declaração é a equipe do hospital, não a mãe.
- **Campos em branco:** a falta de dado não é distribuída por igual. A análise mede quanto falta por raça/cor, por faixa de consultas e por hospital. Um exemplo é a idade do pai: ela é quase sempre registrada em hospitais privados e ficou vazia na maior maternidade até 2023.
- **Vínculo com o CNES:** 13,5% dos partos de 2016 ficaram sem vínculo com um hospital no CNES. Nos demais anos, a perda fica abaixo de 1%.
- **O que o formulário não pergunta:** a declaração não registra transporte, rede de apoio, trabalho, licença-maternidade ou experiências de discriminação. Os números mostram desigualdade, mas não explicam suas causas sozinhos.

## Estrutura

```
milena/
  extracao/
    extracao_sinasc_cnes_por_ano.sql   consulta de extração (SINASC + CNES + dicionários)
    00_extrair.py                      extração pelo Python (alternativa ao console)
    01_carregar.py                     junta os CSVs e cria as variáveis derivadas
    02_analise.py                      indicadores, regressões, dados faltantes, dados dos gráficos
    05_conferir_datasus.py             confere a extração com os arquivos originais do DATASUS
  visualizacao/
    03_visualizacoes.py                preenche os modelos HTML com os resultados
    04_videos.py                       grava as animações dos slides em MP4
    paginas/*.template.html            páginas: corações, bebês, cem arcos, memorial de arcos
    slides/*.template.html             animações dos slides: diferença, semanas, nascimento, rastro
  dados/, resultados/, saida/          (não versionados) gerados pelos scripts; dados/datasus/ guarda os .dbc
```

## Créditos

- **Dados:** Ministério da Saúde (SINASC, CNES), tratados e disponibilizados pela [Base dos Dados](https://basedosdados.org).
- **Quem gera o dado:** os registros existem por causa do trabalho das equipes de saúde, que preenchem e conferem cada Declaração de Nascido Vivo.
- **Referencial:** D'Ignazio, C.; Klein, L. F. *Data Feminism*. MIT Press, 2020. Capítulos 6 ("The Numbers Don't Speak for Themselves") e 7 ("Show Your Work").
- **Apoio:** o código foi escrito com ajuda do Claude (Anthropic).
