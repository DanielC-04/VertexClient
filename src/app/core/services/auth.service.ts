// Angular Core
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

// Third-party Libraries
import { Observable, tap } from 'rxjs';

// Core - Environment, Models & Constants
import { environment } from '../../../environments/environment';
import { AuthResponse, LoginCredentials, RegisterCredentials, User } from '../models';
import { ApiEndpoints, StorageKeys } from '../constants';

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
  private readonly baseUrl = environment.apiUrl;

  /**
   * Login de usuario
   * POST /api/auth/login
   */
  login(credentials: LoginCredentials): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}${ApiEndpoints.Auth.Login}`, credentials);
  }

  /**
   * Registro de nuevo usuario
   * POST /api/auth/register
   */
  register(credentials: RegisterCredentials): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}${ApiEndpoints.Auth.Register}`, credentials);
  }

  /**
   * Logout de usuario
   * Limpia localStorage y estado
   */
  logout(): void {
    localStorage.removeItem(StorageKeys.JwtToken);
    localStorage.removeItem(StorageKeys.UserData);
  }

  /**
   * Verificar si el usuario está autenticado
   * Útil para guards y checks iniciales
   */
  isAuthenticated(): boolean {
    const token = localStorage.getItem(StorageKeys.JwtToken);
    return !!token;
  }

  /**
   * Obtener usuario del localStorage
   */
  getCurrentUser(): User | null {
    const userData = localStorage.getItem(StorageKeys.UserData);
    return userData ? JSON.parse(userData) : null;
  }

  /**
   * Obtener token JWT
   */
  getToken(): string | null {
    return localStorage.getItem(StorageKeys.JwtToken);
  }
}
