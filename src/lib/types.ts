export type Tipo = "A" | "B" | "C" | "D";
export type Raca = "preta" | "parda" | "branca" | "outra" | "sem";
export type RacaGrupo = "preta" | "parda" | "branca" | "outra";
export type Consulta = "curto" | "ok" | "ign";
export type Counts = Record<Consulta, number>;

export interface Hospital {
  cnes: number | string;
  nome: string;
  curto: string;
  tipo: Tipo;
  c: Record<Raca, Counts>;
}

/** Um ponto = cerca de 100 partos de um hospital, uma cor de mãe e uma faixa de consultas. */
export interface Dot {
  i: number;
  hi: number; // índice do hospital
  tipo: Tipo;
  race: Raca;
  rg: RacaGrupo; // "sem" entra em "outra"
  p: Consulta;
}
