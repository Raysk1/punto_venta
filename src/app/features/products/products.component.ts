import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PosService } from '../../core/services/pos.service';
import { Product } from '../../core/models/product.model';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { CheckboxModule } from 'primeng/checkbox';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { Tag } from 'primeng/tag';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TableModule,
    ButtonModule,
    CardModule,
    DialogModule,
    InputTextModule,
    InputNumberModule,
    CheckboxModule,
    ToastModule,
    Tag
  ],
  providers: [MessageService],
  templateUrl: './products.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProductsComponent implements OnInit {
  posService = inject(PosService);
  messageService = inject(MessageService);

  products = signal<Product[]>([]);
  productDialogVisible = false;
  newProduct: Partial<Product> = {};

  ngOnInit() {
    this.loadProducts();
  }

  async loadProducts() {
    await this.posService.loadProducts();
    this.products.set(this.posService.products());
  }

  editProduct(product: Product) {
    this.newProduct = { ...product };
    this.productDialogVisible = true;
  }

  showCreateDialog() {
    this.newProduct = { stock: 0 };
    this.productDialogVisible = true;
  }

  async saveProduct() {
    if (!this.newProduct.name || !this.newProduct.price) {
      this.messageService.add({ severity: 'warn', summary: 'Datos incompletos', detail: 'Nombre y Precio son obligatorios' });
      return;
    }

    try {
      if (this.newProduct.id) {
        // Update
        await this.posService.updateProduct(this.newProduct.id, this.newProduct);
        this.messageService.add({ severity: 'success', summary: 'Producto Actualizado' });
      } else {
        // Create
        await this.posService.createProduct(this.newProduct);
        this.messageService.add({ severity: 'success', summary: 'Producto Creado' });
      }
      this.productDialogVisible = false;
      this.loadProducts();
    } catch (error) {
      this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo guardar el producto' });
    }
  }
}
