# Site interativo

Versão em React + TypeScript (Vite) dos dados, com rolagem: a cada passo os pontos se reorganizam. Cada ponto vale cerca de 100 partos. Não usamos na apresentação.

- Apresentação (`#/`): rolar, ou setas/espaço. `N` abre as notas, `I` o índice.
- Explorar (`#/explorar`): separar, pintar e filtrar por conta própria.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # gera dist/
```

Os números vêm de `src/data/hospitais.json` (contagens por hospital × cor da mãe × consultas).
