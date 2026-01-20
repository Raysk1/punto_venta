import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CustomerService, Customer } from '../../core/services/customer.service';

import { TableModule } from 'primeng/table';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputNumberModule } from 'primeng/inputnumber';
import { InputTextModule } from 'primeng/inputtext';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import {Tag} from 'primeng/tag';

@Component({
  selector: 'app-customers',
  standalone: true,
  imports: [CommonModule, FormsModule, TableModule, CardModule, ButtonModule, DialogModule, InputNumberModule, InputTextModule, ToastModule, Tag],
  providers: [MessageService],
  templateUrl: './customers.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CustomersComponent implements OnInit {
    customerService = inject(CustomerService);
    messageService = inject(MessageService);

    customers = signal<Customer[]>([]);
    selectedCustomer: Customer | null = null;
    history: { sales: any[], payments: any[] } = { sales: [], payments: [] };

    paymentDialogVisible = false;
    paymentAmount = 0;

    newCustomerDialogVisible = false;
    newCustomer: Partial<Customer> = {};

    ngOnInit() {
        this.loadCustomers();
    }

    async loadCustomers() {
        const data = await this.customerService.getCustomers();
        this.customers.set(data);
    }

    async onCustomerSelect() {
        if (this.selectedCustomer) {
            this.history = await this.customerService.getCustomerHistory(this.selectedCustomer.id);
        }
    }

    showPaymentDialog() {
        this.paymentAmount = 0;
        this.paymentDialogVisible = true;
    }

    showNewCustomerDialog() {
        this.newCustomer = {};
        this.newCustomerDialogVisible = true;
    }

    async saveNewCustomer() {
        if(this.newCustomer.name) {
            await this.customerService.createCustomer(this.newCustomer);
            this.loadCustomers();
            this.newCustomerDialogVisible = false;
            this.messageService.add({severity:'success', summary:'Cliente Creado'});
        }
    }

    liquidate() {
        if (this.selectedCustomer) {
            this.paymentAmount = this.selectedCustomer.current_debt;
            this.makePayment();
        }
    }

    async makePayment() {
        if (!this.selectedCustomer || this.paymentAmount <= 0) return;

        try {
            await this.customerService.makePayment({
                customerId: this.selectedCustomer.id,
                amount: this.paymentAmount,
                method: 'cash'
            });

            this.messageService.add({severity:'success', summary:'Abono Exitoso'});
            this.paymentDialogVisible = false;

            // Reload data
            this.loadCustomers(); // List might change

            // Update selected customer local state properly by re-fetching or finding
            const updated = await this.customerService.getCustomer(this.selectedCustomer.id);
            this.selectedCustomer = updated;
            this.onCustomerSelect(); // Reload history

        } catch (error) {
            this.messageService.add({severity:'error', summary:'Error en el pago'});
        }
    }
}
