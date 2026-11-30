"""Grava as animações de saida/slides/ como MP4 (para colar no Canva/PowerPoint).

Uso:  pip install playwright && playwright install chromium   (uma vez)
      python visualizacao/04_videos.py                (precisa do ffmpeg no PATH)
Gera: saida/videos/<slide>.mp4  (fundo #141113, tamanho do slide: 1000 px de largura)
"""
import re
import time
import shutil
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parents[1]
SLIDES, OUT = RAIZ / "saida" / "slides", RAIZ / "saida" / "videos"
OUT.mkdir(parents=True, exist_ok=True)
# Duração de cada animação, em segundos (até o último quadro parar).
DUR = {"diferenca": 4.8, "semanas": 14.6, "nascimento": 6.6, "rastro": 5.2}

with sync_playwright() as p:
    nav = p.chromium.launch()
    for nome, seg in DUR.items():
        html = (SLIDES / f"{nome}.html").read_text(encoding="utf-8")
        w, h = (int(v) for v in re.search(r"width:(\d+)px;height:(\d+)px", html).groups())
        tmp = OUT / f"_{nome}"
        ctx = nav.new_context(viewport={"width": w, "height": h}, record_video_dir=str(tmp), record_video_size={"width": w, "height": h})
        pg = ctx.new_page()
        t0 = time.time()
        pg.goto((SLIDES / f"{nome}.html").as_uri())
        corte = time.time() - t0      # descarta os quadros em branco antes de a página carregar
        pg.wait_for_timeout(int((seg + 0.8) * 1000))
        ctx.close()
        webm = next(tmp.glob("*.webm"))
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{corte:.2f}", "-i", str(webm),
                        "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p",
                        str(OUT / f"{nome}.mp4")], check=True)
        shutil.rmtree(tmp)
        print("ok", f"saida/videos/{nome}.mp4")
    nav.close()
