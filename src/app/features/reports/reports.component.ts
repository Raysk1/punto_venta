import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { CardModule } from 'primeng/card';
import { ChartModule } from 'primeng/chart';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';

@Component({
    selector: 'app-reports',
    standalone: true,
    imports: [CommonModule, CardModule, ChartModule, TableModule, TagModule],
    templateUrl: './reports.component.html'
})
export class ReportsComponent implements OnInit {
    http = inject(HttpClient);
    data = signal<any>(null);
    movements = signal<any[]>([]);

    chartData: any;
    chartOptions: any;

    ngOnInit() {
        this.loadDailyReport();
        this.loadHistory();
        this.initChartOptions();
    }

    loadDailyReport() {
        this.http.get<any>('/api/reports/daily').subscribe(res => {
            this.data.set(res);
            this.updateChart(res);
        });
    }

    loadHistory() {
        this.http.get<any[]>('/api/reports/history').subscribe(res => {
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
