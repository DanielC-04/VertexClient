import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { map, take } from 'rxjs/operators';
import { selectIsAuthenticated } from '../store/auth/auth.selectors';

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
        return router.createUrlTree(['/login']);
      }
    })
  );
};
