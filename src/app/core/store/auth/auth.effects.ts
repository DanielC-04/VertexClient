import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { Store } from '@ngrx/store';
import { of } from 'rxjs';
import { map, catchError, exhaustMap, tap } from 'rxjs/operators';
import { AuthService } from '../../services';
import * as AuthActions from './auth.actions';
import * as OnboardingActions from '../onboarding/onboarding.actions';

/**
 * Auth Effects - NgRx Store
 * Maneja side effects de autenticación
 */
@Injectable()
export class AuthEffects {
  private actions$ = inject(Actions);
  private authService = inject(AuthService);
  private router = inject(Router);
  private store = inject(Store);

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
          catchError((error) =>
            of(AuthActions.loginFailure({ error: error.message || 'Error en login' }))
          )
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
          
          localStorage.setItem('jwt_token', token);
          localStorage.setItem('user_data', JSON.stringify(user));
          
          console.log('✅ Login exitoso. Token guardado:', token.substring(0, 20) + '...');
          console.log('✅ Usuario:', user);
          
          // Disparar recuperación de progreso de onboarding
          this.store.dispatch(OnboardingActions.initOnboarding());
          // Navegación será manejada por initSuccess$ según currentStep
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
            console.error('❌ Error en registro:', error);
            console.error('Detalles del error:', {
              status: error.status,
              statusText: error.statusText,
              message: error.error?.message || error.message,
              errors: error.error?.errors
            });
            return of(AuthActions.registerFailure({ 
              error: error.error?.message || error.message || 'Error en registro' 
            }));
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
          
          localStorage.setItem('jwt_token', token);
          localStorage.setItem('user_data', JSON.stringify(user));
          
          console.log('✅ Registro exitoso. Token guardado:', token.substring(0, 20) + '...');
          console.log('✅ Usuario:', user);
          this.router.navigate(['/onboarding/step2']);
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
          console.log('👋 Logout exitoso');
          this.router.navigate(['/login']);
        })
      ),
    { dispatch: false }
  );
}
