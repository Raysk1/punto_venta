import { Component, OnInit, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserService, UserDTO } from '../../../core/services/user.service';
import { User } from '../../../core/services/auth.service';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { ToastModule } from 'primeng/toast';
import { TagModule } from 'primeng/tag';
import { CardModule } from 'primeng/card';
import { Select } from 'primeng/select';
import { MessageService, ConfirmationService } from 'primeng/api';
import { ConfirmDialogModule } from 'primeng/confirmdialog';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [
    CommonModule, 
    FormsModule, 
    TableModule, 
    ButtonModule, 
    DialogModule, 
    InputTextModule, 
    PasswordModule, 
    ToastModule,
    TagModule,
    CardModule,
    ConfirmDialogModule,
    Select
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './users.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class UsersComponent implements OnInit {
  userService = inject(UserService);
  messageService = inject(MessageService);
  confirmationService = inject(ConfirmationService);

  users = signal<User[]>([]);
  userDialog = false;
  user: UserDTO = this.getEmptyUser();
  submitted = false;
  isEdit = false;

  roles = [
    { label: 'Administrador (Acceso Total)', value: 'admin' },
    { label: 'Cajero (Solo Ventas)', value: 'cashier' }
  ];

  ngOnInit() {
    this.loadUsers();
  }

  async loadUsers() {
    const data = await this.userService.getUsers();
    this.users.set(data);
  }

  openNew() {
    this.user = this.getEmptyUser();
    this.submitted = false;
    this.userDialog = true;
    this.isEdit = false;
  }

  editUser(user: User) {
    this.user = { ...user, password: '' }; // Don't show password
    this.userDialog = true;
    this.isEdit = true;
  }

  deleteUser(user: User) {
    this.confirmationService.confirm({
      message: '¿Estás seguro de eliminar a ' + user.name + '?',
      header: 'Confirmar',
      icon: 'pi pi-exclamation-triangle',
      accept: async () => {
        try {
            await this.userService.deleteUser(user.id);
            this.messageService.add({ severity: 'success', summary: 'Usuario Eliminado', detail: 'Usuario eliminado correctamente', life: 3000 });
            this.loadUsers();
        } catch (e) {
            this.messageService.add({ severity: 'error', summary: 'Error', detail: 'No se puede eliminar este usuario' });
        }
      }
    });
  }

  async saveUser() {
    this.submitted = true;

    if (this.user.name?.trim() && this.user.username?.trim()) {
        try {
            if (this.isEdit) {
                await this.userService.updateUser(this.user.id, this.user);
                this.messageService.add({ severity: 'success', summary: 'Actualizado', detail: 'Usuario actualizado', life: 3000 });
            } else {
                if (!this.user.password) {
                    this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Contraseña requerida' });
                    return;
                }
                await this.userService.createUser(this.user);
                this.messageService.add({ severity: 'success', summary: 'Creado', detail: 'Usuario creado', life: 3000 });
            }

            this.userDialog = false;
            this.loadUsers();
        } catch (e) {
             this.messageService.add({ severity: 'error', summary: 'Error', detail: 'Error al guardar usuario' });
        }
    }
  }

  getEmptyUser(): UserDTO {
      return {
          id: 0,
          username: '',
          name: '',
          role: 'cashier',
          password: ''
      };
  }
}
