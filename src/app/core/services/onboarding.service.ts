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
   * IMPORTANTE: El backend .NET espera serializedData como STRING JSON
   */
  saveProgress(currentStep: number, formData: OnboardingFormData): Observable<any> {
    console.log('💾 Preparando para guardar - FormData recibido:', formData);
    
    // El backend espera que le enviemos los datos en un formato específico
    // Necesitamos serializar todo el formData a JSON string
    const serializedData = JSON.stringify(formData);
    
    console.log('📦 SerializedData (string JSON):', serializedData);

    const dto: SaveOnboardingDto = {
      currentStep,
      serializedData, // <-- Aquí enviamos el STRING JSON
      isCompleted: false
    };
    
    console.log('📤 DTO completo a enviar al backend:', dto);
    return this.http.post<any>(`${this.API_URL}/save`, dto);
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
