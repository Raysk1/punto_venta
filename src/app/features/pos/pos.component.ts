import { Component, OnInit, inject, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PosService } from '../../core/services/pos.service';
import { CustomerService, Customer } from '../../core/services/customer.service';
import { Product, CartItem } from '../../core/models/product.model';

// PrimeNG Imports
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { CardModule } from 'primeng/card';
import { DialogModule } from 'primeng/dialog';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { InputNumberModule } from 'primeng/inputnumber';
import { TagModule } from 'primeng/tag';
import { Select } from 'primeng/select';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';


@Component({
  selector: 'app-pos',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    ButtonModule,
    InputTextModule,
    CardModule,
    DialogModule,
    ToastModule,
    InputNumberModule,
    TagModule,
    Select,
    IconFieldModule,
    InputIconModule
  ],
  providers: [MessageService],
  templateUrl: './pos.component.html',
  styles: [`
    :host {
      display: block;
      height: 100%;
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PosComponent implements OnInit {
  posService = inject(PosService);
  customerService = inject(CustomerService);
  messageService = inject(MessageService);

  products = this.posService.products;
  cart = signal<CartItem[]>([]);
  customers = signal<Customer[]>([]);
  selectedCustomer = signal<Customer | null>(null);

  searchQuery = '';

  // Dialogs
  paymentDialogVisible = false;
  newCustomerDialogVisible = false;

  // Checkout State (converted to signals)
  saleType = signal<'cash' | 'credit'>('cash');
  paymentMethod = signal<'cash' | 'card'>('cash');
  cashReceived = signal<number>(0);

  // New Customer State
  newCustomer: Partial<Customer> = {};

  total = computed(() => {
    return this.cart().reduce((acc, item) => acc + (item.price * item.quantity), 0);
  });

  isValidSale = computed(() => {
    const total = this.total();
    if (total <= 0) return false;

    if (this.saleType() === 'cash') {
      if (this.paymentMethod() === 'card') return true;
      return this.cashReceived() >= total;
    }

    if (this.saleType() === 'credit') {
      const customer = this.selectedCustomer();
      if (!customer) return false;
      const available = customer.credit_limit - customer.current_debt;
      return available >= total;
    }

    return false;
  });

  ngOnInit() {
    this.loadProducts();
    this.loadCustomers();
  }

  loadProducts() {
    this.posService.loadProducts();
  }

  async loadCustomers() {
    const data = await this.customerService.getCustomers();
    this.customers.set(data);
  }

  onSearchChange(query: string) {
    if (query.length === 0) {
      this.loadProducts();
    }
  }

  async search() {
    if (!this.searchQuery) return;
    const results = await this.posService.searchProducts(this.searchQuery);
    if (results.length === 1 && results[0].barcode === this.searchQuery) {
      this.addToCart(results[0]);
      this.searchQuery = '';
    }
    this.posService.products.set(results);
  }

  // Quantity Edit Dialog
  editQuantityDialogVisible = false;
  editingItem: CartItem | null = null;
  newQuantity = 0;

  addToCart(product: Product) {
    this.cart.update(items => {
      const existing = items.find(i => i.id === product.id);
      if (existing) {
        return items.map(i => i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      return [...items, { ...product, quantity: 1 }];
    });
  }

  updateQuantity(item: CartItem, change: number) {
    this.cart.update(items => {
      return items.map(i => {
        if (i.id === item.id) {
          const newQty = i.quantity + change;
          // Allow decimals if change is small? For now, button clicks are +/- 1. 
          // Use dialog for decimals.
          return newQty > 0 ? { ...i, quantity: newQty } : i;
        }
        return i;
      }).filter(i => i.quantity > 0);
    });

    if (item.quantity + change <= 0) {
      this.cart.update(items => items.filter(i => i.id !== item.id));
    }
  }

  openQuantityDialog(item: CartItem) {
    this.editingItem = item;
    this.newQuantity = item.quantity;
    this.editQuantityDialogVisible = true;
  }

  saveQuantity() {
    if (this.editingItem && this.newQuantity > 0) {
      // Validate integer if not weighted
      if (!this.editingItem.is_weighted && !Number.isInteger(this.newQuantity)) {
        this.messageService.add({ severity: 'warn', summary: 'Cantidad Inválida', detail: 'Este producto solo se vende por unidades enteras.' });
        return;
      }
      this.cart.update(items => items.map(i => i.id === this.editingItem!.id ? { ...i, quantity: this.newQuantity } : i));
      this.editQuantityDialogVisible = false;
      this.editingItem = null;
    }
  }

  clearCart() {
    this.cart.set([]);
  }

  showPaymentDialog() {
    this.cashReceived.set(0);
    this.saleType.set('cash');
    this.paymentDialogVisible = true;
  }

  showNewCustomerDialog() {
    this.newCustomer = {};
    this.newCustomerDialogVisible = true;
  }

  async saveNewCustomer() {
    if (this.newCustomer.name) {
      await this.customerService.createCustomer(this.newCustomer);
      this.loadCustomers();
      this.newCustomerDialogVisible = false;
      this.messageService.add({ severity: 'success', summary: 'Cliente Creado' });
    }
  }

  async completeSale() {
    try {
      const sale = {
        items: this.cart(),
        total: this.total(),
        paymentMethod: this.paymentMethod(),
        customerId: this.selectedCustomer()?.id,
        type: this.saleType(),
        status: this.saleType() === 'credit' ? 'pending' : 'paid'
      };

      // @ts-ignore
      await this.posService.processSale(sale);

      this.messageService.add({ severity: 'success', summary: 'Venta Exitosa', detail: 'La venta se ha registrado correctamente' });
      this.clearCart();
      this.paymentDialogVisible = false;
      this.selectedCustomer.set(null);
      this.loadProducts();
      this.loadCustomers();
    } catch (error) {
      this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo procesar la venta' });
    }
  }
}
