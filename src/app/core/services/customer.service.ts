import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';

export interface Customer {
  id: number;
  name: string;
  phone?: string;
  credit_limit: number;
  current_debt: number;
}

@Injectable({
  providedIn: 'root'
})
export class CustomerService {
  private http = inject(HttpClient);
  private apiUrl = '/api';

  async getCustomers() {
    return firstValueFrom(this.http.get<Customer[]>(`${this.apiUrl}/customers`));
  }

  async getCustomer(id: number) {
    return firstValueFrom(this.http.get<Customer>(`${this.apiUrl}/customers/${id}`));
  }

  async createCustomer(customer: Partial<Customer>) {
    return firstValueFrom(this.http.post<Customer>(`${this.apiUrl}/customers`, customer));
  }

  async updateCustomer(id: number, customer: Partial<Customer>) {
    return firstValueFrom(this.http.put<Customer>(`${this.apiUrl}/customers/${id}`, customer));
  }

  async getCustomerHistory(id: number) {
    return firstValueFrom(this.http.get<{ sales: any[], payments: any[] }>(`${this.apiUrl}/customers/${id}/history`));
  }

  async makePayment(payment: { customerId: number, amount: number, method: string }) {
    return firstValueFrom(this.http.post(`${this.apiUrl}/payments`, payment));
  }
}
