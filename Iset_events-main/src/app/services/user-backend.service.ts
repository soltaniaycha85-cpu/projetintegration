import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from './auth-backend.service';

export interface User {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
  phone: string;
  roles: string[];
  createdAt: string;
  updatedAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class UserBackendService {
  private apiUrl = 'http://localhost:8082/api';

  constructor(private http: HttpClient, private authService: AuthService) {}

  private getAuthHeaders(): HttpHeaders {
    const token = this.authService.token;
    console.log('=== User Backend Service ===');
    console.log('Token:', token);
    console.log('Is authenticated:', this.authService.isAuthenticated);
    console.log('Current user:', this.authService.currentUser);
    
    const headers = new HttpHeaders({
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    });
    
    console.log('Headers:', headers);
    return headers;
  }

  // Récupérer tous les utilisateurs (admin seulement)
  getAllUsers(): Observable<User[]> {
    console.log('=== User Backend Service.getAllUsers() ===');
    console.log('Token:', this.authService.token);
    console.log('Is authenticated:', this.authService.isAuthenticated);
    console.log('Current user:', this.authService.currentUser);
    console.log('URL:', `${this.apiUrl}/admin/users`);
    
    // Temporairement sans authentification pour tester
    const result = this.http.get<User[]>(`${this.apiUrl}/admin/users`);
    result.subscribe({
      next: (data) => console.log('getAllUsers SUCCESS:', data),
      error: (error) => console.error('getAllUsers ERROR:', error)
    });
    return result;
  }

  // Créer un utilisateur (admin seulement)
  createUser(userData: any): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/admin/users`, userData);
  }

  // Mettre à jour un utilisateur (admin seulement)
  updateUser(userId: number, userData: any): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/admin/users/${userId}`, userData);
  }

  // Supprimer un utilisateur (admin seulement)
  deleteUser(userId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/admin/users/${userId}`);
  }
}
