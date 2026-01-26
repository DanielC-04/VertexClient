/**
 * API Endpoints Constants
 * Centraliza todas las rutas de API
 * Uso: `${environment.apiUrl}${ApiEndpoints.Onboarding.Save}`
 */

/**
 * Endpoints para Onboarding
 */
export const ApiEndpoints = {
  Onboarding: {
    Base: '/api/onboarding',
    Save: '/api/onboarding/save',
    Resume: '/api/onboarding/resume',
    Complete: '/api/onboarding/complete',
  },
  Auth: {
    Base: '/api/auth',
    Login: '/api/auth/login',
    Register: '/api/auth/register',
    RefreshToken: '/api/auth/refresh-token',
  },
} as const;

/**
 * Rutas del frontend
 */
export const AppRoutes = {
  Landing: '/',
  Login: '/login',
  Dashboard: '/dashboard',
  Onboarding: {
    Base: '/onboarding',
    PersonalInfo: '/onboarding/personal-info',
    Profile: '/onboarding/profile',
    Experience: '/onboarding/experience',
    Success: '/onboarding/success',
  },
} as const;

/**
 * Pasos del onboarding
 */
export const OnboardingSteps = {
  PersonalInfo: 1,
  Profile: 2,
  Experience: 3,
  Completed: 4,
} as const;

/**
 * Mensajes de auto-guardado
 */
export const AutoSaveMessages = {
  Saving: '💾 Guardando progreso...',
  Saved: '✅ Progreso guardado',
  Error: '❌ Error al guardar',
} as const;

/**
 * Niveles de habilidad
 */
export const SkillLevels = {
  Basic: 'Básico',
  Intermediate: 'Intermedio',
  Advanced: 'Avanzado',
  Expert: 'Experto',
} as const;

export const SkillLevelsArray = [
  SkillLevels.Basic,
  SkillLevels.Intermediate,
  SkillLevels.Advanced,
  SkillLevels.Expert,
] as const;

/**
 * Configuración de validación
 */
export const ValidationConfig = {
  Summary: {
    MinLength: 20,
    MaxLength: 500,
  },
  Skill: {
    NameMinLength: 2,
    NameMaxLength: 50,
  },
  Job: {
    CompanyMinLength: 2,
    CompanyMaxLength: 100,
    PositionMinLength: 2,
    PositionMaxLength: 100,
    DescriptionMaxLength: 500,
  },
  AutoSaveDebounce: 2000, // ms
} as const;

/**
 * Claves de LocalStorage
 */
export const StorageKeys = {
  JwtToken: 'jwt_token',
  UserData: 'user_data',
} as const;
