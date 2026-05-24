export interface Stock {
  ticker: string;
  empresa: string;
  dataCompra: string;
  quantidade: number;
  precoCompra: number;
  precoAtual?: number;
  totalCompra?: number;
  valorAtual?: number;
  variacao?: number;
}

export interface PortfolioSummary {
  totalAquisicao: number;
  totalAtual: number;
  variacaoGeral: number;
}