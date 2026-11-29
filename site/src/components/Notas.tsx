export function Notas() {
  return (
    <div className="fonte">
      <p><b>Tipos de hospital.</b> A tipologia vem do cadastro do CNES: natureza jurídica e se o estabelecimento atende SUS. Não informa quem pagou o parto. A, público (Unicamp). B, sem fins lucrativos, com SUS. C, sem fins lucrativos, sem SUS. D, empresarial, sem SUS.</p>
      <p><b>Pré-natal curto</b> é ter feito menos de 7 consultas. Partos sem o número de consultas informado ficam fora dos percentuais. Cor da mãe é a raça/cor registrada na declaração de nascido vivo; "pretas ou pardas" soma as duas categorias e partos sem cor informada ficam fora desse percentual.</p>
      <p><b>Limites.</b> A base é o local do parto, não o bairro da mãe: inclui mães de outras cidades e deixa de fora campineiras que pariram fora. Os dez hospitais cobrem 99,5% dos partos ocorridos em Campinas no período. Os resultados descrevem onde cada grupo pare e não explicam por que o pré-natal foi mais curto; hospitais que recebem gestações de maior risco podem registrar menos consultas porque o parto acontece antes, e isso não foi medido aqui. Cada ponto é arredondado por hospital e perfil, então os números dos cartões e tabelas usam as contagens exatas.</p>
      <p>Fonte: SINASC/DATASUS (nascidos vivos) e CNES, Ministério da Saúde. Trabalho de MO810, Feminismo de Dados, Unicamp.</p>
    </div>
  );
}
