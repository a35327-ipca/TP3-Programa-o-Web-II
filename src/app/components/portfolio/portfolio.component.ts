import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StockService } from '../../services/stock.service';
import { Stock, PortfolioSummary } from '../../models/stock.model';
import { forkJoin, finalize, timer, Subscription } from 'rxjs';

@Component({
  selector: 'app-portfolio',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './portfolio.component.html',
  styleUrl: './portfolio.component.css' 
})
export class PortfolioComponent implements OnInit, OnDestroy {
  stocks: Stock[] = [];
  summary: PortfolioSummary = { totalAquisicao: 0, totalAtual: 0, variacaoGeral: 0 };
  isLoading = true;
  lastUpdated: Date = new Date();
  private refreshSub?: Subscription;

  // Objeto para o formulário de nova ação
  newStock: Stock = {
    ticker: '',
    empresa: '',
    quantidade: 0,
    precoCompra: 0,
    dataCompra: new Date().toISOString().split('T')[0]
  };

  constructor(private stockService: StockService) {}

  ngOnInit(): void {
    // Cria um timer que começa imediatamente (0) e repete a cada 60 segundos (60000ms)
    this.refreshSub = timer(0, 60000).subscribe(() => {
      this.loadData();
    });
  }

  ngOnDestroy(): void {
    this.refreshSub?.unsubscribe();
  }

  loadData(): void {
    this.stockService.getPortfolio()
    .pipe(
      finalize(() => {
        // Se o portfólio estiver vazio ou o pedido falhar, paramos o loading aqui
        if (!this.stocks || this.stocks.length === 0) {
          this.isLoading = false;
        }
      })
    )
    .subscribe({
      next: (data) => {
        this.stocks = data;
        if (this.stocks.length === 0) return;

        const requests = this.stocks.map(s => this.stockService.getQuote(s.ticker));
        forkJoin(requests)
          .pipe(finalize(() => this.isLoading = false))
          .subscribe((prices) => {
            this.stocks.forEach((stock, i) => {
              stock.precoAtual = prices[i] || stock.precoCompra * 1.05;
              this.calculateMetrics(stock);
            });
            this.calculateTotals();
            this.lastUpdated = new Date();
          });
      },
      error: (err) => {
        console.error('Erro ao carregar o ficheiro JSON:', err);
      }
    });
  }

  trackByTicker(index: number, stock: Stock): string {
    return stock.ticker;
  }

  addStock(): void {
    if (this.newStock.ticker && this.newStock.quantidade > 0) {
      const stockToAdd = { ...this.newStock, ticker: this.newStock.ticker.toUpperCase() };
      this.stocks.push(stockToAdd);
      this.stockService.savePortfolio(this.stocks);
      this.loadData(); // Recarrega para obter a cotação da nova ação
      
      // Limpar formulário
      this.newStock = {
        ticker: '',
        empresa: '',
        quantidade: 0,
        precoCompra: 0,
        dataCompra: new Date().toISOString().split('T')[0]
      };
    }
  }

  removeStock(ticker: string): void {
    if (confirm(`Deseja remover a ação ${ticker} da sua carteira?`)) {
      this.stocks = this.stocks.filter(s => s.ticker !== ticker);
      this.stockService.savePortfolio(this.stocks);
      this.calculateTotals();
    }
  }

  private calculateMetrics(stock: Stock): void {
    stock.totalCompra = stock.quantidade * stock.precoCompra;
    stock.valorAtual = stock.quantidade * (stock.precoAtual || 0);
    stock.variacao = ((stock.precoAtual! / stock.precoCompra) - 1) * 100;
  }

  private calculateTotals(): void {
    this.summary.totalAquisicao = this.stocks.reduce((acc, s) => acc + (s.totalCompra || 0), 0);
    this.summary.totalAtual = this.stocks.reduce((acc, s) => acc + (s.valorAtual || 0), 0);
    this.summary.variacaoGeral = ((this.summary.totalAtual / this.summary.totalAquisicao) - 1) * 100;
  }

  getVariationClass(value: number | undefined): string {
    if (value === undefined) return '';
    if (value > 0) return 'text-success'; // Verde: cotação positiva
    if (value < 0) return 'text-danger';  // Vermelho: cotação negativa
    return 'text-dark';                   // Preto: variação nula (0%)
  }
}