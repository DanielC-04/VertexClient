// Angular Core
import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';

// Third-party Libraries
import { catchError, throwError } from 'rxjs';

// Core - Constants
import { StorageKeys, AppRoutes } from '../constants';

/**
 * HTTP Interceptor Funcional (Angular 21)
 * Basado en Sección 1.A y Nota del Arquitecto del PDF
 * 
 * Funcionalidades:
 * 1. Adjunta el Token JWT en el header Authorization: Bearer
 * 2. Maneja errores 401 redirigiendo al login
 * 3. Maneja errores generales de API
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  
  // Obtener token del localStorage (sincronizado con NgRx)
  const token = localStorage.getItem(StorageKeys.JwtToken);
  
  // Clonar la petición y agregar el token si existe
  let authReq = req;
  if (token && !req.url.includes('/auth/login') && !req.url.includes('/auth/register')) {
    authReq = req.clone({
      headers: req.headers.set('Authorization', `Bearer ${token}`),
    });
  }
  
  // Procesar la petición y manejar errores
  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      // Error 401: No autorizado - redirigir al login
      if (error.status === 401) {
        console.warn('🔒 Token inválido o expirado. Redirigiendo al login...');
        localStorage.removeItem(StorageKeys.JwtToken);
        localStorage.removeItem(StorageKeys.UserData);
        router.navigate([AppRoutes.Login]);
      }
      
      // Error 403: Prohibido
      if (error.status === 403) {
        console.error('🚫 Acceso prohibido:', error.message);
      }
      
      // Error 500: Error del servidor
      if (error.status === 500) {
        console.error('⚠️ Error del servidor:', error.message);
      }
      
      // Error de red o timeout
      if (error.status === 0) {
        console.error('🌐 Error de conexión. Verifica que el backend esté ejecutándose.');
      }
      
      return throwError(() => error);
    })
  );
};
