import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

@Component({
    selector: 'app-sidebar',
    standalone: true,
    imports: [CommonModule, RouterLink, RouterLinkActive],
    templateUrl: './sidebar.component.html',
    styleUrl: './sidebar.component.scss'
})
export class SidebarComponent {
    authService = inject(AuthService);

    items = computed(() => {
        const user = this.authService.currentUser();
        if (!user) return [];

        const menu = [
            {
                label: 'Punto de Venta',
                icon: 'pi pi-shopping-bag',
                routerLink: '/pos'
            }
        ];

        if (user.role === 'admin') {
            menu.push(
                {
                    label: 'Clientes',
                    icon: 'pi pi-users',
                    routerLink: '/customers'
                },
                {
                    label: 'Productos',
                    icon: 'pi pi-box',
                    routerLink: '/products'
                },
                {
                    label: 'Cortes y Reportes',
                    icon: 'pi pi-chart-bar',
                    routerLink: '/reports'
                },
                {
                    label: 'Usuarios y Permisos',
                    icon: 'pi pi-id-card',
                    routerLink: '/users'
                }
            );
        }
        return menu;
    });

    logout() {
        this.authService.logout();
    }
}
