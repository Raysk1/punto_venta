import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';

export interface User {
  id: number;
  username: string;
  role: 'admin' | 'cashier';
  name: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  currentUser = signal<User | null>(this.loadUserFromStorage());

  constructor() {
    // Sync with storage if needed, simple implementation here
  }

  async login(credentials: any) {
    try {
      const user = await firstValueFrom(this.http.post<User>('/api/auth/login', credentials));
      this.currentUser.set(user);
      if (typeof localStorage !== 'undefined') {
          localStorage.setItem('pos_user', JSON.stringify(user));
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  logout() {
    this.currentUser.set(null);
    if (typeof localStorage !== 'undefined') {
        localStorage.removeItem('pos_user');
    }
    this.router.navigate(['/login']);
  }

  private loadUserFromStorage(): User | null {
    if (typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem('pos_user');
        return stored ? JSON.parse(stored) : null;
    }
    return null;
  }
}
