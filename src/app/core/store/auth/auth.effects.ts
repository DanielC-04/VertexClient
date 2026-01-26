// Angular Core
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';

// Third-party Libraries
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { of } from 'rxjs';
import { map, catchError, exhaustMap, tap } from 'rxjs/operators';
import { NzMessageService } from 'ng-zorro-antd/message';

// Core - Services
import { AuthService } from '../../services';
import { NotificationService } from '../../services/notification.service';

// Core - Store Actions
import * as AuthActions from './auth.actions';
import * as OnboardingActions from '../onboarding/onboarding.actions';

// Core - Constants
import { StorageKeys, AppRoutes } from '../../constants';

/**
 * Auth Effects - NgRx Store
 * Maneja side effects de autenticación
 */
@Injectable()
export class AuthEffects {
  private actions$ = inject(Actions);
  private authService = inject(AuthService);
  private notificationService = inject(NotificationService);
  private router = inject(Router);
  private store = inject(Store);
  private message = inject(NzMessageService);

  /**
   * Effect: Login
   * POST /api/auth/login
   */
  login$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.login),
      exhaustMap(({ credentials }) =>
        this.authService.login(credentials).pipe(
          map((authResponse) => AuthActions.loginSuccess({ authResponse })),
          catchError((error) => {
            console.error('❌ Error en login:', error.status, error.statusText);
            
            // Extraer el mensaje más específico posible del backend
            let errorMessage = 'Error al iniciar sesión';
            
            // Prioridad 1: error.error.message (camelCase)
            if (error.error?.message && typeof error.error.message === 'string') {
              errorMessage = error.error.message;
            }
            // Prioridad 2: error.error.Message (PascalCase - .NET)
            else if (error.error?.Message && typeof error.error.Message === 'string') {
              errorMessage = error.error.Message;
            }
            // Prioridad 3: error.error.error (campo error anidado)
            else if (error.error?.error && typeof error.error.error === 'string') {
              errorMessage = error.error.error;
            }
            // Prioridad 4: error.error.Error (PascalCase anidado)
            else if (error.error?.Error && typeof error.error.Error === 'string') {
              errorMessage = error.error.Error;
            }
            // Prioridad 5: error.error.title (usado en algunos backends)
            else if (error.error?.title && typeof error.error.title === 'string') {
              errorMessage = error.error.title;
            }
            // Prioridad 6: error.error.errors[0] (array de errores)
            else if (error.error?.errors && Array.isArray(error.error.errors) && error.error.errors.length > 0) {
              errorMessage = error.error.errors[0];
            }
            // Prioridad 7: error.error como string directo
            else if (typeof error.error === 'string' && error.error.trim() !== '') {
              errorMessage = error.error;
            }
            // Prioridad 8: error.message (mensaje genérico de Angular/HTTP)
            else if (error.message && !error.message.includes('Http failure response')) {
              errorMessage = error.message;
            }
            // Fallback: construir mensaje con status
            else {
              errorMessage = `Error ${error.status || ''}: ${error.statusText || 'Error en la solicitud'}`;
            }
            
            console.log('📤 Error:', errorMessage);
            return of(AuthActions.loginFailure({ error: errorMessage }));
          })
        )
      )
    )
  );

  /**
   * Effect: Login Success - Guardar Token y Redirect
   */
  loginSuccess$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(AuthActions.loginSuccess),
        tap(({ authResponse }) => {
          // Guardar explícitamente el token JWT en localStorage
          const token = authResponse.data.token;
          const user = { email: authResponse.data.email, fullName: authResponse.data.fullName };
          
          localStorage.setItem(StorageKeys.JwtToken, token);
          localStorage.setItem(StorageKeys.UserData, JSON.stringify(user));
          
          console.log('✅ Login exitoso. Token guardado:', token.substring(0, 20) + '...');
          console.log('✅ Usuario:', user);
          
          // Mostrar mensaje de éxito
          this.message.success(`¡Bienvenido ${user.fullName}!`);
          
          // Iniciar conexión SignalR (solo se creará si no existe)
          this.notificationService.startConnection();
          
          // Disparar recuperación de progreso de onboarding
          console.log('🔄 Disparando initOnboarding para recuperar progreso...');
          this.store.dispatch(OnboardingActions.initOnboarding());
          
          // La navegación será manejada por initSuccess$ según:
          // - Si isCompleted=true → dashboard
          // - Si isCompleted=false → paso guardado (currentStep)
        })
      ),
    { dispatch: false }
  );

  /**
   * Effect: Register
   * POST /api/auth/register
   */
  register$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.register),
      exhaustMap(({ credentials }) => {
        console.log('📤 Enviando credenciales de registro:', credentials);
        return this.authService.register(credentials).pipe(
          map((authResponse) => {
            console.log('✅ Registro exitoso:', authResponse);
            return AuthActions.registerSuccess({ authResponse });
          }),
          catchError((error) => {
            console.error('❌ Error en register:', error.status, error.statusText);
            
            // Extraer el mensaje más específico posible del backend
            let errorMessage = 'Error al registrar usuario';
            
            if (error.error?.message && typeof error.error.message === 'string') {
              errorMessage = error.error.message;
            }
            else if (error.error?.Message && typeof error.error.Message === 'string') {
              errorMessage = error.error.Message;
            }
            else if (error.error?.error && typeof error.error.error === 'string') {
              errorMessage = error.error.error;
            }
            else if (error.error?.Error && typeof error.error.Error === 'string') {
              errorMessage = error.error.Error;
            }
            else if (error.error?.title && typeof error.error.title === 'string') {
              errorMessage = error.error.title;
            }
            else if (error.error?.errors && Array.isArray(error.error.errors) && error.error.errors.length > 0) {
              errorMessage = error.error.errors[0];
            }
            else if (typeof error.error === 'string' && error.error.trim() !== '') {
              errorMessage = error.error;
            }
            else if (error.message && !error.message.includes('Http failure response')) {
              errorMessage = error.message;
            }
            else {
              errorMessage = `Error ${error.status || ''}: ${error.statusText || 'Error en la solicitud'}`;
            }
            
            console.log('📤 Error:', errorMessage);
            return of(AuthActions.registerFailure({ error: errorMessage }));
          })
        );
      })
    )
  );

  /**
   * Effect: Register Success - Guardar Token y Redirect
   */
  registerSuccess$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(AuthActions.registerSuccess),
        tap(({ authResponse }) => {
          // Guardar explícitamente el token JWT en localStorage
          const token = authResponse.data.token;
          const user = { email: authResponse.data.email, fullName: authResponse.data.fullName };
          
          localStorage.setItem(StorageKeys.JwtToken, token);
          localStorage.setItem(StorageKeys.UserData, JSON.stringify(user));
          
          console.log('✅ Registro exitoso. Token guardado:', token.substring(0, 20) + '...');
          console.log('✅ Usuario:', user);
          
          // Mostrar mensaje de éxito
          this.message.success(`¡Cuenta creada exitosamente! Bienvenido ${user.fullName}`);
          
          // Iniciar conexión SignalR (solo se creará si no existe)
          this.notificationService.startConnection();
          
          // Limpiar el estado de onboarding para el nuevo usuario
          this.store.dispatch(OnboardingActions.resetOnboarding());
          console.log('🧹 Estado de onboarding limpiado para nuevo usuario');
          console.log('➡️ Navegando al perfil (primer paso del onboarding)...');
          
          this.router.navigate([AppRoutes.Onboarding.Profile]);
        })
      ),
    { dispatch: false }
  );

  /**
   * Effect: Check Auth on App Init
   * Verifica si existe token válido en localStorage
   */
  checkAuth$ = createEffect(() =>
    this.actions$.pipe(
      ofType(AuthActions.checkAuth),
      map(() => {
        const user = this.authService.getCurrentUser();
        if (user) {
          return AuthActions.checkAuthSuccess({ user });
        } else {
          return AuthActions.checkAuthFailure();
        }
      })
    )
  );

  /**
   * Effect: Logout - Redirect
   */
  logout$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(AuthActions.logout),
        tap(() => {
          this.authService.logout();
          
          // Limpiar el estado de onboarding
          this.store.dispatch(OnboardingActions.resetOnboarding());
          console.log('🧹 Estado de onboarding limpiado');
          console.log('👋 Logout exitoso');
          
          this.router.navigate([AppRoutes.Login]);
        })
      ),
    { dispatch: false }
  );
}
