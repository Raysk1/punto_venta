import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Product, Sale } from '../models/product.model';
import { firstValueFrom } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class PosService {
  private http = inject(HttpClient);
  private apiUrl = '/api';

  products = signal<Product[]>([]);
  cart = signal<any[]>([]);

  async loadProducts() {
    const products = await firstValueFrom(this.http.get<Product[]>(`${this.apiUrl}/products`));
    this.products.set(products);
  }

  async searchProducts(query: string) {
    return firstValueFrom(this.http.get<Product[]>(`${this.apiUrl}/products/search?q=${query}`));
  }

  async createProduct(product: Partial<Product>) {
    return firstValueFrom(this.http.post<Product>(`${this.apiUrl}/products`, product));
  }

  async updateProduct(id: number, product: Partial<Product>) {
    return firstValueFrom(this.http.put<Product>(`${this.apiUrl}/products/${id}`, product));
  }

  async processSale(sale: Sale) {
    return firstValueFrom(this.http.post<any>(`${this.apiUrl}/sales`, sale));
  }
}