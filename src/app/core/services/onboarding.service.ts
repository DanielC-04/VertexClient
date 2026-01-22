import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SaveOnboardingDto, ResumeOnboardingDto, OnboardingFormData } from '../models';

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
      serializedData: JSON.stringify(backendData),
      isCompleted: false
    };
    
    console.log('📤 Enviando al backend:', dto);
    return this.http.post<any>(`${this.API_URL}/save`, dto);
  }

  /**
   * Mapear OnboardingFormData (frontend) a OnboardingDataDto (backend)
   */
  private mapToBackendFormat(formData: OnboardingFormData): any {
    const mapped: any = {};

    // Mapear personalInfo desde profile
    if (formData.profile) {
      mapped.personalInfo = {
        fullName: formData.profile.title || '',
        summary: formData.profile.summary || '',
        email: formData.personalInfo?.email || '',
        phone: formData.personalInfo?.phone || ''
      };

      // Mapear skills
      mapped.skills = (formData.profile.skills || []).map(skill => ({
        skillName: skill.name,
        level: skill.level
      }));
    }

    // Mapear experiences desde experience.jobs
    if (formData.experience?.jobs) {
      mapped.experiences = formData.experience.jobs.map(job => ({
        companyName: job.company,
        role: job.position,
        startDate: job.startDate,
        endDate: job.endDate || null,
        description: job.description
      }));
    }

    // Educations vacío por ahora (no está en el wizard)
    mapped.educations = [];

    return mapped;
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
