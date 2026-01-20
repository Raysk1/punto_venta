import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from './core/components/layout/sidebar/sidebar.component';
import { AuthService } from './core/services/auth.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, CommonModule],
  template: `
    <div class="layout-wrapper flex h-screen overflow-hidden">
      @if (authService.currentUser()) {
        <app-sidebar class="flex-none"></app-sidebar>
      }
      <main class="layout-content flex-auto flex flex-column overflow-hidden relative p-4">
         <!-- Background Glow Effect -->
         <div class="fixed top-0 left-0 w-full h-full pointer-events-none z-0 overflow-hidden">
            <div class="absolute top-0 left-0 w-30rem h-30rem bg-primary-500 opacity-10 border-circle blur-3xl" style="transform: translate(-50%, -50%)"></div>
            <div class="absolute bottom-0 right-0 w-40rem h-40rem bg-cyan-500 opacity-10 border-circle blur-3xl" style="transform: translate(20%, 20%)"></div>
         </div>
         
         <div class="relative z-1 flex-grow-1 flex flex-column min-h-0">
            <router-outlet></router-outlet>
         </div>
      </main>
    </div>
  `,
  styles: [`
    :host {
        display: block;
        height: 100vh;
    }
  `]
})
export class App {
  authService = inject(AuthService);
}
