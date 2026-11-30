"""Gera as páginas HTML das visualizações a partir de resultados/*.json.

Uso:  python visualizacao/03_visualizacoes.py   (depois de 02_analise.py)
Gera: saida/paginas/*.html   4 visualizações interativas (página inteira, rolagem)
      saida/slides/*.html    4 animações de 1000 px para os slides / vídeos

Os modelos ficam em visualizacao/paginas/ e visualizacao/slides/ e têm marcadores (__DATA__, __N__ ...)
que este script substitui pelos números calculados. Nenhum número é digitado à mão.
"""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
RES, VIS = RAIZ / "resultados", RAIZ / "visualizacao"
OUT = RAIZ / "saida"
(OUT / "paginas").mkdir(parents=True, exist_ok=True)
(OUT / "slides").mkdir(parents=True, exist_ok=True)
P = json.load(open(RES / "P.json", encoding="utf-8"))


def ler(nome):
    return (RES / nome).read_text(encoding="utf-8")


def salvar(caminho, html):
    caminho.write_text(html, encoding="utf-8")
    print("ok", caminho.relative_to(RAIZ))


def pt(n, casas=0):
    """Número no formato brasileiro: 5.582 / 7,99."""
    return f"{n:,.{casas}f}".replace(",", "X").replace(".", ",").replace("X", ".")


# Textos da página dos corações (também vêm dos dados)
TEXTOS = {"coracoes": {
    "__COR_BRANCA__": str(P["cor"]["Branca"]),
    "__COR_PRETA__": str(P["cor"]["Preta"]),
    "__PCT_BRANCA__": pt(P["cor_pct"]["Branca"], 1) + "%",
    "__PCT_PRETA__": pt(P["cor_pct"]["Preta"], 1) + "%",
    "__N_NEGRAS__": pt(P["cor_N"]["Negras"]),
}, "cem": {
    "__CEM_BRANCA__": str(P["cem"]["Branca"]),
    "__CEM_PRETA__": str(P["cem"]["Preta"]),
    "__PCT_BRANCA__": pt(P["sup_inad"]["Branca"], 1) + "%",
    "__PCT_PRETA__": pt(P["sup_inad"]["Preta"], 1) + "%",
}, "bebes": {
    "__BEBES_AF__": pt(P["bebes_af"]),
    "__BEBES_EXC__": pt(round(P["bebes_exc"], -1)),          # "cerca de": arredondado à dezena
    **{f"__EM100_{k}__": str(v["em100"]) for k, v in P["bebes"].items()},
    **{f"__PCT_{k}__": pt(v["pct"], 1) + "%" for k, v in P["bebes"].items()},
}}

# 1. Páginas inteiras (estilo Periscopic): os dados entram no lugar de __DATA__
for nome in ["coracoes", "bebes", "cem", "arcos"]:
    t = (VIS / "paginas" / f"{nome}.template.html").read_text(encoding="utf-8")
    t = t.replace("__DATA__", ler(f"{nome}.json"))
    for marca, valor in TEXTOS.get(nome, {}).items():
        t = t.replace(marca, valor)
    salvar(OUT / "paginas" / f"{nome}.html", t)

S = VIS / "slides"

# 2a. "A diferença": 6.193 gestações inadequadas de mães pretas e pardas; 1.518 acima do esperado
exc = P["exc_idade"]
E = exc["Preta"][2] + exc["Parda"][2]
t = (S / "diferenca.template.html").read_text(encoding="utf-8")
salvar(OUT / "slides" / "diferenca.html", t.replace("__N__", str(P["inad_neg"])).replace("__E__", str(E)))

# 2b. "Corações": 100 mães brancas x 100 mães pretas e pardas; batem a partir da 1ª consulta
cor = json.loads(ler("coracoes.json"))
t = (S / "semanas.template.html").read_text(encoding="utf-8")
dados = json.dumps({"Branca": cor["Branca"], "Grupo": cor["Negras"]})
salvar(OUT / "slides" / "semanas.html",
       t.replace("__DATA__", dados).replace("__ROTULO__", "100 mães pretas e pardas"))

# 2c. "Nascimento": bebês prematuros ou de baixo peso em cada 100, por raça e início do pré-natal
bb = json.loads(ler("bebes.json"))
t = (S / "nascimento.template.html").read_text(encoding="utf-8")
salvar(OUT / "slides" / "nascimento.html",
       t.replace("__DATA__", json.dumps({k: v["em100"] for k, v in bb.items()})))

# 2d. "O trabalho deixa rastro": % com idade do pai preenchida, por ano
pa = P["pai_ano"]
anos = sorted(int(a) for a in pa["Privados"])
x = lambda a: 90 + (a - anos[0]) * 640 / (anos[-1] - anos[0])
y = lambda v: 450 - 4.2 * v           # 0% em y=450, 100% em y=30
pts = lambda s: " ".join(f"{x(a):.1f},{y(s[str(a)]):.1f}" for a in anos)
ult_pv, ult_bg = pa["Privados"][str(anos[-1])], pa["Maior maternidade"][str(anos[-1])]
grade = "".join(
    f'<line x1="90" x2="730" y1="{y(v):.1f}" y2="{y(v):.1f}" class="g"/>'
    f'<text x="76" y="{y(v)+8:.1f}" class="ax" text-anchor="end">{v}%</text>' for v in (0, 50, 100))
eixo = "".join(f'<text x="{x(a):.1f}" y="494" class="ax" text-anchor="middle">{a}</text>' for a in (anos[0], 2020, anos[-1]))
svg = f'''<svg width="1000" height="520" viewBox="0 0 1000 520">{grade}{eixo}
<polyline class="l pv" pathLength="1" points="{pts(pa["Privados"])}"/>
<polyline class="l bg" pathLength="1" points="{pts(pa["Maior maternidade"])}"/>
<circle cx="730" cy="{y(ult_pv):.1f}" r="8" fill="#cfc5c0" class="lab" style="animation-delay:3s"/>
<circle cx="730" cy="{y(ult_bg):.1f}" r="8" fill="#e5484d" class="lab" style="animation-delay:3.8s"/>
<text x="752" y="{y(ult_pv)+9:.1f}" class="lab" fill="#efe7e2" style="animation-delay:3s">Privados: {ult_pv:.0f}%</text>
<text x="752" y="{y(ult_bg)-4:.1f}" class="lab" fill="#e5484d" style="animation-delay:3.8s">Maior</text>
<text x="752" y="{y(ult_bg)+26:.1f}" class="lab" fill="#e5484d" style="animation-delay:3.8s">maternidade: {ult_bg:.0f}%</text>
</svg>'''
t = (S / "rastro.template.html").read_text(encoding="utf-8")
salvar(OUT / "slides" / "rastro.html", t.replace("__SVG__", svg))
