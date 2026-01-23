import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SaveOnboardingDto, ResumeOnboardingDto, OnboardingFormData, OnboardingData } from '../models';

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
  private readonly API_URL = `${environment.apiUrl}/api/onboarding`;

  /**
   * Guardar progreso del formulario
   * POST /api/onboarding/save
   * Según Lógica de Sincronización del PDF
   * IMPORTANTE: Mapea OnboardingFormData a OnboardingDataDto del backend
   */
  saveProgress(currentStep: number, formData: OnboardingFormData): Observable<any> {
    // Mapear estructura del frontend al formato del backend
    const backendData = this.mapToBackendFormat(formData);

    const dto: SaveOnboardingDto = {
      currentStep,
      data: backendData,
      isCompleted: false
    };
    
    console.log('📤 Enviando al backend:', dto);
    return this.http.post<any>(`${this.API_URL}/save`, dto);
  }

  /**
   * Mapear OnboardingFormData (frontend) a OnboardingDataDto (backend)
   */
  private mapToBackendFormat(formData: OnboardingFormData): OnboardingData {
    const fullName = formData.personalInfo?.fullName || '';
    const summary = formData.profile?.summary || '';
    const email = formData.personalInfo?.email || '';

    const skills = (formData.profile?.skills || []).map((s) => s.name);

    const experiences = (formData.experience?.jobs || []).map((job) => ({
      company: job.company,
      role: job.position,
      dateRange: {
        start: job.startDate,
        end: job.endDate ?? null
      }
    }));

    // Educations no se captura en el wizard actual
    const educations: OnboardingData['educations'] = [];

    return {
      fullName,
      email,
      summary,
      skills,
      experiences,
      educations
    };
  }

  /**
   * Resumir/Recuperar progreso del formulario
   * GET /api/onboarding/resume
   * Criterio de Aceptación #1: Resiliencia F5
   */
  resumeProgress(): Observable<ResumeOnboardingDto> {
    return this.http.get<ResumeOnboardingDto>(`${this.API_URL}/resume`);
  }

  /**
   * Completar el proceso de onboarding
   * POST /api/onboarding/complete
   * Dispara notificación SignalR
   * Backend no requiere body, usa userId del token JWT
   */
  completeOnboarding(): Observable<any> {
    // Body vacío porque backend extrae userId del token JWT
    return this.http.post<any>(`${this.API_URL}/complete`, null);
  }
}
