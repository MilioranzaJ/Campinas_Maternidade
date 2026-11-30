"""Junta os CSVs exportados do BigQuery (um por ano) em uma base única.

Uso:  python extracao/01_carregar.py
Lê:   dados/sinasc_campinas_<ano>.csv  (2016 a 2025)
Gera: dados/base.pkl  (134.750 nascimentos na nossa extração)
"""
from pathlib import Path
import numpy as np
import pandas as pd

RAIZ = Path(__file__).resolve().parents[1]
DADOS = RAIZ / "dados"
ANOS = range(2016, 2026)

partes = []
for ano in ANOS:
    arq = DADOS / f"sinasc_campinas_{ano}.csv"
    if not arq.exists():
        raise SystemExit(f"Falta {arq.name}: rode extracao/extracao_sinasc_cnes_por_ano.sql para {ano}.")
    t = pd.read_csv(arq)
    assert (t.ano == ano).all(), f"{arq.name} contém outros anos"
    partes.append(t)
df = pd.concat(partes, ignore_index=True)

# Pré-natal inadequado (Kotelchuck): "Inadequado" + "Não fez pré-natal".
# Sem classificação fica como ausente (NaN). Ausência não é zero: ela também é dado.
df["inad"] = df.adequacao_pre_natal.map({
    "Inadequado": 1, "Não fez pré-natal": 1,
    "Intermediário": 0, "Adequado": 0, "Mais que adequado": 0,
})
# Escolaridade em 3 grupos, sem o prefixo de ordenação ("1. ", "2. ", "3. ").
df["esc"] = df.escolaridade_grupo.str[3:]
# Mais de 30 consultas é tratado como erro de digitação.
df.loc[df.n_consultas > 30, "n_consultas"] = np.nan

df.to_pickle(DADOS / "base.pkl")
print(f"{len(df):,} nascimentos".replace(",", "."))
print(df.ano.value_counts().sort_index().to_string())
