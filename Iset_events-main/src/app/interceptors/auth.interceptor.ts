import { Injectable } from '@angular/core';
import { HttpInterceptor, HttpRequest, HttpHandler, HttpEvent } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from '../services/auth-backend.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {

  constructor(private authService: AuthService) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const token = this.authService.token;
    
    // Ne pas ajouter de token pour les routes publiques
    const publicRoutes = ['/auth/login', '/auth/register', '/health', '/events/all'];
    const isPublicRoute = publicRoutes.some(route => req.url.includes(route));
    
    if (token && !isPublicRoute) {
      const authReq = req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`
        }
      });
      console.log('Interceptor: Adding token to request:', req.url);
      return next.handle(authReq);
    }
    
    return next.handle(req);
  }
}
