// app.module.ts
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { ReactiveFormsModule, FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common'; // Ajoutez cette ligne
import { HttpClientModule } from '@angular/common/http'; // Ajout pour les appels HTTP

import { AppComponent } from './app.component';
import { LoginComponent } from './login/login.component';
import { RegisterComponent } from './register/register.component';
import { ForgotPasswordComponent } from './forgot-password/forgot-password.component';
import { DashboardComponent } from './dashboard/dashboard.component';
import { AdminDashboardComponent } from './admin-dashboard/admin-dashboard.component';
import { AdminGuard } from './admin.guard';
import { AuthService } from './services/auth-backend.service'; // Ajout du service

@NgModule({
  declarations: [
    AppComponent,
    LoginComponent,
    RegisterComponent,
    ForgotPasswordComponent,
    DashboardComponent,
    AdminDashboardComponent
  ],
  imports: [
    BrowserModule,
    CommonModule, // Ajoutez cette ligne
    ReactiveFormsModule,
    FormsModule, // Assurez-vous que FormsModule est présent
    HttpClientModule, // Ajout pour les appels HTTP
    RouterModule.forRoot([
      { path: '', component: LoginComponent },
      { path: 'login', component: LoginComponent },
      { path: 'register', component: RegisterComponent },
      { path: 'forgot-password', component: ForgotPasswordComponent },
      { path: 'dashboard', component: DashboardComponent },
      { path: 'admin', component: AdminDashboardComponent, canActivate: [AdminGuard] }
    ])
  ],
  providers: [AuthService], // Ajout du service dans les providers
  bootstrap: [AppComponent]
})
export class AppModule { }