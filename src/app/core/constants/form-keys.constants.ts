/**
 * Form Keys Constants
 * Centraliza todos los nombres de controles de formularios
 * Previene errores de tipeo y facilita refactorización
 */

/**
 * Claves de formulario para Personal Info (Paso 1)
 */
export const PersonalInfoFormKeys = {
  FullName: 'fullName',
  Email: 'email',
} as const;

/**
 * Claves de formulario para Profile (Paso 2)
 */
export const ProfileFormKeys = {
  Summary: 'summary',
  Skills: 'skills',
} as const;

/**
 * Claves de formulario para Skills (dentro de Profile)
 */
export const SkillFormKeys = {
  Name: 'name',
  Level: 'level',
} as const;

/**
 * Claves de formulario para Experience (Paso 3)
 */
export const ExperienceFormKeys = {
  Jobs: 'jobs',
} as const;

/**
 * Claves de formulario para Jobs (dentro de Experience)
 */
export const JobFormKeys = {
  Company: 'company',
  Position: 'position',
  StartDate: 'startDate',
  EndDate: 'endDate',
  IsCurrent: 'isCurrent',
} as const;

/**
 * Tipos derivados para type safety
 */
export type PersonalInfoFormKey = typeof PersonalInfoFormKeys[keyof typeof PersonalInfoFormKeys];
export type ProfileFormKey = typeof ProfileFormKeys[keyof typeof ProfileFormKeys];
export type SkillFormKey = typeof SkillFormKeys[keyof typeof SkillFormKeys];
export type ExperienceFormKey = typeof ExperienceFormKeys[keyof typeof ExperienceFormKeys];
export type JobFormKey = typeof JobFormKeys[keyof typeof JobFormKeys];
