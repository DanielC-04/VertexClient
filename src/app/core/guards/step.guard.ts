import { inject } from '@angular/core';
import { CanActivateFn, Router, ActivatedRouteSnapshot } from '@angular/router';
import { Store } from '@ngrx/store';
import { map, take } from 'rxjs/operators';
import { selectCurrentStep } from '../store/onboarding/onboarding.selectors';

/**
 * Step Navigation Guard - CanActivateFn (Angular 21 Functional Guard)
 * 
 * Según PDF: Sección 1.A (Guards) y Criterio de Aceptación #3
 * Impide navegación manual a un paso si el anterior no está completo
 * 
 * Reglas:
 * - Paso 2: Acceso libre (primer paso después del login)
 * - Paso 3: Solo accesible si currentStep >= 2 (usuario ya visitó step2)
 */
export const stepGuard: CanActivateFn = (route: ActivatedRouteSnapshot, state) => {
  const store = inject(Store);
  const router = inject(Router);
  
  // Extraer el número de paso de la ruta (step2, step3)
  const targetStepPath = route.routeConfig?.path || '';
  const targetStep = parseInt(targetStepPath.replace('step', ''), 10);

  return store.select(selectCurrentStep).pipe(
    take(1),
    map((currentStep) => {
      console.log(`🛡️ Step Guard: Intentando acceder a Paso ${targetStep}`);
      console.log(`   - Paso actual en store: ${currentStep}`);

      // Step 2 siempre es accesible después del login
      if (targetStep === 2) {
        return true;
      }

      // Validar acceso a Paso 3 - requiere que currentStep sea >= 2
      // Esto significa que el usuario ya pasó por step2
      if (targetStep === 3) {
        if (currentStep >= 2) {
          return true;
        } else {
          console.warn('⚠️ Debes completar el Paso 2 primero. Redirigiendo...');
          return router.createUrlTree(['/onboarding/step2']);
        }
      }

      // Por defecto, permitir acceso
      return true;
    })
  );
};
