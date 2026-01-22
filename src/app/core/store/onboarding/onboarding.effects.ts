import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Actions, createEffect, ofType, OnInitEffects } from '@ngrx/effects';
import { Action, Store } from '@ngrx/store';
import { of } from 'rxjs';
import { map, catchError, exhaustMap, tap, withLatestFrom, debounceTime } from 'rxjs/operators';
import { OnboardingService } from '../../services';
import * as OnboardingActions from './onboarding.actions';
import * as OnboardingSelectors from './onboarding.selectors';
import * as AuthSelectors from '../auth/auth.selectors';

/**
 * Onboarding Effects - NgRx Store
 * Implementa Resiliencia F5 (Criterio de Aceptación #1)
 */
@Injectable()
export class OnboardingEffects implements OnInitEffects {
  private actions$ = inject(Actions);
  private onboardingService = inject(OnboardingService);
  private router = inject(Router);
  private store = inject(Store);

  /**
   * Effect: Init Onboarding - RESILIENCIA F5
   * Al cargar la app, llama a GET /api/onboarding/resume
   * Si existen datos, restaura el formulario y navega al CurrentStep
   * 
   * Según PDF: Criterios de Aceptación #1
   */
  init$ = createEffect(() =>
    this.actions$.pipe(
      ofType(OnboardingActions.initOnboarding),
      withLatestFrom(this.store.select(AuthSelectors.selectIsAuthenticated)),
      exhaustMap(([_, isAuthenticated]) => {
        // Solo intentar resumir si el usuario está autenticado
        if (!isAuthenticated) {
          return of(OnboardingActions.initOnboardingFailure({ 
            error: 'Usuario no autenticado' 
          }));
        }

        return this.onboardingService.resumeProgress().pipe(
          map((response) => {
            // Deserializar serializedData de string JSON a objeto
            const formData = response.data.serializedData ? 
              JSON.parse(response.data.serializedData) : {};
            
            const data = {
              currentStep: response.data.currentStep,
              formData,
              isCompleted: response.data.isCompleted
            };
            
            console.log('🔄 Progreso recuperado:', data);
            return OnboardingActions.initOnboardingSuccess({ data });
          }),
          catchError((error) => {
            console.warn('⚠️ No hay progreso previo o error:', error);
            return of(OnboardingActions.initOnboardingFailure({ 
              error: error.message || 'No hay progreso previo' 
            }));
          })
        );
      })
    )
  );

  /**
   * Effect: Init Success - Navegar al Step Guardado
   * Implementa navegación automática al CurrentStep
   */
  initSuccess$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(OnboardingActions.initOnboardingSuccess),
        tap(({ data }) => {
          const step = data.currentStep;
          console.log(`✅ Navegando automáticamente al Paso ${step}`);
          
          // Solo navegar si no está completo
          if (!data.isCompleted && step >= 2 && step <= 3) {
            this.router.navigate([`/onboarding/step${step}`]);
          }
        })
      ),
    { dispatch: false }
  );

  /**
   * Effect: Save Progress
   * POST /api/onboarding/save
   * Guarda el progreso en el backend
   * IMPORTANTE: Combina formData del store con el nuevo para enviar datos completos
   */
  saveProgress$ = createEffect(() =>
    this.actions$.pipe(
      ofType(OnboardingActions.saveProgress),
      debounceTime(500), // Evitar múltiples saves simultáneos
      withLatestFrom(this.store.select(OnboardingSelectors.selectFormData)),
      exhaustMap(([{ currentStep, formData }, storeFormData]) => {
        // Combinar datos del store con los nuevos datos parciales
        const completeFormData = {
          ...storeFormData,
          ...formData
        };
        
        console.log('💾 Guardando progreso completo:', completeFormData);
        
        return this.onboardingService.saveProgress(currentStep, completeFormData).pipe(
          map(() => {
            console.log('✅ Progreso guardado exitosamente');
            return OnboardingActions.saveProgressSuccess();
          }),
          catchError((error) => {
            console.error('❌ Error guardando progreso:', error);
            return of(OnboardingActions.saveProgressFailure({ 
              error: error.message || 'Error al guardar' 
            }));
          })
        );
      })
    )
  );

  /**
   * Effect: Complete Onboarding
   * POST /api/onboarding/complete
   * Dispara notificación SignalR desde el backend
   * NOTA: Debe ejecutarse DESPUÉS de guardar el progreso final
   */
  completeOnboarding$ = createEffect(() =>
    this.actions$.pipe(
      ofType(OnboardingActions.completeOnboarding),
      debounceTime(800), // Esperar a que saveProgress termine
      exhaustMap(() =>
        this.onboardingService.completeOnboarding().pipe(
          map(() => {
            console.log('🎉 Onboarding completado exitosamente');
            return OnboardingActions.completeOnboardingSuccess();
          }),
          catchError((error) => {
            console.error('❌ Error completando onboarding:', error);
            return of(OnboardingActions.completeOnboardingFailure({ 
              error: error.message || 'Error al completar' 
            }));
          })
        )
      )
    )
  );

  /**
   * Effect: Complete Success - Redirect
   */
  completeSuccess$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(OnboardingActions.completeOnboardingSuccess),
        tap(() => {
          console.log('✅ Redirigiendo a página de confirmación...');
          this.router.navigate(['/success']);
        })
      ),
    { dispatch: false }
  );

  /**
   * Implementa OnInitEffects para disparar init automáticamente
   */
  ngrxOnInitEffects(): Action {
    return OnboardingActions.initOnboarding();
  }
}
