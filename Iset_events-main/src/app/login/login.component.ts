// login.component.ts
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, LoginRequest } from '../services/auth-backend.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent implements OnInit {
  loginForm!: FormGroup;
  showPassword = false;
  isLoading = false;
  errorMessage = '';
  showAdminHint = false;

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });
  }

  get email() { return this.loginForm.get('email'); }
  get password() { return this.loginForm.get('password'); }

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      Object.keys(this.loginForm.controls).forEach(key => {
        this.loginForm.get(key)?.markAsTouched();
      });
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    const { email, password } = this.loginForm.value;

    // Préparer les données pour le backend
    const loginData: LoginRequest = {
      email,
      password
    };

    // Appel au backend
    this.authService.login(loginData).subscribe({
      next: (response) => {
        this.isLoading = false;
        console.log('Login réussi:', response);
        console.log('Rôles:', response.roles);
        console.log('ADMIN présent:', response.roles.includes('ADMIN'));
        
        // Redirection selon le rôle
        if (response.roles.includes('ADMIN')) {
          console.log('Redirection vers admin...');
          this.router.navigate(['/admin']);
        } else {
          console.log('Redirection vers dashboard...');
          this.router.navigate(['/dashboard']);
        }
      },
      error: (error) => {
        this.isLoading = false;
        console.error('Erreur de login:', error);
        if (error.status === 401) {
          this.errorMessage = 'Email ou mot de passe incorrect.';
        } else if (error.status === 403) {
          this.errorMessage = 'Accès refusé. Compte non activé.';
        } else {
          this.errorMessage = 'Erreur de connexion au serveur. Veuillez réessayer.';
        }
      }
    });
  }

  toggleAdminHint(): void {
    this.showAdminHint = !this.showAdminHint;
  }
}