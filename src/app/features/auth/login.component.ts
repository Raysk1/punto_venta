import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { ButtonModule } from 'primeng/button';
import { PasswordModule } from 'primeng/password';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';


@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, CardModule, InputTextModule, ButtonModule, PasswordModule, ToastModule, IconFieldModule, InputIconModule],
  providers: [MessageService],
  templateUrl: './login.component.html',
  styles: [`
    :host {
      display: block;
      min-height: 100vh;
    }
    
    .neon-glow {
        filter: drop-shadow(0 0 10px rgba(16, 185, 129, 0.5));
    }
  `]
})
export class LoginComponent {
  authService = inject(AuthService);
  router = inject(Router);
  messageService = inject(MessageService);

  username = '';
  password = '';
  loading = false;

  async login() {
    if (!this.username || !this.password) return;

    this.loading = true;
    const success = await this.authService.login({ username: this.username, password: this.password });
    this.loading = false;

    if (success) {
      this.router.navigate(['/pos']);
    } else {
      this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Credenciales incorrectas' });
    }
  }
}
