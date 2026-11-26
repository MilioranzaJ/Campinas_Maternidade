# Onde e como nascem os bebês de Campinas

Trabalho de MO810 Feminismo de Dados (Unicamp): desigualdades interseccionais na maternidade e no pré-natal em Campinas.
Dados: SINASC/DATASUS e CNES (Ministério da Saúde), nascidos vivos de 2016 a 2025, nos 10 maiores hospitais e maternidades.

Visualização interativa em React + TypeScript (Vite). Cada ponto representa cerca de 100 partos.

- **Passo a passo**: 6 etapas contando a história (tipo de hospital, cor da mãe, pré-natal).
- **Explorar os dados**: separar, pintar e filtrar por conta própria, com números recalculados para a seleção.

## Rodar

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # gera dist/
```

## Estrutura

```
src/
  data/hospitais.json      contagens por hospital × cor da mãe × consultas
  lib/
    types.ts constants.ts  tipos e rótulos
    stats.ts               percentuais exatos a partir das contagens
    dots.ts                transforma contagens em pontos (1 ponto ≈ 100 partos)
    layout.ts              posição dos pontos por grupo
    colors.ts              paleta lida das variáveis CSS (claro/escuro)
  components/              DotCanvas (desenho e animação), Legend, Controls, StatCards, tabelas
  views/                   Passo.tsx e Explorador.tsx
  styles/global.css
```

## Publicar no GitHub Pages

O workflow em `.github/workflows/deploy.yml` faz o build a cada push na `main`.
No repositório: Settings → Pages → Source: **GitHub Actions**.

## Cuidados com a leitura dos dados

- A análise é por **local do parto**, não por bairro de residência da mãe.
- O tipo de hospital vem do cadastro do CNES (natureza jurídica e se atende SUS); não informa quem pagou o parto.
- "Pré-natal curto" é ter feito menos de 7 consultas. Partos sem número de consultas ou sem cor informada ficam fora dos percentuais correspondentes.
- Os resultados descrevem onde cada grupo pare. Não provam que o hospital causa o pré-natal curto; hospitais de referência para gestações de maior risco podem ter menos consultas porque o parto acontece antes (não medido aqui).
