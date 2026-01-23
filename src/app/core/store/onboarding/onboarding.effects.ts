import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Actions, createEffect, ofType, OnInitEffects } from '@ngrx/effects';
import { Action, Store } from '@ngrx/store';
import { of } from 'rxjs';
import { map, catchError, exhaustMap, tap, withLatestFrom, debounceTime } from 'rxjs/operators';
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
            console.log('📦 Claves de response.data:', Object.keys(response.data));
            
            // El backend devuelve serializedData como STRING JSON
            let formData: OnboardingFormData = {};
            
            if (response.data.serializedData) {
              try {
                // Parsear el string JSON
                const parsedData = JSON.parse(response.data.serializedData);
                console.log('✅ SerializedData parseado:', parsedData);
                
                // ¡IMPORTANTE! El serializedData YA está en formato OnboardingFormData
                // No necesitamos mapear, solo asignar directamente
                formData = parsedData;
                
                console.log('✅ FormData para el store (sin transformación):', formData);
              } catch (error) {
                console.error('❌ Error parseando serializedData:', error);
              }
            } else if (response.data.data) {
              // Fallback: si viene en data directamente (formato legacy)
              console.log('⚠️ Data viene en formato legacy, mapeando...');
              formData = this.mapFromBackendFormat(response.data.data);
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
          // Si el onboarding ya está completado, ir a /success
          if (data.isCompleted) {
            console.log('✅ Onboarding completado previamente. Navegando a success...');
            if (this.router.url !== '/success') {
              this.router.navigate(['/success']);
            }
            return;
          }

          // Si no está completado, navegar al paso guardado
          const step = data.currentStep;
          if (step >= 2 && step <= 3) {
            const target = `/onboarding/step${step}`;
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
        
        console.log('💾 === GUARDANDO PROGRESO ===');
        console.log('   - CurrentStep:', currentStep);
        console.log('   - Store FormData:', storeFormData);
        console.log('   - Nuevo FormData:', formData);
        console.log('   - FormData COMPLETO a guardar:', completeFormData);
        
        return this.onboardingService.saveProgress(currentStep, completeFormData).pipe(
          map(() => {
            console.log('✅ Progreso guardado exitosamente en el backend');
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
   * Mapea datos del backend (formato serializedData parseado) a OnboardingFormData
   * El backend guarda en formato diferente al del frontend
   */
  private mapFromBackendFormat(parsedData: any): OnboardingFormData {
    console.log('🔄 Iniciando mapeo de datos:', parsedData);
    const formData: OnboardingFormData = {};

    // Personal Info
    if (parsedData.personalInfo) {
      formData.personalInfo = {
        fullName: parsedData.personalInfo.fullName || '',
        email: parsedData.personalInfo.email || ''
      };
    }

    // Profile - mapear desde el formato del backend
    // El backend puede guardar con diferentes nombres: skills, skillName, etc.
    if (parsedData.skills && Array.isArray(parsedData.skills)) {
      formData.profile = {
        summary: parsedData.personalInfo?.summary || '',
        skills: parsedData.skills.map((skill: any) => {
          // Si skill es un objeto
          if (typeof skill === 'object' && skill !== null) {
            return {
              name: skill.skillName || skill.name || '',
              level: (skill.level || 'Intermedio') as 'Básico' | 'Intermedio' | 'Avanzado' | 'Experto',
              yearsOfExperience: skill.yearsOfExperience || 0
            };
          }
          // Si skill es un string
          return {
            name: skill,
            level: 'Intermedio' as const,
            yearsOfExperience: 0
          };
        })
      };
    }

    // Experience - mapear desde el formato del backend
    if (parsedData.experiences && Array.isArray(parsedData.experiences)) {
      const toDateOnly = (d?: string | null) => (d ? d.substring(0, 10) : undefined);
      
      formData.experience = {
        jobs: parsedData.experiences.map((exp: any) => ({
          company: exp.companyName || exp.company || '',
          position: exp.role || exp.position || '',
          startDate: toDateOnly(exp.startDate) || '',
          endDate: toDateOnly(exp.endDate),
          isCurrent: !exp.endDate
        }))
      };
    }

    console.log('✅ Datos mapeados correctamente:', formData);
    return formData;
  }
}
