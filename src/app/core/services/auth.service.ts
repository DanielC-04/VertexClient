import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthResponse, LoginCredentials, RegisterCredentials, User } from '../models';

/**
 * Auth Service
 * Gestiona autenticación con backend .NET 9
 * Endpoints: /api/auth/login, /api/auth/register
 */
@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private readonly API_URL = `${environment.apiUrl}/api/auth`;

  /**
   * Login de usuario
   * POST /api/auth/login
   */
  login(credentials: LoginCredentials): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.API_URL}/login`, credentials);
  }

  /**
   * Registro de nuevo usuario
   * POST /api/auth/register
   */
  register(credentials: RegisterCredentials): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.API_URL}/register`, credentials);
  }

  /**
   * Logout de usuario
   * Limpia localStorage y estado
   */
  logout(): void {
    localStorage.removeItem('jwt_token');
    localStorage.removeItem('user_data');
  }

  /**
   * Verificar si el usuario está autenticado
   * Útil para guards y checks iniciales
   */
  isAuthenticated(): boolean {
    const token = localStorage.getItem('jwt_token');
    return !!token;
  }

  /**
   * Obtener usuario del localStorage
   */
  getCurrentUser(): User | null {
    const userData = localStorage.getItem('user_data');
    return userData ? JSON.parse(userData) : null;
  }

  /**
   * Obtener token JWT
   */
  getToken(): string | null {
    return localStorage.getItem('jwt_token');
  }
}
