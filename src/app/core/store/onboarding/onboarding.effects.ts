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
        // Si no está autenticado, simplemente no hacer nada (sin error)
        if (!isAuthenticated) {
          console.log('⏸️ Onboarding init: esperando autenticación');
          // Retornar acción vacía sin marcar como error
          return of({ type: '[Onboarding] Init Skipped - Not Authenticated' });
        }

        return this.onboardingService.resumeProgress().pipe(
          map((response) => {
            console.log('📥 Response del backend:', response);
            const dataFromApi = response.data?.data;
            console.log('📦 Data del API (objeto tipado):', dataFromApi);

            const formData = dataFromApi
              ? this.mapFromBackend(dataFromApi)
              : {};

            const data = {
              currentStep: response.data.currentStep,
              formData,
              isCompleted: response.data.isCompleted
            };

            console.log('🔄 Datos mapeados para el store:', data);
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
   * Evita loops comprobando la URL actual
   */
  initSuccess$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(OnboardingActions.initOnboardingSuccess),
        tap(({ data }) => {
          const step = data.currentStep;
          if (!data.isCompleted && step >= 1 && step <= 3) {
            const target = step === 1 ? '/onboarding/step1' : `/onboarding/step${step}`;
            if (this.router.url !== target) {
              console.log(`➡️ Navegando al paso ${step}`);
              this.router.navigate([target]);
            }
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

  /**
   * Mapea OnboardingData (backend) a OnboardingFormData (frontend store)
   */
  private mapFromBackend(data: any) {
    const formData: any = {};

    formData.personalInfo = {
      fullName: data.fullName || '',
      email: data.email || ''
    };

    formData.profile = {
      summary: data.summary || '',
      skills: (data.skills || []).map((name: string) => ({
        name,
        level: 'Intermedio',
        yearsOfExperience: 0
      }))
    };

    const toDateOnly = (d?: string | null) => (d ? d.substring(0, 10) : undefined);
    formData.experience = {
      jobs: (data.experiences || []).map((exp: any) => ({
        company: exp.company,
        position: exp.role,
        startDate: toDateOnly(exp.dateRange?.start),
        endDate: toDateOnly(exp.dateRange?.end),
        isCurrent: !exp.dateRange?.end
      }))
    };

    return formData;
  }
}
