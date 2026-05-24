import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { Stock } from '../models/stock.model';

@Injectable({
  providedIn: 'root'
})
export class StockService {
  private jsonUrl = 'data/portfolio.json'; 
  private apiKey = 'd89hq7hr01qspkc71fn0d89hq7hr01qspkc71fng'; // Substitui 'YOUR_API_KEY' pela tua chave real da Finnhub
  private apiUrl = 'https://finnhub.io/api/v1/quote';

  constructor(private http: HttpClient) {}

  getPortfolio(): Observable<Stock[]> {
    const localData = localStorage.getItem('portfolio_db');
    if (localData) {
      return of(JSON.parse(localData));
    }
    // Se não houver nada no localStorage, carrega o JSON inicial
    return this.http.get<Stock[]>(this.jsonUrl);
  }

  savePortfolio(stocks: Stock[]): void {
    localStorage.setItem('portfolio_db', JSON.stringify(stocks));
  }

  getQuote(ticker: string): Observable<number> {
    return this.http.get<any>(`${this.apiUrl}?symbol=${ticker}&token=${this.apiKey}`).pipe(
      map(res => res.c || 0),
      catchError(() => of(0))
    );
  }
}