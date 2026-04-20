// admin.guard.ts - Vérifiez que c'est comme ça
import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from './services/auth-backend.service';

@Injectable({
  providedIn: 'root'
})
export class AdminGuard implements CanActivate {
  
  constructor(private router: Router, private authService: AuthService) {}
  
  canActivate(): boolean {
    console.log('=== Admin Guard Debug ===');
    const currentUser = this.authService.currentUser;
    console.log('Current user:', currentUser);
    console.log('Is authenticated:', this.authService.isAuthenticated);
    console.log('Token:', this.authService.token);
    console.log('Is admin:', this.authService.isAdmin);
    console.log('User roles:', currentUser?.roles);
    
    if (currentUser && this.authService.isAdmin) {
      console.log('Admin guard: accès autorisé pour', currentUser.email);
      return true;
    }
    
    console.log('Admin guard: accès refusé');
    alert('Accès non autorisé! Réservé à l\'administrateur.\n\nDebug:\n- User: ' + JSON.stringify(currentUser) + '\n- IsAdmin: ' + this.authService.isAdmin);
    this.router.navigate(['/login']);
    return false;
  }
}