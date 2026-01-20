import { Component, OnInit, inject, signal, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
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
import { Tag } from 'primeng/tag';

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
    cdr = inject(ChangeDetectorRef);


    customers = signal<Customer[]>([]);
    selectedCustomer = signal<Customer | null>(null);
    history = signal<{ sales: any[], payments: any[] }>({ sales: [], payments: [] });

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

    async onRowSelect(event: any) {
        const customer = event.data as Customer;
        this.selectedCustomer.set(customer);
        if (customer) {
            const data = await this.customerService.getCustomerHistory(customer.id);
            this.history.set(data);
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

    editCustomer(customer: Customer) {
        this.newCustomer = { ...customer };
        this.newCustomerDialogVisible = true;
    }

    async saveNewCustomer() {
        if (this.newCustomer.name) {
            try {
                if (this.newCustomer.id) {
                    await this.customerService.updateCustomer(this.newCustomer.id, this.newCustomer);
                    this.messageService.add({ severity: 'success', summary: 'Cliente Actualizado' });
                } else {
                    await this.customerService.createCustomer(this.newCustomer);
                    this.messageService.add({ severity: 'success', summary: 'Cliente Creado' });
                }
                this.loadCustomers();
                this.newCustomerDialogVisible = false;
            } catch (error) {
                this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se pudo guardar el cliente' });
            }
        }
    }

    liquidate() {
        const customer = this.selectedCustomer();
        if (customer) {
            this.paymentAmount = customer.current_debt;
            this.makePayment();
        }
    }

    async makePayment() {
        const customer = this.selectedCustomer();
        if (!customer || this.paymentAmount <= 0) return;

        try {
            await this.customerService.makePayment({
                customerId: customer.id,
                amount: this.paymentAmount,
                method: 'cash'
            });

            this.messageService.add({ severity: 'success', summary: 'Abono Exitoso' });
            this.paymentDialogVisible = false;

            // Reload data
            this.loadCustomers();

            // Update selected customer local state properly by re-fetching or finding
            const current = this.selectedCustomer();
            if (current) {
                const updated = await this.customerService.getCustomer(current.id);
                this.selectedCustomer.set(updated);
                // Reload history
                const data = await this.customerService.getCustomerHistory(updated.id);
                this.history.set(data);
            }

        } catch (error) {
            this.messageService.add({ severity: 'error', summary: 'Error en el pago' });
        }
    }
}
