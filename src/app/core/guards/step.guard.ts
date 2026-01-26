// Angular Core
import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot } from '@angular/router';

// Third-party Libraries
import { Store } from '@ngrx/store';
import { map, take, tap, withLatestFrom } from 'rxjs/operators';

// Core - Selectors & Actions
import { selectCurrentStep, selectOnboardingLoading } from '../store/onboarding/onboarding.selectors';
import { selectIsAuthenticated } from '../store/auth/auth.selectors';
import * as OnboardingActions from '../store/onboarding/onboarding.actions';

// Core - Constants
import { AppRoutes } from '../constants';

/**
 * Step Navigation Guard - CanActivateFn (Angular 21 Functional Guard)
 * 
 * Según PDF: Sección 1.A (Guards) y Criterio de Aceptación #3
 * Impide navegación manual a un paso si el anterior no está completo
 * REFACTORIZADO: También recupera progreso del backend si es necesario
 * 
 * Reglas:
 * - Paso 2: Acceso libre (primer paso después del login)
 * - Paso 3: Solo accesible si currentStep >= 2 (usuario ya visitó step2)
 * - Al recargar (F5): Recupera progreso del backend
 */
export const stepGuard: CanActivateFn = (route: ActivatedRouteSnapshot, state) => {
  const store = inject(Store);
  const router = inject(Router);
  
  // Extraer el número de paso de la ruta (step2, step3)
  const targetStepPath = route.routeConfig?.path || '';
  const targetStep = parseInt(targetStepPath.replace('step', ''), 10);

  return store.select(selectCurrentStep).pipe(
    take(1),
    withLatestFrom(
      store.select(selectIsAuthenticated),
      store.select(selectOnboardingLoading)
    ),
    tap(([currentStep, isAuth, loading]) => {
      // Si está autenticado y el currentStep es 1 (estado inicial), 
      // disparar recuperación del progreso
      if (isAuth && currentStep === 1 && !loading) {
        console.log('🔄 Guard: Disparando recuperación de progreso...');
        store.dispatch(OnboardingActions.initOnboarding());
      }
    }),
    map(([currentStep, isAuth]) => {
      console.log(`🛡️ Step Guard: Intentando acceder a Paso ${targetStep}`);
      console.log(`   - Paso actual en store: ${currentStep}`);
      console.log(`   - Autenticado: ${isAuth}`);

      // Validar autenticación
      if (!isAuth) {
        console.warn('⚠️ No autenticado. Redirigiendo a login...');
        return router.createUrlTree([AppRoutes.Login]);
      }

      // Step 2 siempre es accesible después del login
      if (targetStep === 2) {
        return true;
      }

      // Validar acceso a Paso 3 - requiere que currentStep sea >= 2
      if (targetStep === 3) {
        if (currentStep >= 2) {
          return true;
        } else {
          console.warn('⚠️ Debes completar el Paso 2 primero. Redirigiendo...');
          return router.createUrlTree([AppRoutes.Onboarding.Profile]);
        }
      }

      // Por defecto, permitir acceso
      return true;
    })
  );
};
