"""Confere a extração da Base dos Dados com os arquivos originais do DATASUS.

Uso:  pip install pyreaddbc
      python extracao/05_conferir_datasus.py   (depois de 00_extrair.py e 02_analise.py)
Lê:   dados/sinasc_campinas_<ano>.csv, resultados/P.json
Baixa: dados/datasus/DNSP<ano>.dbc  (SINASC de SP, ~280 MB no total; só o que faltar)

Compara as mães residentes em Campinas (CODMUNRES 350950), 2016–2025, de quatro formas:
  1. total de nascimentos por ano;
  2. distribuição de cada campo usado na análise, ano a ano;
  3. registro a registro (multiconjunto de todos os campos);
  4. indicadores principais recalculados direto do DATASUS x resultados/P.json.
Na nossa conferência (nov/2026), tudo bateu: 134.750 registros idênticos.
Observação: 2025 vem da pasta PRELIM do DATASUS e pode mudar.
"""
import ftplib
import json
import os
import tempfile
import time
from pathlib import Path

import numpy as np
import pandas as pd
from pyreaddbc import dbc2dbf

RAIZ = Path(__file__).resolve().parents[1]
DS = RAIZ / "dados" / "datasus"
DS.mkdir(parents=True, exist_ok=True)
ANOS = range(2016, 2026)
CACHE = DS / "campinas_datasus.pkl"


# ---------- 0. Download (FTP do DATASUS, modo passivo) ----------
def baixar(ano):
    destino = DS / f"DNSP{ano}.dbc"
    if destino.exists():
        return destino
    pasta = "/dissemin/publicos/SINASC/" + ("PRELIM/DNRES" if ano >= 2025 else "1996_/Dados/DNRES")
    parcial = destino.with_suffix(".part")      # só vira .dbc quando o download termina
    for tentativa in range(1, 4):
        try:
            with ftplib.FTP("ftp.datasus.gov.br", timeout=120) as ftp:
                ftp.login()
                ftp.cwd(pasta)
                nome = next(n for n in ftp.nlst() if n.upper() == f"DNSP{ano}.DBC")   # 2018 vem como .DBC
                tamanho = ftp.size(nome)
                with open(parcial, "wb") as f:
                    ftp.retrbinary(f"RETR {nome}", f.write)
            if parcial.stat().st_size != tamanho:
                raise IOError(f"baixou {parcial.stat().st_size} de {tamanho} bytes")
            parcial.rename(destino)
            print("baixado", destino.relative_to(RAIZ), flush=True)
            return destino
        except ftplib.all_errors as e:      # o FTP do DATASUS às vezes recusa ou derruba a conexão
            print(f"DNSP{ano}: tentativa {tentativa} falhou ({type(e).__name__}: {e})", flush=True)
            time.sleep(15 * tentativa)
    raise SystemExit(f"Não consegui baixar DNSP{ano}.dbc do FTP do DATASUS.")


def ler_dbc(caminho, encoding="iso-8859-1"):
    """Converte .dbc -> .dbf e lê o DBF (registros de largura fixa) com numpy."""
    with tempfile.TemporaryDirectory() as tmp:
        dbf = os.path.join(tmp, "x.dbf")
        dbc2dbf(str(caminho), dbf)
        buf = open(dbf, "rb").read()
    nrec = int.from_bytes(buf[4:8], "little")
    hlen = int.from_bytes(buf[8:10], "little")
    rlen = int.from_bytes(buf[10:12], "little")
    campos, pos, off = [], 32, 1          # byte 0 de cada registro = marca de apagado
    while buf[pos] != 0x0D:
        nome = buf[pos:pos + 11].split(b"\x00")[0].decode("ascii")
        tam = buf[pos + 16]
        campos.append((nome, off, tam)); off += tam; pos += 32
    rec = np.frombuffer(buf, dtype=np.uint8, count=nrec * rlen, offset=hlen).reshape(nrec, rlen)
    vivos = rec[:, 0] != ord("*")
    return pd.DataFrame({nome: pd.Series(rec[vivos, o:o + t].copy().view(f"S{t}").ravel()).str.decode(encoding).str.strip()
                         for nome, o, t in campos})


# ---------- 1. DATASUS: só residentes em Campinas ----------
if CACHE.exists():
    raw = pd.read_pickle(CACHE)
else:
    partes = []
    for a in ANOS:
        t = ler_dbc(baixar(a))
        t = t[t.CODMUNRES.str[:6] == "350950"].copy()
        t["ano"] = a
        partes.append(t)
        print(a, len(t), "residentes em Campinas no DATASUS", flush=True)
    raw = pd.concat(partes, ignore_index=True)
    raw.to_pickle(CACHE)


def num(s):
    return pd.to_numeric(pd.Series(s).astype(str).str.strip().replace({"": None}), errors="coerce")


R = pd.DataFrame({"ano": raw.ano.values})
R["raca"] = num(raw.RACACORMAE).map({1: "Branca", 2: "Preta", 3: "Amarela", 4: "Parda", 5: "Indígena"}).values
R["idade"] = num(raw.IDADEMAE).values
R["kot"] = num(raw.KOTELCHUCK).map({1: "Não fez pré-natal", 2: "Inadequado", 3: "Intermediário",
                                     4: "Adequado", 5: "Mais que adequado"}).values
R["mes"] = num(raw.MESPRENAT).where(lambda s: s.between(1, 9)).values
R["cons"] = num(raw.CONSPRENAT).where(lambda s: s != 99).values
R["faixa_cons"] = num(raw.CONSULTAS).values
R["sem"] = num(raw.SEMAGESTAC).values
R["peso"] = num(raw.PESO).values
R["apgar5"] = num(raw.APGAR5).values
R["esc2010"] = num(raw.ESCMAE2010).values
R["estab"] = num(raw.CODESTAB).values
R["idade_pai"] = num(raw.IDADEPAI).values
R["gravidez"] = num(raw.GRAVIDEZ).values
R["parto"] = num(raw.PARTO).values
R["robson"] = num(raw.TPROBSON).values
R["mun_nasc"] = num(raw.CODMUNNASC).values          # 6 dígitos

# ---------- 2. Base dos Dados (nossa extração, sem nenhum tratamento) ----------
B = pd.concat([pd.read_csv(RAIZ / "dados" / f"sinasc_campinas_{a}.csv", low_memory=False) for a in ANOS], ignore_index=True)
Q = pd.DataFrame({
    "ano": B.ano, "raca": B.raca_cor_mae, "idade": B.idade_mae, "kot": B.adequacao_pre_natal,
    "mes": B.mes_inicio_pre_natal, "cons": B.n_consultas,
    "faixa_cons": B.faixa_consultas.map({"Nenhuma consulta": 1, "de 1 a 3 consultas": 2,
                                         "de 4 a 6 consultas": 3, "7 e mais consultas": 4, "Ignorado": 9}),
    "sem": B.semana_gestacao, "peso": B.peso, "apgar5": B.apgar5, "esc2010": B.esc2010_cod,
    "estab": B.codigo_estabelecimento, "idade_pai": B.idade_pai, "gravidez": B.tipo_gravidez,
    "parto": B.tipo_parto.map({"Vaginal": 1, "Cesário": 2, "Ignorado": 9}),
    "robson": B.grupo_robson, "mun_nasc": B.id_municipio_nascimento // 10,   # 7 -> 6 dígitos
})

# ---------- 3. Total por ano ----------
print("\n== 1. Nascimentos por ano (DATASUS x Base dos Dados)")
n = pd.DataFrame({"DATASUS": R.groupby("ano").size(), "BD": Q.groupby("ano").size()})
n["dif"] = n.BD - n.DATASUS
print(n.to_string()); print("total:", int(n.DATASUS.sum()), int(n.BD.sum()))

# ---------- 4. Campo a campo: distribuição por ano ----------
print("\n== 2. Distribuição de cada campo (nº de registros com valor diferente, somando os anos)")
campos = [c for c in R.columns if c != "ano"]
print(f"{'campo':12s} {'diferentes':>11s} {'preench. DATASUS':>17s} {'preench. BD':>12s}")
for c in campos:
    a = R.groupby("ano")[c].value_counts(dropna=False)
    b = Q.groupby("ano")[c].value_counts(dropna=False)
    j = pd.concat([a.rename("ds"), b.rename("bd")], axis=1).fillna(0)
    dif = int((j.ds - j.bd).abs().sum() / 2)
    print(f"{c:12s} {dif:11d} {100 * R[c].notna().mean():16.1f}% {100 * Q[c].notna().mean():11.1f}%")

# ---------- 5. Registro a registro ----------
print("\n== 3. Registro a registro (multiconjunto de todos os campos acima)")
chave = lambda df: df[["ano"] + campos].astype(str).agg("|".join, axis=1).value_counts()
j = pd.concat([chave(R).rename("ds"), chave(Q).rename("bd")], axis=1).fillna(0)
print(f"idênticos nos 2: {int(np.minimum(j.ds, j.bd).sum())} | só no DATASUS: {int((j.ds - j.bd).clip(lower=0).sum())}"
      f" | só na Base dos Dados: {int((j.bd - j.ds).clip(lower=0).sum())}")

# ---------- 6. Indicadores recalculados direto do DATASUS ----------
print("\n== 4. Indicadores recalculados a partir do DATASUS x resultados/P.json")
P = json.load(open(RAIZ / "resultados" / "P.json", encoding="utf-8"))
R["inad"] = R.kot.map({"Inadequado": 1, "Não fez pré-natal": 1, "Intermediário": 0, "Adequado": 0, "Mais que adequado": 0})
inad = (100 * R.groupby("raca").inad.mean()).round(1).to_dict()
mm = R[R.mes.notna()]
tarde = (100 * mm.groupby("raca").mes.apply(lambda s: (s >= 4).mean())).round(1).to_dict()
pai = (100 * R[R.estab == 2022621].groupby("ano").idade_pai.apply(lambda s: s.notna().mean())).round(1)
for r in ["Branca", "Parda", "Preta", "Indígena", "Amarela"]:
    print(f"inad  {r:9s} DATASUS {inad.get(r)}  P.json {P['inad'].get(r)}")
for r in ["Branca", "Parda", "Preta"]:
    print(f"tarde {r:9s} DATASUS {tarde.get(r)}  P.json {P['tarde'].get(r)}")
print(f"inad_neg        DATASUS {int(R[R.raca.isin(['Preta', 'Parda'])].inad.sum())}  P.json {P['inad_neg']}")
print("idade do pai preenchida, maior maternidade (CNES 2022621):")
print("  DATASUS", pai.to_dict())
print("  P.json ", {int(k): v for k, v in P["pai_ano"]["Maior maternidade"].items()})
