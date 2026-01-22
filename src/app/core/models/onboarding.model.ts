/**
 * Modelo de Onboarding Process según backend .NET 9
 * Mapea con la tabla OnboardingProcesses y la entidad Vertex.Domain
 */

/**
 * Representa el proceso de onboarding completo en la BD
 */
export interface OnboardingProcess {
  id: string; // GUID
  userId: string;
  currentStep: number;
  serializedData: string; // JSON string del formulario
  isCompleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Estado del formulario deserializado
 * Mapea con el campo SerializedData cuando se parsea
 */
export interface OnboardingFormData {
  // Paso 1: Información Personal (Login ya crea el usuario)
  personalInfo?: PersonalInfo;
  
  // Paso 2: Perfil Profesional (Habilidades)
  profile?: ProfileData;
  
  // Paso 3: Experiencia Laboral
  experience?: ExperienceData;
}

/**
 * Información personal (Paso 1)
 */
export interface PersonalInfo {
  fullName: string;
  email: string;
  phone?: string;
  location?: string;
}

/**
 * Datos del perfil profesional (Paso 2)
 */
export interface ProfileData {
  title: string;
  summary: string;
  skills: Skill[];
}

/**
 * Habilidad individual (FormArray en Paso 2)
 */
export interface Skill {
  name: string;
  level: 'Básico' | 'Intermedio' | 'Avanzado' | 'Experto';
  yearsOfExperience: number;
}

/**
 * Datos de experiencia laboral (Paso 3)
 */
export interface ExperienceData {
  jobs: Job[];
}

/**
 * Empleo individual (FormArray en Paso 3)
 */
export interface Job {
  company: string;
  position: string;
  startDate: string; // ISO 8601 format
  endDate?: string; // null si es trabajo actual
  isCurrent: boolean;
  description: string;
  achievements?: string[];
}

/**
 * DTO para guardar el progreso del formulario
 * Enviar a POST /api/onboarding/save
 * IMPORTANTE: serializedData debe ser JSON stringificado
 */
export interface SaveOnboardingDto {
  currentStep: number;
  serializedData: string; // JSON stringificado del formData
  isCompleted: boolean;
}

/**
 * DTO para resumir el progreso
 * Recibir desde GET /api/onboarding/resume
 * Envuelto en ApiResponse<OnboardingStatusDto>
 */
export interface OnboardingStatusDto {
  currentStep: number;
  serializedData: string; // JSON stringificado
  isCompleted: boolean;
  updatedAt: string;
}

export interface ResumeOnboardingDto {
  success: boolean;
  message: string;
  data: OnboardingStatusDto;
  statusCode: number;
}

/**
 * Datos de onboarding procesados (deserializados)
 * Usado internamente en NgRx Store
 */
export interface ProcessedOnboardingData {
  currentStep: number;
  formData: OnboardingFormData;
  isCompleted: boolean;
  lastUpdated?: Date;
}
