import type { ReactNode } from "react";
import { RaceTable } from "../components/RaceTable";
import { Sala100 } from "../components/Sala100";
import { f1, fmt, pct } from "../lib/constants";
import type { Summary } from "../lib/summary";
import type { Hospital } from "../lib/types";
import type { Visual } from "./visuals";

export const SECTIONS = [
  "Introdução",
  "Examinar o poder",
  "Desafiar o poder",
  "Elevar a emoção e a corporalidade",
  "Repensar binarismos e hierarquias",
  "Abraçar o pluralismo",
  "Considerar o contexto",
  "Tornar o trabalho visível",
  "Limitações",
  "Referências",
];

export interface Step {
  id: string;
  section: number;
  /** objeto = o que os pontos mostram; null = esconder os pontos; "keep" = manter o anterior */
  visual: Visual | null | "keep";
  /** tela cheia (cobre os pontos) */
  full?: "light" | "dark";
  content: ReactNode;
  notes: string;
}

const Lead = ({ children }: { children: ReactNode }) => <p className="lead">{children}</p>;
const Chip = ({ bg, children }: { bg: string; children: ReactNode }) => (
  <span className="chip"><i style={{ background: bg }} />{children}</span>
);

export function buildSteps(sum: Summary, hosp: Hospital[]): Step[] {
  const { S, gap } = sum;
  const share = (n: number) => pct((100 * n) / sum.total);
  const outros = (["A", "B", "C"] as const).map((t) => pct(S[t].pctNeg));
  const gaps = (["B", "C", "D"] as const).map((t) => gap[t]);
  const gMin = Math.round(Math.min(...gaps)), gMax = Math.round(Math.max(...gaps));

  return [
    /* ---------------- 1. Introdução ---------------- */
    {
      id: "inicio", section: 0, visual: { group: "none", color: "none", head: "none" },
      content: (
        <>
          <p className="eyebrow">Campinas · nascidos vivos 2016–2025</p>
          <h1 className="hero-title">Nascer em Campinas</h1>
          <p className="hero-sub">Quem nasce onde, e com quanto cuidado antes do parto.</p>
          <p className="small">Desigualdades interseccionais na maternidade e no pré-natal<br />MO810 Feminismo de Dados · Unicamp</p>
          <p className="small">Amaru Villasante Leon · Julia Milioranza Gomes · Milena de Faria Silva</p>
          <p className="hint" aria-hidden="true">role, ou use as setas ↓ →</p>
        </>
      ),
      notes: "Abertura. Apresentar o grupo e a pergunta em uma frase: quem nasce onde em Campinas e com quanto pré-natal.",
    },
    {
      id: "pergunta", section: 0, visual: { group: "none", color: "none", head: "none" },
      content: (
        <>
          <h2>{fmt(sum.total)} nascimentos, uma pergunta</h2>
          <p>Cada ponto ao lado é um grupo de 100 partos. Entre 2016 e 2025, {fmt(sum.total)} bebês nasceram nos dez maiores hospitais e maternidades de Campinas. Por trás de cada ponto, alguém que gestou e pariu.</p>
          <p><b>O lugar onde se nasce, a cor da mãe e o pré-natal que ela teve andam juntos?</b></p>
          <div className="chips">
            <Chip bg="var(--t-B)">ODS 3 · Saúde e bem-estar</Chip>
            <Chip bg="var(--t-A)">ODS 5 · Igualdade de gênero</Chip>
            <Chip bg="var(--t-D)">ODS 10 · Redução das desigualdades</Chip>
          </div>
        </>
      ),
      notes: "Dados: SINASC/DATASUS e CNES. 192.523 partos em 10 hospitais, 2016–2025. ODS 3, 5 e 10 em uma frase.",
    },

    /* ---------------- 2. Examinar o poder ---------------- */
    {
      id: "poder-tipos", section: 1, visual: { group: "tipo", color: "tipo", head: "share" },
      content: (
        <>
          <Lead>Examinar o poder é perguntar quem ganha e quem fica de fora.</Lead>
          <h2>Quatro tipos de hospital, uma cidade</h2>
          <p>Separamos os hospitais pelo cadastro oficial (CNES): natureza jurídica e se atendem o SUS.</p>
          <ul className="legenda">
            <li><i style={{ background: "var(--t-A)" }} /><b>A</b> Público (Unicamp)</li>
            <li><i style={{ background: "var(--t-B)" }} /><b>B</b> Sem fins lucrativos, com SUS</li>
            <li><i style={{ background: "var(--t-C)" }} /><b>C</b> Sem fins lucrativos, sem SUS</li>
            <li><i style={{ background: "var(--t-D)" }} /><b>D</b> Empresarial, sem SUS</li>
          </ul>
        </>
      ),
      notes: "Mostrar os quatro tipos e o tamanho de cada um. Lembrar que o tipo vem do CNES e não diz quem pagou o parto.",
    },
    {
      id: "poder-quem", section: 1, visual: { group: "tipo", color: "cor", bandBy: true, head: "neg" },
      content: (
        <>
          <h2>Quem pare onde</h2>
          <p>Nos hospitais empresariais, <b>{pct(S.D.pctNeg)} em cada 100</b> mães são pretas ou pardas. Nos outros três tipos, entre {Math.min(...outros)} e {Math.max(...outros)}.</p>
          <ul className="legenda">
            <li><i style={{ background: "var(--c-preta)" }} />Pretas</li>
            <li><i style={{ background: "var(--c-parda)" }} />Pardas</li>
            <li><i style={{ background: "var(--c-branca)" }} />Brancas</li>
            <li><i style={{ background: "var(--c-outra)" }} />Outra cor ou sem informação</li>
          </ul>
        </>
      ),
      notes: `Frase: ${pct(S.D.pctNeg)}% de mães pretas ou pardas nos hospitais empresariais, contra ${Math.min(...outros)}–${Math.max(...outros)}% nos outros tipos.`,
    },

    /* ---------------- 3. Desafiar o poder ---------------- */
    {
      id: "desafiar-prenatal", section: 2, visual: { group: "tipo", color: "consultas", head: "curto" },
      content: (
        <>
          <Lead>Desafiar o poder é usar os dados para perguntar o que precisa mudar.</Lead>
          <h2>O pré-natal acompanha essa divisão</h2>
          <p>Entre as mães com consultas informadas, <b>{pct(S.D.pctCurto)} em cada 100</b> fizeram menos de 7 consultas nos hospitais empresariais. Nos hospitais públicos, foram {pct(S.A.pctCurto)}.</p>
          <p className="nota">O Ministério da Saúde recomenda no mínimo 6 consultas; aqui contamos como curto o que ficou abaixo de 7.</p>
          <ul className="legenda">
            <li><i style={{ background: "var(--c-curto)" }} />Menos de 7 consultas</li>
            <li><i style={{ background: "var(--dot-ok)" }} />7 ou mais</li>
          </ul>
        </>
      ),
      notes: "Cuidado: o tipo A pode concentrar gestações de maior risco, o que não foi medido. É diferença descrita, não causa.",
    },
    {
      id: "desafiar-cor", section: 2, visual: { group: "tipo", color: "consultas", bandBy: true, bars: true, head: "curto" },
      content: (
        <>
          <h2>Dentro do mesmo hospital, a cor ainda pesa</h2>
          <p>Comparando mães no mesmo tipo de hospital, a diferença é menor, mas aparece: nos tipos B, C e D, mães pretas têm de <b>{gMin} a {gMax} pontos percentuais</b> mais pré-natal curto do que mães brancas. No tipo A, {f1(gap.A)}.</p>
          <RaceTable hosp={hosp} />
          <p className="nota">A faixa colorida à esquerda de cada grupo indica a cor da mãe, na ordem da tabela.</p>
        </>
      ),
      notes: `Frase curta: mesmo dentro do mesmo tipo de hospital, mães pretas têm de ${gMin} a ${gMax} pontos percentuais a mais de pré-natal curto que mães brancas.`,
    },
    {
      id: "desafiar-acao", section: 2, visual: "keep",
      content: (
        <>
          <h2>O que fazer com isso</h2>
          <ol className="acoes">
            <li><b>Perguntar, não afirmar.</b> Os dados mostram diferença, não causa. Pedem investigação.</li>
            <li><b>Publicar por cor.</b> Indicadores de pré-natal por hospital e por cor da mãe, todo ano.</li>
            <li><b>Dar transparência a quem atende o SUS sem ser público.</b> Esses hospitais concentram boa parte dos partos.</li>
            <li><b>Ouvir as mães</b> sobre acesso, agendamento e acolhimento.</li>
          </ol>
        </>
      ),
      notes: "Uma frase: publicar esses indicadores por cor e ouvir as mães para entender o porquê. Não dizer que o hospital discrimina.",
    },

    /* ---------------- 4. Elevar a emoção ---------------- */
    {
      id: "emocao", section: 3, visual: null, full: "light",
      content: (
        <>
          <Lead>Imagine uma sala com 100 mães que acabaram de ter seus filhos.</Lead>
          <h2>Cada ponto tem um rosto</h2>
          <Sala100 hosp={hosp} />
        </>
      ),
      notes: "Deixar a plateia escolher o tipo de hospital. Cada figura é uma pessoa: o número é a quantidade em cada 100 mães.",
    },

    /* ---------------- 5. Binarismos e hierarquias ---------------- */
    {
      id: "bin-publico", section: 4, visual: { group: "binario", color: "tipo", head: "share" },
      content: (
        <>
          <Lead>Repensar binarismos é desconfiar das caixas em que dividimos o mundo.</Lead>
          <h2>Público ou privado?</h2>
          <p>A conversa costuma parar aqui: dois lados, e um deles “melhor”. Nos dados, só <b>{share(sum.pub.n)} em cada 100</b> partos acontecem nos hospitais públicos da Unicamp.</p>
        </>
      ),
      notes: "O tipo A são só os dois hospitais universitários da Unicamp. Preferir dizer 'hospitais públicos universitários'.",
    },
    {
      id: "bin-sus", section: 4, visual: { group: "tipo", color: "tipo", head: "share" },
      content: (
        <>
          <h2>O SUS passa pelo privado</h2>
          <p><b>{share(S.B.n)} em cada 100</b> partos acontecem em hospitais sem fins lucrativos que atendem o SUS. “Privado” não é uma coisa só.</p>
          <p className="nota">A tipologia vem do CNES e não informa quem pagou o parto.</p>
        </>
      ),
      notes: "Uma frase: seis em cada dez partos acontecem em hospitais privados sem fins lucrativos que atendem SUS, então 'público × privado' apaga diferenças.",
    },
    {
      id: "bin-hierarquia", section: 4, visual: { group: "tipo", color: "consultas", head: "curto" },
      content: (
        <>
          <h2>E a hierarquia não é tão simples</h2>
          <p>O pré-natal curto vai de <b>{pct(S.D.pctCurto)}%</b> nos hospitais empresariais a <b>{pct(S.A.pctCurto)}%</b> nos públicos, e passa por {pct(S.C.pctCurto)}% e {pct(S.B.pctCurto)}% no meio.</p>
          <p className="nota">Não é um ranking de qualidade: hospitais de referência podem receber gestações de maior risco, e isso não foi medido.</p>
        </>
      ),
      notes: "Não afirmar que 'privado é melhor' nem o contrário. Mostrar que a hierarquia depende do que se mede e de quem chega a cada hospital.",
    },
    {
      id: "bin-genero", section: 4, visual: null, full: "dark",
      content: (
        <>
          <p className="eyebrow">Repensar binarismos e hierarquias</p>
          <p className="giant">“mãe”</p>
          <p className="statement">é a única categoria que os dados conhecem.</p>
          <p className="sub">Não há campo de identidade de gênero: homens trans e pessoas não binárias que gestam não podem ser identificados nos dados.</p>
          <p className="nota">Em 2024, o STF determinou que a declaração de nascido vivo passe a usar “parturiente/mãe”. Os dados que usamos não trazem essa informação.</p>
        </>
      ),
      notes: "Confirmar no dicionário do SINASC dos anos usados antes de afirmar que não há campo de identidade de gênero. STF, ADPF 787 (2024).",
    },

    /* ---------------- 6. Pluralismo ---------------- */
    {
      id: "plur-onde", section: 5, visual: { group: "none", color: "tipo", head: "none" },
      content: (
        <>
          <Lead>Abraçar o pluralismo é reconhecer que nenhum olhar sozinho conta a história.</Lead>
          <h2>O mesmo dado, três olhares</h2>
          <p><b>Primeiro: onde pare.</b> A cor é o tipo de hospital.</p>
        </>
      ),
      notes: "Os mesmos pontos, só muda o critério de cor. Primeiro olhar: hospital.",
    },
    {
      id: "plur-quem", section: 5, visual: { group: "none", color: "cor", head: "none" },
      content: (
        <>
          <h2>Quem pare</h2>
          <p><b>Segundo olhar:</b> a cor da mãe. Os mesmos pontos, outra história.</p>
        </>
      ),
      notes: "Segundo olhar: cor da mãe.",
    },
    {
      id: "plur-quanto", section: 5, visual: { group: "none", color: "consultas", head: "none" },
      content: (
        <>
          <h2>Quanto pré-natal</h2>
          <p><b>Terceiro olhar:</b> as consultas. Em vermelho, quem teve menos de 7.</p>
        </>
      ),
      notes: "Terceiro olhar: pré-natal. Cruzamos também escolaridade e idade da mãe nos mapas de calor do relatório.",
    },
    {
      id: "plur-voz", section: 5, visual: null, full: "light",
      content: (
        <>
          <p className="giant-sm">E falta o olhar de quem viveu.</p>
          <p className="statement-dark">Os dados contam o que aconteceu, não o que a mãe sentiu. O próximo passo é <em>ouvir as mulheres</em>.</p>
        </>
      ),
      notes: "Limite: o registro oficial é o olhar do Estado, preenchido no hospital. Propor ouvir as mulheres.",
    },

    /* ---------------- 7. Contexto ---------------- */
    {
      id: "contexto", section: 6, visual: null, full: "light",
      content: (
        <>
          <Lead>Considerar o contexto é lembrar que todo dado tem endereço e história.</Lead>
          <h2>Os números não vêm do nada</h2>
          <div className="tres">
            <div><h3>Onde</h3><p>Contamos o <b>local do parto</b>, não o bairro da mãe. Entram mães de outras cidades; ficam de fora campineiras que pariram fora.</p></div>
            <div><h3>Quem</h3><p>A fonte é a <b>declaração de nascido vivo</b> (SINASC/DATASUS). O tipo de hospital vem do cadastro CNES e não diz quem pagou.</p></div>
            <div><h3>Quando</h3><p><b>2016–2025</b>, dez hospitais que somam 99,5% dos partos ocorridos em Campinas no período.</p></div>
          </div>
        </>
      ),
      notes: "Composição e coleta do datasheet em uma tela: o que é cada registro, quantos são e de onde vêm.",
    },
    {
      id: "contexto-cor", section: 6, visual: null, full: "light",
      content: (
        <>
          <h2>A cor registrada mudou de dono</h2>
          <ol className="linha">
            <li><span>1996</span><p>O quesito raça/cor entra na declaração. Em Campinas, a cor está em branco em cerca de <b>97%</b> dos nascimentos em 1996, <b>42%</b> em 1997 e <b>26%</b> em 1998.</p></li>
            <li><span>1999</span><p>Passa a ser registrada quase sempre: menos de 4% em branco. Mas é a cor <b>do bebê</b>, muitas vezes declarada por outra pessoa.</p></li>
            <li><span>2011</span><p>A declaração muda: a cor passa a ser <b>a da mãe</b>. Em 2012, volta a recomendação de registrar também a do bebê.</p></li>
            <li><span>2016–2025</span><p>Nosso recorte. Em 2020, as duas colunas coincidem em todas as mães de Campinas.</p></li>
          </ol>
          <p className="nota">Valores de 1996 a 1998 lidos do gráfico do notebook (aproximados).</p>
        </>
      ),
      notes: "Por isso o recorte principal é 2016–2025: antes de 2011 a variável mede outra coisa. Fontes: IEPS NT30; Cad. Saúde Pública 2022; BEPA.",
    },

    /* ---------------- 8. Trabalho visível ---------------- */
    {
      id: "trabalho", section: 7, visual: null, full: "light",
      content: (
        <>
          <Lead>Tornar o trabalho visível é lembrar de quem fez o dado existir.</Lead>
          <h2>Por trás de cada linha, alguém trabalhou</h2>
          <div className="quatro">
            <div><h3>Quem preenche</h3><p>Profissionais de saúde, na hora do parto. Até 2010, muitas vezes a cor do bebê era dita por outra pessoa.</p></div>
            <div><h3>Quem consolida</h3><p>As equipes do SUS que reúnem, conferem e publicam as declarações no DATASUS e no dados.gov.br.</p></div>
            <div><h3>Quem classificou</h3><p>Nós: juntamos duas fontes, ligamos cada hospital ao cadastro do CNES e criamos os quatro tipos à mão.</p></div>
            <div><h3>Quem não aparece</h3><p>As mães, com a própria voz. E as pessoas que gestam e não se reconhecem como “mãe”.</p></div>
          </div>
        </>
      ),
      notes: "Humanizar: cada registro é trabalho de alguém. Incluir o trabalho do grupo (juntar fontes, classificar hospitais).",
    },

    /* ---------------- 9. Limitações ---------------- */
    {
      id: "limites", section: 8, visual: null, full: "light",
      content: (
        <>
          <h2>O que estes dados não dizem</h2>
          <ul className="limites">
            <li><b>Local do parto não é residência.</b> A análise é por onde nasceu, não por onde a mãe mora.</li>
            <li><b>Tipo de hospital não é quem pagou.</b> Vem do CNES: natureza jurídica e atendimento ao SUS.</li>
            <li><b>Descrever não é explicar.</b> Hospitais de referência podem ter gestações de maior risco e menos consultas porque o parto vem antes.</li>
            <li><b>Partos sem cor ou sem número de consultas</b> ficam fora dos percentuais.</li>
            <li><b>Gênero.</b> A base só conhece “mãe”.</li>
            <li><b>Recorte.</b> Dez hospitais, 2016–2025.</li>
          </ul>
          <p className="nota"><b>Distribuição e manutenção.</b> Código e dados agregados no repositório do projeto; a base original é pública (DATASUS e dados.gov.br).</p>
        </>
      ),
      notes: "Fechar com honestidade: o que os dados mostram e o que não provam. Citar onde estão o código e os dados.",
    },

    /* ---------------- 10. Referências ---------------- */
    {
      id: "referencias", section: 9, visual: null, full: "light",
      content: (
        <>
          <h2>Referências</h2>
          <ol className="refs">
            <li>D’IGNAZIO, C.; KLEIN, L. F. <i>Data Feminism</i>. MIT Press, 2020.</li>
            <li>GEBRU, T. et al. Datasheets for Datasets. <i>Communications of the ACM</i>, v. 64, n. 12, 2021.</li>
            <li>CRENSHAW, K. Demarginalizing the intersection of race and sex. <i>University of Chicago Legal Forum</i>, 1989.</li>
            <li>BRASIL. Ministério da Saúde. SINASC (DATASUS) e CNES.</li>
            <li>STF. ADPF 787: declaração de nascido vivo com termos inclusivos, 2024. <a href="https://noticias.stf.jus.br/postsnoticias/declaracao-de-nascimento-deve-ter-termos-inclusivos-para-contemplar-pessoas-trans-decide-stf/" target="_blank" rel="noreferrer">noticias.stf.jus.br</a></li>
            <li>MINTO, C. M.; VILELLA, E. F. M. Declaração de nascido vivo: um direito à identidade de gênero. <i>BEPA</i>, v. 20, n. 218, 2023.</li>
            <li>Mudança da variável cor/raça no SINASC e mortalidade infantil. <i>Cad. Saúde Pública</i>, 2022; 38(4): e00101721. <a href="https://scielosp.org/pdf/csp/2022.v38n4/e00101721/pt" target="_blank" rel="noreferrer">scielosp.org</a></li>
            <li>IEPS. Nota Técnica nº 30, 2023 (quesito raça/cor nos sistemas de informação em saúde). <a href="https://dssbr.ensp.fiocruz.br/wp-content/uploads/2023/10/IEPS_NT30.pdf" target="_blank" rel="noreferrer">dssbr.ensp.fiocruz.br</a></li>
            <li>ONU. Objetivos de Desenvolvimento Sustentável 3, 5 e 10.</li>
          </ol>
          <p><a className="btn-link" href="#/explorar">Explorar os dados você mesmo →</a></p>
        </>
      ),
      notes: "Agradecer. Convidar a explorar os dados na tela 'Explorar'.",
    },
  ];
}
