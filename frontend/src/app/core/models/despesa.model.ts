export interface Despesa {
  idDespesa: string;
  valorDespesa: number;
  dataDespesa: string;
  essencial: boolean;
  observacao: string;
  tags: string[];
  idCategoria: string;
  idDependente?: string | null;
}

export interface FiltroDespesa {
  mesReferencia?: string;
  idDependente?: string | null;
  idCategoria?: string | null;
  essencial?: boolean | null;
  tag?: string | null;
}
