import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { CardModule } from 'primeng/card';
import { ChartModule } from 'primeng/chart';
import { TableModule } from 'primeng/table';
import { SelectButtonModule } from 'primeng/selectbutton';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { FormsModule } from '@angular/forms';

@Component({
    selector: 'app-reports',
    standalone: true,
    imports: [CommonModule, CardModule, ChartModule, TableModule, TagModule, SelectButtonModule, ButtonModule, FormsModule],
    templateUrl: './reports.component.html'
})
export class ReportsComponent implements OnInit {
    http = inject(HttpClient);
    data = signal<any>(null);
    movements = signal<any[]>([]);

    chartData: any;
    chartOptions: any;

    currentPeriod = signal<'daily' | 'weekly' | 'monthly'>('daily');
    periodLabel = signal<string>('Reporte del Día');

    ngOnInit() {
        this.loadReport('daily');
        // this.loadHistory(); // Handled by loadReport
        this.initChartOptions();
    }

    setPeriod(period: 'daily' | 'weekly' | 'monthly') {
        this.currentPeriod.set(period);
        switch (period) {
            case 'daily': this.periodLabel.set('Reporte del Día'); break;
            case 'weekly': this.periodLabel.set('Reporte Semanal'); break;
            case 'monthly': this.periodLabel.set('Reporte Mensual'); break;
        }
        this.loadReport(period);
    }

    loadReport(period: string) {
        this.http.get<any>(`/api/reports/${period}`).subscribe(res => {
            if (res.startDate) {
                // weekly/monthly
                this.data.set(res);
                this.loadHistory(res.startDate);
            } else {
                // daily (matches current format)
                this.data.set(res);
                // For daily, we can optionally pass today's date or leave empty (which returns last 100)
                // If we want STRICT sync, we should pass date. 
                // However, daily report returns 'date' field, typically 'YYYY-MM-DD'.
                this.loadHistory(res.date);
            }
            this.updateChart(res);
        });
    }

    loadHistory(startDate?: string) {
        let url = '/api/reports/history';
        if (startDate) {
            url += `?startDate=${startDate}`;
        }
        this.http.get<any[]>(url).subscribe(res => {
            this.movements.set(res);
        });
    }

    updateChart(data: any) {
        this.chartData = {
            labels: ['Ventas Contado', 'Ventas Crédito'],
            datasets: [
                {
                    data: [data.cashSales.total || 0, data.creditSales.total || 0],
                    backgroundColor: ['#10b981', '#facc15'], // Emerald-500, Yellow-400
                    hoverBackgroundColor: ['#059669', '#ca8a04'],
                    borderColor: ['#10b981', '#facc15'],
                    borderWidth: 1
                }
            ]
        };
    }

    initChartOptions() {
        const documentStyle = getComputedStyle(document.documentElement);
        const textColor = documentStyle.getPropertyValue('--text-color');
        const textColorSecondary = documentStyle.getPropertyValue('--text-secondary-color');
        const surfaceBorder = 'rgba(255,255,255,0.1)';

        this.chartOptions = {
            plugins: {
                legend: {
                    labels: {
                        usePointStyle: true,
                        color: 'white'
                    }
                }
            },
            responsive: true,
            maintainAspectRatio: false
        };
    }
}
