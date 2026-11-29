# Onde e como nascem os bebês de Campinas

Trabalho de MO810 Feminismo de Dados (Unicamp): desigualdades interseccionais na maternidade e no pré-natal em Campinas.

Dados: SINASC/DATASUS e CNES (Ministério da Saúde). Baixamos 1996 a 2025. A análise principal é de 2016 a 2025, por local do parto, nos 10 maiores hospitais e maternidades.

![](figuras/partos_por_tipo.png)

## o que tem aqui

- `Campinas_FD.ipynb`: baixa os dados, faz as contas e gera todas as figuras
- `figuras/`: gráficos da apresentação e os mapas
- `tabelas/`: números por tipo de hospital e por hospital
- `site/`: versão interativa em React, não usamos na apresentação

## tipos de hospital

Vêm do cadastro do CNES (natureza jurídica e se atende o SUS). Os 10 hospitais cobrem 99,5% dos partos de Campinas: 192.704 de 193.752.

| tipo | natureza jurídica | atende SUS | hospitais | partos |
|---|---|---|---|---|
| A | administração pública | sim | HC Unicamp, CAISM | 20.300 |
| B | entidades sem fins lucrativos | sim | Maternidade de Campinas, Celso Pierro | 116.528 |
| C | entidades sem fins lucrativos | não | Samaritano | 8.028 |
| D | entidades empresariais | não | Renascença, Madre Theodora, Vera Cruz, Santa Tereza, São Luiz | 47.848 |

## figuras

Da apresentação:

- `partos_por_tipo.png`: de cada 100 partos, quantos em cada tipo
- `prenatal_curto_por_tipo.png`: mães com menos de 7 consultas, a cada 100, por tipo

Mapas:

- `mapa_social_raca_esc_*.png` e `mapa_social_raca_idade_*.png`: raça × escolaridade e raça × idade, a cada 100 mães
- `mapa_calor_raca_esc_*.png` e `mapa_calor_raca_idade_*.png`: os mesmos cruzamentos em mapa de calor, com a escolaridade em 5 faixas
- `mapa_hospitais.png`: onde ficam os hospitais, tamanho = nº de partos
- `mapa_negras.png` e `mapa_prenatal.png`: mães pretas e pardas, e pré-natal curto, por hospital

Qualidade do dado:

- `sem_cor_por_ano.png`: nascimentos sem raça/cor registrada, por ano

## rodar

```bash
pip install -r requirements.txt
jupyter notebook Campinas_FD.ipynb
```

A primeira vez demora, ele baixa um ano por vez do DATASUS e guarda em `dados/` (fora do git). No Colab guarda no Drive.

## cuidados

- Os mapas de calor usam a mãe **residente** em Campinas. O resto usa o **local do parto**.
- A escolaridade muda de código em 2016, por isso 2000–2015 e 2016–2025 ficam separados.
- Pré-natal curto é menos de 7 consultas. Parto sem número de consultas ou sem cor informada fica fora do percentual.
- O tipo de hospital não diz quem pagou o parto.
- Os números descrevem onde cada grupo pare. Não mostram que o hospital causa o pré-natal curto: hospital de referência recebe gestação de maior risco, e isso não foi medido.
