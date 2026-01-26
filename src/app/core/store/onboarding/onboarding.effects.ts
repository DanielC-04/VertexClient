// Angular Core
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';

// Third-party Libraries
import { Actions, createEffect, ofType, OnInitEffects } from '@ngrx/effects';
import { Action, Store } from '@ngrx/store';
import { of } from 'rxjs';
import { map, catchError, exhaustMap, tap, withLatestFrom, debounceTime, switchMap } from 'rxjs/operators';

// Core - Services
import { OnboardingService } from '../../services';

// Core - Models
import { OnboardingFormData, OnboardingData } from '../../models';

// Core - Store Actions & Selectors
import * as OnboardingActions from './onboarding.actions';
import * as OnboardingSelectors from './onboarding.selectors';
import * as AuthSelectors from '../auth/auth.selectors';

// Core - Constants
import { AppRoutes } from '../../constants';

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
          
          console.log('📥 === INIT SUCCESS - RECUPERANDO PROGRESO ===');
          console.log('   - URL actual:', currentUrl);
          console.log('   - Paso guardado (currentStep):', data.currentStep);
          console.log('   - Onboarding completado (isCompleted):', data.isCompleted);
          console.log('   - Tipo de isCompleted:', typeof data.isCompleted);
          console.log('   - Datos recuperados:', {
            hasPersonalInfo: !!data.formData.personalInfo,
            hasProfile: !!data.formData.profile,
            hasExperience: !!data.formData.experience
          });
          
          // FALLBACK: Si el backend no guardó isCompleted correctamente,
          // verificar si TODOS los datos están completos (personalInfo, profile, experience con jobs)
          const hasAllData = !!(
            data.formData.personalInfo && 
            data.formData.profile && 
            data.formData.profile.skills.length > 0 &&
            data.formData.experience && 
            data.formData.experience.jobs.length > 0
          );
          
          const isReallyCompleted = data.isCompleted === true || hasAllData;
          
          if (hasAllData && !data.isCompleted) {
            console.warn('⚠️ BACKEND NO GUARDÓ isCompleted CORRECTAMENTE');
            console.warn('   Todos los datos están presentes, forzando navegación a dashboard');
          }
          
          // IMPORTANTE: Verificar primero si está completado (mayor prioridad)
          // Si el onboarding ya está completado, SIEMPRE ir a /dashboard
          // EXCEPTO si ya está en el dashboard (para evitar loops)
          if (isReallyCompleted) {
            if (currentUrl === AppRoutes.Dashboard) {
              console.log('✅ Usuario ya está en dashboard con onboarding completado');
              return;
            }
            console.log('✅ Onboarding COMPLETADO → Navegando al dashboard...');
            setTimeout(() => {
              this.router.navigate([AppRoutes.Dashboard]);
            }, 300);
            return;
          }
          
          // Si está en onboarding, dashboard o success, NO redirigir
          // (esta validación solo aplica para onboarding incompleto)
          if (currentUrl.includes('/onboarding') || 
              currentUrl === AppRoutes.Dashboard || 
              currentUrl === AppRoutes.Onboarding.Success) {
            console.log('✋ Usuario en ruta válida, no redirigir');
            return;
          }

          // Si no está completado, navegar al paso guardado solo si estamos en login o landing
          if (currentUrl === AppRoutes.Login || currentUrl === AppRoutes.Landing || currentUrl === '/') {
            const step = data.currentStep;
            if (step >= 2 && step <= 3) {
              const target = step === 2 ? AppRoutes.Onboarding.Profile : AppRoutes.Onboarding.Experience;
              console.log(`➡️ Onboarding INCOMPLETO → Retomando en paso ${step}: ${target}`);
              setTimeout(() => {
                this.router.navigate([target]);
              }, 300);
            } else if (step === 1) {
              // Si el paso es 1, ir al perfil (primer paso real del onboarding)
              console.log('➡️ Paso 1 detectado → Iniciando en Profile');
              setTimeout(() => {
                this.router.navigate([AppRoutes.Onboarding.Profile]);
              }, 300);
            }
          } else {
            console.log('⏸️ No redirigir desde URL:', currentUrl);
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
            this.router.navigate([AppRoutes.Onboarding.Profile]);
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
        
        // SIEMPRE guardar con isCompleted=false, el backend solo acepta completar via /complete endpoint
        return this.onboardingService.saveProgress(currentStep, completeFormData, false).pipe(
          switchMap(() => {
            console.log('✅ Progreso guardado exitosamente en el backend');
            
            // Si el usuario quiere completar, llamar al endpoint /complete
            if (isCompleted) {
              console.log('🎯 Llamando a /api/onboarding/complete para finalizar...');
              return this.onboardingService.completeOnboarding().pipe(
                map(() => {
                  console.log('🎉 Onboarding completado exitosamente via endpoint /complete');
                  // Despachar la acción de completeSuccess para actualizar el estado
                  setTimeout(() => {
                    this.store.dispatch(OnboardingActions.completeOnboardingSuccess());
                  }, 500);
                  return OnboardingActions.saveProgressSuccess();
                }),
                catchError((completeError) => {
                  console.error('❌ Error al completar onboarding:', completeError);
                  
                  // Si el error es 400 y dice que el perfil ya existe, tratarlo como éxito
                  const errorMessage = completeError.error?.message || '';
                  const isProfileAlreadyExists = completeError.status === 400 && 
                    errorMessage.includes('Ya existe un perfil profesional');
                  
                  if (isProfileAlreadyExists) {
                    console.warn('⚠️ Perfil ya existe - Marcando como completado y navegando al dashboard');
                    // Marcar como completado en el store local
                    setTimeout(() => {
                      this.store.dispatch(OnboardingActions.completeOnboardingSuccess());
                    }, 500);
                    return of(OnboardingActions.saveProgressSuccess());
                  }
                  
                  console.error('📋 Detalles del error de /complete:', {
                    status: completeError.status,
                    statusText: completeError.statusText,
                    message: errorMessage,
                    errors: completeError.error?.errors,
                    fullError: completeError.error
                  });
                  return of(OnboardingActions.saveProgressFailure({
                    error: errorMessage || 'Error al completar onboarding'
                  }));
                })
              );
            }
            
            return of(OnboardingActions.saveProgressSuccess());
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
          console.log('✅ Onboarding completado. Redirigiendo al dashboard...');
          // Pequeño delay para asegurar que el estado se actualizó
          setTimeout(() => {
            this.router.navigate([AppRoutes.Dashboard]);
          }, 500);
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
