"""Roda a consulta de extração no BigQuery pelo Python (VS Code), um ano por vez.

Alternativa ao console do BigQuery. Pelo Python não há o limite de download do
console, mas mantemos um arquivo por ano para usar o mesmo fluxo.

Uso:  pip install basedosdados
      python extracao/00_extrair.py --projeto SEU-PROJETO-GCP [--anos 2016 2025]
Gera: dados/sinasc_campinas_<ano>.csv

Na primeira execução, o navegador abre para login com a conta Google.
ATENÇÃO: 2025 é preliminar. Reextrair pode mudar números. Se o grupo já tem os
CSVs usados na apresentação, use aqueles e não rode este script.
"""
import argparse
from pathlib import Path

import basedosdados as bd

RAIZ = Path(__file__).resolve().parents[1]
SQL = (RAIZ / "extracao" / "extracao_sinasc_cnes_por_ano.sql").read_text(encoding="utf-8")
MARCA = "AND ano = 2016"   # linha "<<< MUDE O ANO AQUI" da consulta
assert SQL.count(MARCA) == 1, "não achei a linha do ano no SQL"

ap = argparse.ArgumentParser()
ap.add_argument("--projeto", required=True, help="ID do projeto no Google Cloud (paga a consulta)")
ap.add_argument("--anos", nargs=2, type=int, default=[2016, 2025], metavar=("INICIO", "FIM"))
a = ap.parse_args()

(RAIZ / "dados").mkdir(exist_ok=True)
for ano in range(a.anos[0], a.anos[1] + 1):
    df = bd.read_sql(SQL.replace(MARCA, f"AND ano = {ano}"), billing_project_id=a.projeto)
    destino = RAIZ / "dados" / f"sinasc_campinas_{ano}.csv"
    df.to_csv(destino, index=False)
    print(ano, len(df), "linhas ->", destino.relative_to(RAIZ))
