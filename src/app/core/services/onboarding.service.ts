// Angular Core
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

// Third-party Libraries
import { Observable } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';

// Core - Environment & Models
import { environment } from '../../../environments/environment';
import { SaveOnboardingDto, ResumeOnboardingDto, OnboardingFormData, OnboardingData } from '../models';
import { ApiEndpoints } from '../constants';

/**
 * Onboarding Service
 * Gestiona el formulario multi-paso con backend .NET 9
 * Endpoints: /api/onboarding/save, /api/onboarding/resume, /api/onboarding/complete
 */
@Injectable({
  providedIn: 'root'
})
export class OnboardingService {
  private http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  /**
   * Guardar progreso del formulario
   * POST /api/onboarding/save
   * Según Lógica de Sincronización del PDF
   * IMPORTANTE: El backend .NET espera Data como objeto OnboardingData
   */
  saveProgress(currentStep: number, formData: OnboardingFormData, isCompleted: boolean = false): Observable<any> {
    console.log('💾 Preparando para guardar - FormData recibido:', formData);
    console.log('🔍 Estructura del formData:', {
      hasPersonalInfo: !!formData.personalInfo,
      hasProfile: !!formData.profile,
      hasExperience: !!formData.experience,
      personalInfo: formData.personalInfo,
      profile: formData.profile,
      experience: formData.experience
    });
    
    // Validar que tengamos al menos personalInfo
    if (!formData.personalInfo) {
      console.warn('⚠️ personalInfo faltante');
    }
    
    // Mapear OnboardingFormData (frontend) a OnboardingData (backend)
    const backendData: OnboardingData = {
      fullName: formData.personalInfo?.fullName || '',
      email: formData.personalInfo?.email || '',
      summary: formData.profile?.summary || '',
      skills: formData.profile?.skills?.map(s => s.name) || [],
      experiences: formData.experience?.jobs?.map(job => ({
        company: job.company,
        role: job.position,
        dateRange: {
          start: job.startDate,
          end: job.endDate || null
        }
      })) || [],
      educations: []
    };
    
    console.log('📦 Datos transformados al formato del backend:', backendData);

    const dto: SaveOnboardingDto = {
      currentStep,
      data: backendData, // <-- Aquí enviamos el objeto tipado
      isCompleted // <-- Ahora es dinámico
    };
    
    console.log('📤 DTO completo a enviar al backend:', dto);
    console.log('🔍 DTO como JSON:', JSON.stringify(dto, null, 2));
    
    return this.http.post<any>(`${this.baseUrl}${ApiEndpoints.Onboarding.Save}`, dto).pipe(
      tap(response => console.log('✅ Respuesta del backend:', response)),
      catchError(error => {
        console.error('❌ Error detallado al guardar:', {
          status: error.status,
          statusText: error.statusText,
          message: error.error?.message || error.message,
          errors: error.error?.errors,
          errorDetail: error.error,
          fullError: error
        });
        throw error;
      })
    );
  }

  /**
   * Resumir/Recuperar progreso del formulario
   * GET /api/onboarding/resume
   * Criterio de Aceptación #1: Resiliencia F5
   */
  resumeProgress(): Observable<ResumeOnboardingDto> {
    return this.http.get<ResumeOnboardingDto>(`${this.baseUrl}${ApiEndpoints.Onboarding.Resume}`);
  }

  /**
   * Completar el proceso de onboarding
   * POST /api/onboarding/complete
   * Dispara notificación SignalR
   * Backend no requiere body, usa userId del token JWT
   */
  completeOnboarding(): Observable<any> {
    // Body vacío porque backend extrae userId del token JWT
    return this.http.post<any>(`${this.baseUrl}${ApiEndpoints.Onboarding.Complete}`, null);
  }
}
