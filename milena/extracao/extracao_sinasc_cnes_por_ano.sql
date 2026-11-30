-- =====================================================================
-- Extração SINASC + CNES — nascimentos de mães residentes em Campinas (SP)
-- Projeto "O cuidado que faltou" — MO810 Data Feminism (IC/Unicamp)
--
-- Onde rodar: console do BigQuery, com acesso ao projeto público
--             `basedosdados` (https://basedosdados.org).
-- Como rodar: UM ANO POR VEZ. Troque o ano na linha marcada com
--             "<<< MUDE O ANO AQUI" e exporte o resultado como CSV com o
--             nome dados/sinasc_campinas_<ano>.csv. Rodamos para 2016 a 2025.
--             (O console baixa no máximo uma parte das linhas de uma vez.
--             Rodando todos os anos juntos, só 57.673 das 155.281 linhas
--             vieram no download. Por isso, um ano por vez.)
--
-- O que sai: uma linha por nascido vivo, com
--   - características da mãe (raça/cor, idade, escolaridade, estado civil,
--     naturalidade);
--   - pré-natal (mês de início, nº de consultas, índice de Kotelchuck);
--   - parto (tipo, Robson, indução, local);
--   - bebê (semanas, peso, Apgar 5º min);
--   - hospital do parto, vindo do CNES: rede SUS/privada, natureza
--     jurídica, esfera.
--
-- Observações:
--   * Os códigos são traduzidos pelos dicionários da própria Base dos Dados.
--     O join compara as chaves como número ('01' = '1').
--   * CNES: usamos o registro do hospital no mesmo ano do parto (último mês
--     do ano). Se não houver, usamos o registro mais recente disponível
--     entre 2014 e 2024. Por isso, os partos de 2025 usam o cadastro de 2024.
--   * 2025 é preliminar (coluna dado_preliminar).
-- =====================================================================

WITH
-- 1. Dicionário do SINASC (códigos comparados como número: '01' = '1')
dic AS (
  SELECT nome_coluna, SAFE_CAST(chave AS INT64) AS chave_num, valor
  FROM `basedosdados.br_ms_sinasc.dicionario`
  WHERE id_tabela = 'microdados'
  QUALIFY ROW_NUMBER() OVER (
    PARTITION BY nome_coluna, SAFE_CAST(chave AS INT64)
    ORDER BY cobertura_temporal DESC) = 1
),

-- 2. Nascimentos de mães residentes em Campinas
base AS (
  SELECT
    ano, id_municipio_nascimento, codigo_estabelecimento, local_nascimento,
    raca_cor_mae, idade_mae,
    escolaridade_mae, escolaridade_2010_mae, escolaridade_2010_agr_mae, serie_escolar_mae,
    estado_civil_mae, ocupacao_mae, id_pais_mae, id_uf_mae, id_municipio_mae, idade_pai,
    SAFE_CAST(inicio_pre_natal AS INT64) AS mes_inicio,
    NULLIF(pre_natal, 99)                AS n_consultas,
    pre_natal_agr, classificacao_pre_natal,
    gestacoes_ant, quantidade_filhos_mortos, quantidade_parto_cesareo,
    tipo_gravidez, semana_gestacao, tipo_robson, tipo_parto,
    cesarea_antes_parto, inducao_parto, peso, apgar5,
    raca_cor AS raca_cor_bebe, dado_preliminar
  FROM `basedosdados.br_ms_sinasc.microdados`
  WHERE id_municipio_residencia = '3509502'
    AND ano = 2016   -- <<< MUDE O ANO AQUI (rodamos de 2016 a 2025, um ano por vez)
),

-- 3. Hospitais onde essas mães deram à luz
hospitais AS (
  SELECT DISTINCT SAFE_CAST(codigo_estabelecimento AS INT64) AS cnes_num
  FROM base
  WHERE codigo_estabelecimento IS NOT NULL
),

-- 4. Dicionário do CNES (código normalizado: '05' = '5', 'M' = 'M')
dic_cnes AS (
  SELECT
    nome_coluna,
    COALESCE(CAST(SAFE_CAST(chave AS INT64) AS STRING), TRIM(CAST(chave AS STRING))) AS chave_norm,
    valor
  FROM `basedosdados.br_ms_cnes.dicionario`
  WHERE id_tabela = 'estabelecimento'
  QUALIFY ROW_NUMBER() OVER (
    PARTITION BY nome_coluna, COALESCE(CAST(SAFE_CAST(chave AS INT64) AS STRING), TRIM(CAST(chave AS STRING)))
    ORDER BY cobertura_temporal DESC) = 1
),

-- 5. Registros do CNES desses hospitais (códigos e indicadores normalizados)
cnes_reg AS (
  SELECT
    SAFE_CAST(e.id_estabelecimento_cnes AS INT64) AS cnes_num,
    e.ano, e.mes,
    e.id_municipio AS hosp_municipio,
    e.cep          AS hosp_cep,
    COALESCE(CAST(SAFE_CAST(CAST(e.tipo_esfera_administrativa AS STRING) AS INT64) AS STRING), TRIM(CAST(e.tipo_esfera_administrativa AS STRING))) AS esfera_cod,
    COALESCE(CAST(SAFE_CAST(CAST(e.id_natureza_juridica AS STRING) AS INT64) AS STRING), TRIM(CAST(e.id_natureza_juridica AS STRING)))           AS natureza_juridica_cod,
    COALESCE(CAST(SAFE_CAST(CAST(e.tipo_natureza_administrativa AS STRING) AS INT64) AS STRING), TRIM(CAST(e.tipo_natureza_administrativa AS STRING))) AS natureza_adm_cod,
    COALESCE(CAST(SAFE_CAST(CAST(e.tipo_gestao AS STRING) AS INT64) AS STRING), TRIM(CAST(e.tipo_gestao AS STRING)))                             AS gestao_cod,
    COALESCE(CAST(SAFE_CAST(CAST(e.tipo_unidade AS STRING) AS INT64) AS STRING), TRIM(CAST(e.tipo_unidade AS STRING)))                           AS tipo_unidade_cod,
    CASE WHEN LOWER(CAST(e.indicador_vinculo_sus AS STRING)) IN ('1','true','s','sim') THEN 1
         WHEN LOWER(CAST(e.indicador_vinculo_sus AS STRING)) IN ('0','false','n','nao','não') THEN 0 END AS vinculo_sus,
    CASE WHEN LOWER(CAST(e.indicador_atendimento_internacao_sus AS STRING)) IN ('1','true','s','sim') THEN 1
         WHEN LOWER(CAST(e.indicador_atendimento_internacao_sus AS STRING)) IN ('0','false','n','nao','não') THEN 0 END AS internacao_sus,
    CASE WHEN LOWER(CAST(e.indicador_atendimento_internacao_particular AS STRING)) IN ('1','true','s','sim') THEN 1
         WHEN LOWER(CAST(e.indicador_atendimento_internacao_particular AS STRING)) IN ('0','false','n','nao','não') THEN 0 END AS internacao_particular,
    CASE WHEN LOWER(CAST(e.indicador_atendimento_internacao_plano_seguro_proprio AS STRING)) IN ('1','true','s','sim')
           OR LOWER(CAST(e.indicador_atendimento_internacao_plano_seguro_terceiro AS STRING)) IN ('1','true','s','sim') THEN 1
         WHEN LOWER(CAST(e.indicador_atendimento_internacao_plano_seguro_proprio AS STRING)) IN ('0','false','n','nao','não')
          AND LOWER(CAST(e.indicador_atendimento_internacao_plano_seguro_terceiro AS STRING)) IN ('0','false','n','nao','não') THEN 0 END AS internacao_plano,
    CASE WHEN LOWER(CAST(e.indicador_instalacao_hospitalar_centro_obstetrico AS STRING)) IN ('1','true','s','sim') THEN 1
         WHEN LOWER(CAST(e.indicador_instalacao_hospitalar_centro_obstetrico AS STRING)) IN ('0','false','n','nao','não') THEN 0 END AS centro_obstetrico
  FROM `basedosdados.br_ms_cnes.estabelecimento` e
  JOIN hospitais h ON h.cnes_num = SAFE_CAST(e.id_estabelecimento_cnes AS INT64)
  WHERE e.ano BETWEEN 2014 AND 2024
    AND e.sigla_uf = 'SP'
),

-- 6. Tradução e classificação da rede de cada hospital
cnes_dec AS (
  SELECT
    r.*,
    d_esf.valor AS hosp_esfera_administrativa,
    d_nat.valor AS hosp_natureza_juridica,
    d_nad.valor AS hosp_natureza_administrativa,
    d_ges.valor AS hosp_gestao,
    d_tun.valor AS hosp_tipo_unidade,
    CASE
      WHEN r.internacao_sus = 1 AND COALESCE(r.internacao_particular, 0) = 0 AND COALESCE(r.internacao_plano, 0) = 0 THEN 'Só SUS'
      WHEN COALESCE(r.internacao_sus, 0) = 0 AND (r.internacao_particular = 1 OR r.internacao_plano = 1) THEN 'Só privada (particular ou plano)'
      WHEN r.internacao_sus = 1 AND (r.internacao_particular = 1 OR r.internacao_plano = 1) THEN 'Mista (SUS e privada)'
      ELSE 'Sem informação'
    END AS hosp_rede
  FROM cnes_reg r
  LEFT JOIN dic_cnes d_esf ON d_esf.nome_coluna = 'tipo_esfera_administrativa'   AND d_esf.chave_norm = r.esfera_cod
  LEFT JOIN dic_cnes d_nat ON d_nat.nome_coluna = 'id_natureza_juridica'         AND d_nat.chave_norm = r.natureza_juridica_cod
  LEFT JOIN dic_cnes d_nad ON d_nad.nome_coluna = 'tipo_natureza_administrativa' AND d_nad.chave_norm = r.natureza_adm_cod
  LEFT JOIN dic_cnes d_ges ON d_ges.nome_coluna = 'tipo_gestao'                  AND d_ges.chave_norm = r.gestao_cod
  LEFT JOIN dic_cnes d_tun ON d_tun.nome_coluna = 'tipo_unidade'                 AND d_tun.chave_norm = r.tipo_unidade_cod
),

-- 7. Um registro por hospital e ano (último mês) e, como reserva, o mais recente de cada hospital
cnes_ano AS (
  SELECT * FROM cnes_dec
  WHERE TRUE
  QUALIFY ROW_NUMBER() OVER (PARTITION BY cnes_num, ano ORDER BY mes DESC) = 1
),
cnes_ult AS (
  SELECT * FROM cnes_dec
  WHERE TRUE
  QUALIFY ROW_NUMBER() OVER (PARTITION BY cnes_num ORDER BY ano DESC, mes DESC) = 1
)

SELECT
  b.ano,

  -- MÃE
  d_raca.valor AS raca_cor_mae,
  b.idade_mae,
  CASE WHEN b.idade_mae < 20 THEN '<20' WHEN b.idade_mae < 35 THEN '20-34'
       WHEN b.idade_mae >= 35 THEN '35+' END AS faixa_idade,
  b.escolaridade_2010_mae       AS esc2010_cod,
  d_esc.valor                   AS escolaridade_2010,
  CASE WHEN SAFE_CAST(b.escolaridade_2010_mae AS INT64) IN (0, 1, 2) THEN '1. Até o fundamental'
       WHEN SAFE_CAST(b.escolaridade_2010_mae AS INT64) = 3          THEN '2. Ensino médio'
       WHEN SAFE_CAST(b.escolaridade_2010_mae AS INT64) IN (4, 5)    THEN '3. Ensino superior'
  END AS escolaridade_grupo,
  b.escolaridade_2010_agr_mae   AS esc2010_agr_cod,
  d_esc_agr.valor               AS escolaridade_2010_detalhada,
  b.serie_escolar_mae,
  b.escolaridade_mae            AS esc_anos_cod,
  d_esc_anos.valor              AS escolaridade_anos_estudo,
  b.estado_civil_mae            AS estado_civil_cod,
  d_civ.valor                   AS estado_civil_mae,
  b.ocupacao_mae,
  b.idade_pai,

  -- NATURALIDADE
  b.id_pais_mae,
  b.id_uf_mae,
  b.id_municipio_mae,
  CASE LEFT(CAST(b.id_uf_mae AS STRING), 1)
    WHEN '1' THEN 'Norte'  WHEN '2' THEN 'Nordeste' WHEN '3' THEN 'Sudeste'
    WHEN '4' THEN 'Sul'    WHEN '5' THEN 'Centro-Oeste' END AS regiao_naturalidade_mae,

  -- PRÉ-NATAL
  IF(b.mes_inicio BETWEEN 1 AND 9, b.mes_inicio, NULL) AS mes_inicio_pre_natal,
  b.n_consultas,
  d_agr.valor AS faixa_consultas,
  d_cls.valor AS adequacao_pre_natal,
  CASE WHEN b.mes_inicio BETWEEN 1 AND 3 THEN 1 WHEN b.mes_inicio BETWEEN 4 AND 9 THEN 0 END AS inicio_1o_trimestre,
  CASE WHEN SAFE_CAST(b.pre_natal_agr AS INT64) = 1 THEN 1
       WHEN SAFE_CAST(b.pre_natal_agr AS INT64) IN (2, 3, 4) THEN 0 END AS nenhuma_consulta,
  CASE WHEN SAFE_CAST(b.pre_natal_agr AS INT64) = 4 THEN 1
       WHEN SAFE_CAST(b.pre_natal_agr AS INT64) IN (1, 2, 3) THEN 0 END AS consultas_7_ou_mais,
  CASE WHEN b.n_consultas IS NULL OR b.mes_inicio IS NULL OR b.mes_inicio NOT BETWEEN 1 AND 9 THEN NULL
       WHEN b.n_consultas >= 6 AND b.mes_inicio <= 3 THEN 1 ELSE 0 END AS seis_consultas_inicio_precoce,
  CASE WHEN SAFE_CAST(b.classificacao_pre_natal AS INT64) IN (4, 5) THEN 1
       WHEN SAFE_CAST(b.classificacao_pre_natal AS INT64) IN (1, 2, 3) THEN 0 END AS pre_natal_adequado,

  -- HISTÓRICO REPRODUTIVO
  b.gestacoes_ant, b.quantidade_filhos_mortos, b.quantidade_parto_cesareo,

  -- PARTO
  b.tipo_gravidez,
  SAFE_CAST(b.tipo_robson AS INT64) AS grupo_robson,
  d_parto.valor AS tipo_parto,
  d_ces.valor   AS cesarea_antes_trabalho_parto,
  d_ind.valor   AS inducao_parto,
  d_loc.valor   AS local_nascimento,
  b.id_municipio_nascimento,
  b.codigo_estabelecimento,

  -- HOSPITAL DO PARTO (CNES; registro do mesmo ano ou, na falta, o mais recente)
  COALESCE(ca.ano, cu.ano)                                             AS hosp_cnes_ano_referencia,
  COALESCE(ca.hosp_rede, cu.hosp_rede)                                 AS hosp_rede,
  COALESCE(ca.vinculo_sus, cu.vinculo_sus)                             AS hosp_vinculo_sus,
  COALESCE(ca.internacao_sus, cu.internacao_sus)                       AS hosp_internacao_sus,
  COALESCE(ca.internacao_particular, cu.internacao_particular)         AS hosp_internacao_particular,
  COALESCE(ca.internacao_plano, cu.internacao_plano)                   AS hosp_internacao_plano,
  COALESCE(ca.esfera_cod, cu.esfera_cod)                               AS hosp_esfera_cod,
  COALESCE(ca.hosp_esfera_administrativa, cu.hosp_esfera_administrativa)     AS hosp_esfera_administrativa,
  COALESCE(ca.natureza_juridica_cod, cu.natureza_juridica_cod)         AS hosp_natureza_juridica_cod,
  COALESCE(ca.hosp_natureza_juridica, cu.hosp_natureza_juridica)       AS hosp_natureza_juridica,
  COALESCE(ca.hosp_natureza_administrativa, cu.hosp_natureza_administrativa) AS hosp_natureza_administrativa,
  COALESCE(ca.hosp_gestao, cu.hosp_gestao)                             AS hosp_gestao,
  COALESCE(ca.hosp_tipo_unidade, cu.hosp_tipo_unidade)                 AS hosp_tipo_unidade,
  COALESCE(ca.centro_obstetrico, cu.centro_obstetrico)                 AS hosp_centro_obstetrico,
  COALESCE(ca.hosp_municipio, cu.hosp_municipio)                       AS hosp_municipio,
  COALESCE(ca.hosp_cep, cu.hosp_cep)                                   AS hosp_cep,

  -- BEBÊ
  b.semana_gestacao,
  CASE WHEN b.semana_gestacao < 37 THEN 1 WHEN b.semana_gestacao >= 37 THEN 0 END AS prematuro,
  b.peso,
  CASE WHEN b.peso < 2500 THEN 1 WHEN b.peso >= 2500 THEN 0 END AS baixo_peso,
  b.apgar5,
  CASE WHEN b.apgar5 < 7 THEN 1 WHEN b.apgar5 BETWEEN 7 AND 10 THEN 0 END AS apgar5_baixo,
  d_rnr.valor AS raca_cor_bebe,

  b.dado_preliminar
FROM base b
LEFT JOIN dic d_raca     ON d_raca.nome_coluna     = 'raca_cor_mae'              AND d_raca.chave_num     = SAFE_CAST(b.raca_cor_mae AS INT64)
LEFT JOIN dic d_esc      ON d_esc.nome_coluna      = 'escolaridade_2010_mae'     AND d_esc.chave_num      = SAFE_CAST(b.escolaridade_2010_mae AS INT64)
LEFT JOIN dic d_esc_agr  ON d_esc_agr.nome_coluna  = 'escolaridade_2010_agr_mae' AND d_esc_agr.chave_num  = SAFE_CAST(b.escolaridade_2010_agr_mae AS INT64)
LEFT JOIN dic d_esc_anos ON d_esc_anos.nome_coluna = 'escolaridade_mae'          AND d_esc_anos.chave_num = SAFE_CAST(b.escolaridade_mae AS INT64)
LEFT JOIN dic d_civ      ON d_civ.nome_coluna      = 'estado_civil_mae'          AND d_civ.chave_num      = SAFE_CAST(b.estado_civil_mae AS INT64)
LEFT JOIN dic d_agr      ON d_agr.nome_coluna      = 'pre_natal_agr'             AND d_agr.chave_num      = SAFE_CAST(b.pre_natal_agr AS INT64)
LEFT JOIN dic d_cls      ON d_cls.nome_coluna      = 'classificacao_pre_natal'   AND d_cls.chave_num      = SAFE_CAST(b.classificacao_pre_natal AS INT64)
LEFT JOIN dic d_parto    ON d_parto.nome_coluna    = 'tipo_parto'                AND d_parto.chave_num    = SAFE_CAST(b.tipo_parto AS INT64)
LEFT JOIN dic d_ces      ON d_ces.nome_coluna      = 'cesarea_antes_parto'       AND d_ces.chave_num      = SAFE_CAST(b.cesarea_antes_parto AS INT64)
LEFT JOIN dic d_ind      ON d_ind.nome_coluna      = 'inducao_parto'             AND d_ind.chave_num      = SAFE_CAST(b.inducao_parto AS INT64)
LEFT JOIN dic d_loc      ON d_loc.nome_coluna      = 'local_nascimento'          AND d_loc.chave_num      = SAFE_CAST(b.local_nascimento AS INT64)
LEFT JOIN dic d_rnr      ON d_rnr.nome_coluna      = 'raca_cor'                  AND d_rnr.chave_num      = SAFE_CAST(b.raca_cor_bebe AS INT64)
LEFT JOIN cnes_ano ca    ON ca.cnes_num = SAFE_CAST(b.codigo_estabelecimento AS INT64) AND ca.ano = b.ano
LEFT JOIN cnes_ult cu    ON cu.cnes_num = SAFE_CAST(b.codigo_estabelecimento AS INT64)
