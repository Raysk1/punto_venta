import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { User } from './auth.service';

export interface UserDTO extends User {
  password?: string;
}

@Injectable({
  providedIn: 'root'
})
export class UserService {
  private http = inject(HttpClient);
  private apiUrl = '/api/users';

  async getUsers() {
    return firstValueFrom(this.http.get<User[]>(this.apiUrl));
  }

  async createUser(user: UserDTO) {
    return firstValueFrom(this.http.post<User>(this.apiUrl, user));
  }

  async updateUser(id: number, user: UserDTO) {
    return firstValueFrom(this.http.put(`${this.apiUrl}/${id}`, user));
  }

  async deleteUser(id: number) {
    return firstValueFrom(this.http.delete(`${this.apiUrl}/${id}`));
  }
}
