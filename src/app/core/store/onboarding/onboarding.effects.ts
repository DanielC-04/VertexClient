import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Actions, createEffect, ofType, OnInitEffects } from '@ngrx/effects';
import { Action, Store } from '@ngrx/store';
import { of } from 'rxjs';
import { map, catchError, exhaustMap, tap, withLatestFrom, debounceTime, switchMap } from 'rxjs/operators';
import { OnboardingService } from '../../services';
import { OnboardingFormData, OnboardingData } from '../../models';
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
            console.log('📥 Response COMPLETO del backend:', response);
            console.log('📦 response.data:', response.data);
            
            // Si el backend retorna success: false, tratar como si no hay datos
            if (!response.success || !response.data) {
              console.warn('⚠️ Backend indica que no hay progreso previo');
              throw new Error('No hay progreso previo');
            }
            
            console.log('📦 Claves de response.data:', Object.keys(response.data));
            
            // El backend devuelve Data como objeto (no como string serializado)
            let formData: OnboardingFormData = {};
            
            // IMPORTANTE: El backend usa "Data" (objeto), no "serializedData" (string)
            if (response.data.data) {
              console.log('✅ Mapeando desde response.data.data (objeto):', response.data.data);
              formData = this.mapFromBackendFormat(response.data.data);
            } else if (response.data.serializedData) {
              // Fallback: por si acaso el backend cambia a serializedData
              try {
                const parsedData = JSON.parse(response.data.serializedData);
                console.log('✅ SerializedData parseado:', parsedData);
                formData = parsedData;
              } catch (error) {
                console.error('❌ Error parseando serializedData:', error);
              }
            }

            const data = {
              currentStep: response.data.currentStep,
              formData,
              isCompleted: response.data.isCompleted
            };

            console.log('🔄 Data completo para el store:', data);
            console.log('   - currentStep:', data.currentStep);
            console.log('   - formData.profile:', data.formData.profile);
            console.log('   - formData.experience:', data.formData.experience);
            
            return OnboardingActions.initOnboardingSuccess({ data });
          }),
          catchError((error) => {
            // Manejar errores del backend gracefully
            if (error.status === 500) {
              console.warn('⚠️ Error 500 del backend (probablemente problema de BD):', error.error);
              console.log('📝 Continuando con formulario vacío...');
            } else {
              console.warn('⚠️ No hay progreso previo o error:', error);
            }
            
            // Siempre permitir continuar, aunque haya error
            return of(OnboardingActions.initOnboardingFailure({ 
              error: error.error?.message || error.message || 'No hay progreso previo' 
            }));
          })
        );
      })
    )
  );

  /**
   * Effect: Init Success - Navegar al Step Guardado
   * Evita loops comprobando la URL actual
   * NO redirige si el usuario está editando desde dashboard/success
   */
  initSuccess$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(OnboardingActions.initOnboardingSuccess),
        tap(({ data }) => {
          const currentUrl = this.router.url;
          
          // Si está en onboarding, no redirigir (permitir edición)
          if (currentUrl.includes('/onboarding')) {
            console.log('📝 Usuario en modo edición, no redirigir');
            return;
          }
          
          // Si el onboarding ya está completado, ir a /dashboard
          if (data.isCompleted) {
            console.log('✅ Onboarding completado previamente. Navegando al dashboard...');
            if (currentUrl !== '/dashboard' && currentUrl !== '/success') {
              this.router.navigate(['/dashboard']);
            }
            return;
          }

          // Si no está completado, navegar al paso guardado
          const step = data.currentStep;
          if (step >= 2 && step <= 3) {
            const target = `/onboarding/step${step}`;
            if (currentUrl !== target) {
              console.log(`➡️ Navegando al paso ${step}`);
              this.router.navigate([target]);
            }
          }
        })
      ),
    { dispatch: false }
  );

  /**
   * Effect: Init Failure - Navegar a Step 2 (primer login)
   * Cuando no hay progreso previo, empezar desde el paso 2
   */
  initFailure$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(OnboardingActions.initOnboardingFailure),
        withLatestFrom(this.store.select(AuthSelectors.selectIsAuthenticated)),
        tap(([_, isAuthenticated]) => {
          // Solo navegar si el usuario está autenticado (login reciente)
          // y no está ya en una ruta de onboarding
          if (isAuthenticated && !this.router.url.includes('/onboarding')) {
            console.log('➡️ Primer login detectado. Navegando al paso 2...');
            this.router.navigate(['/onboarding/step2']);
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
   * Usa switchMap para cancelar requests anteriores si llega uno nuevo
   */
  saveProgress$ = createEffect(() =>
    this.actions$.pipe(
      ofType(OnboardingActions.saveProgress),
      debounceTime(700), // Aumentado para evitar múltiples saves
      withLatestFrom(this.store.select(OnboardingSelectors.selectFormData)),
      switchMap(([{ currentStep, formData, isCompleted }, storeFormData]) => {
        // Combinar datos del store con los nuevos datos parciales
        const completeFormData = {
          ...storeFormData,
          ...formData
        };
        
        console.log('💾 === GUARDANDO PROGRESO ===');
        console.log('   - CurrentStep:', currentStep);
        console.log('   - Store FormData:', storeFormData);
        console.log('   - Nuevo FormData:', formData);
        console.log('   - FormData COMPLETO a guardar:', completeFormData);
        console.log('   - isCompleted:', isCompleted);
        
        return this.onboardingService.saveProgress(currentStep, completeFormData, isCompleted || false).pipe(
          map(() => {
            console.log('✅ Progreso guardado exitosamente en el backend');
            
            // Si se marcó como completado, disparar la acción de éxito
            if (isCompleted) {
              console.log('🎉 Onboarding marcado como completado');
              // Despachar la acción de completeSuccess para actualizar el estado
              setTimeout(() => {
                this.store.dispatch(OnboardingActions.completeOnboardingSuccess());
              }, 500);
            }
            
            return OnboardingActions.saveProgressSuccess();
          }),
          catchError((error) => {
            console.error('❌ Error guardando progreso:', error);
            console.error('📋 Detalles del error:', {
              status: error.status,
              message: error.error?.message,
              errors: error.error?.errors,
              statusCode: error.error?.statusCode
            });
            
            // Si es error 500 del backend, informar al usuario pero no bloquear
            if (error.status === 500) {
              console.warn('⚠️ Error 500: El backend tiene un problema (probablemente BD)');
              console.log('💡 Sugerencia: Verificar que la tabla OnboardingProcesses tenga la columna correcta');
            }
            
            return of(OnboardingActions.saveProgressFailure({ 
              error: error.error?.message || error.message || 'Error al guardar' 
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
          console.log('✅ Redirigiendo al dashboard para revisar perfil...');
          this.router.navigate(['/dashboard']);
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
   * Mapea datos del backend (formato OnboardingData) a OnboardingFormData
   * El backend guarda con estructura diferente
   */
  private mapFromBackendFormat(parsedData: any): OnboardingFormData {
    console.log('🔄 Iniciando mapeo de datos:', parsedData);
    const formData: OnboardingFormData = {};

    // Personal Info - mapear desde fullName y email directos
    formData.personalInfo = {
      fullName: parsedData.fullName || '',
      email: parsedData.email || ''
    };

    // Profile - mapear desde skills array (strings) y summary
    if (parsedData.skills && Array.isArray(parsedData.skills)) {
      formData.profile = {
        summary: parsedData.summary || '',
        skills: parsedData.skills.map((skillName: string) => ({
          name: skillName,
          level: 'Intermedio' as const,
          yearsOfExperience: 0
        }))
      };
    } else if (parsedData.summary) {
      // Si no hay skills pero hay summary
      formData.profile = {
        summary: parsedData.summary,
        skills: []
      };
    }

    // Experience - mapear desde experiences array
    if (parsedData.experiences && Array.isArray(parsedData.experiences)) {
      const toDateOnly = (d?: string | null) => {
        if (!d) return undefined;
        // Si es ISO string, extraer solo la fecha
        return d.substring(0, 10);
      };
      
      formData.experience = {
        jobs: parsedData.experiences.map((exp: any) => ({
          company: exp.company || '',
          position: exp.role || '',
          startDate: toDateOnly(exp.dateRange?.start) || '',
          endDate: toDateOnly(exp.dateRange?.end),
          isCurrent: !exp.dateRange?.end
        }))
      };
    }

    console.log('✅ Datos mapeados correctamente:', formData);
    return formData;
  }
}
