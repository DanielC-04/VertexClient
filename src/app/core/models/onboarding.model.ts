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
  data: OnboardingData; // Objeto tipado del formulario
  isCompleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface OnboardingData {
  fullName: string;
  email: string;
  summary: string;
  skills: string[];
  experiences: WorkEntry[];
  educations: EducationEntry[];
}

export interface WorkEntry {
  company: string;
  role: string;
  dateRange: DateRange;
}

export interface EducationEntry {
  institution: string;
  degree: string;
  dateRange: DateRange;
}

export interface DateRange {
  start: string; // ISO 8601
  end?: string | null; // null si sigue activo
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
}

/**
 * Datos del perfil profesional (Paso 2)
 */
export interface ProfileData {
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
 * Maps to WorkEntry in backend
 */
export interface Job {
  company: string;
  position: string; // maps to 'role' in backend
  startDate: string; // ISO 8601 format
  endDate?: string; // null si es trabajo actual
  isCurrent: boolean;
}

/**
 * DTO para guardar el progreso del formulario
 * Enviar a POST /api/onboarding/save
 * IMPORTANTE: El backend espera Data como objeto, no como string serializado
 */
export interface SaveOnboardingDto {
  currentStep: number;
  data: OnboardingData; // Objeto tipado - el backend lo espera así
  isCompleted: boolean;
}

/**
 * DTO para resumir el progreso
 * Recibir desde GET /api/onboarding/resume
 * Envuelto en ApiResponse<OnboardingStatusDto>
 */
export interface OnboardingStatusDto {
  currentStep: number;
  data?: OnboardingData; // Objeto directo (EF Core lo serializa automáticamente)
  serializedData?: string; // Fallback por compatibilidad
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
