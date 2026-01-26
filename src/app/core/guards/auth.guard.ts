// Angular Core
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

// Third-party Libraries
import { Store } from '@ngrx/store';
import { map, take } from 'rxjs/operators';

// Core - Selectors & Constants
import { selectIsAuthenticated } from '../store/auth/auth.selectors';
import { AppRoutes } from '../constants';

/**
 * Auth Guard - CanActivateFn (Angular 21 Functional Guard)
 * Protege rutas que requieren autenticación
 * Redirige a /login si no está autenticado
 */
export const authGuard: CanActivateFn = (route, state) => {
  const store = inject(Store);
  const router = inject(Router);

  return store.select(selectIsAuthenticated).pipe(
    take(1),
    map((isAuthenticated) => {
      if (isAuthenticated) {
        return true;
      } else {
        console.warn('🔒 Acceso denegado. Redirigiendo al login...');
        return router.createUrlTree([AppRoutes.Login]);
      }
    })
  );
};
