/**
 * Mensajes de validación centralizados para formularios
 * 
 * Proporciona mensajes específicos y amigables para cada tipo de error
 */

export const ValidationMessages = {
  // Errores generales
  required: 'Este campo es obligatorio',
  whitespace: 'No puede contener solo espacios en blanco',
  
  // Longitud
  minlength: (params: { requiredLength: number; actualLength: number }) =>
    `Debe tener al menos ${params.requiredLength} caracteres (actual: ${params.actualLength})`,
  maxlength: (params: { requiredLength: number; actualLength: number }) =>
    `No puede exceder ${params.requiredLength} caracteres (actual: ${params.actualLength})`,
  
  // Formato
  containsEmoji: 'No se permiten emojis en este campo',
  unsafeCharacters: 'Contiene caracteres no permitidos. Solo letras, números y puntuación básica',
  notLetters: 'Solo se permiten letras',
  notANumber: 'Debe ser un número válido',
  invalidEmail: 'Formato de email inválido',
  
  // Rangos numéricos
  min: (params: { min: number; actual: number }) =>
    `El valor mínimo es ${params.min} (actual: ${params.actual})`,
  max: (params: { max: number; actual: number }) =>
    `El valor máximo es ${params.max} (actual: ${params.actual})`,
  outOfRange: (params: { min: number; max: number; actual: number }) =>
    `Debe estar entre ${params.min} y ${params.max} (actual: ${params.actual})`,
  
  // Fechas
  futureDate: 'La fecha no puede ser futura',
  
  // Nombres y texto
  incompleteFullName: 'Debe incluir al menos nombre y apellido',
  repeatedNumbers: 'No se permiten números repetidos consecutivamente',
  
  // Contraseña
  weakPassword: 'La contraseña no cumple con los requisitos de seguridad',
  noUppercase: 'Debe contener al menos una letra mayúscula',
  noLowercase: 'Debe contener al menos una letra minúscula',
  noNumber: 'Debe contener al menos un número',
  noSpecialChar: 'Debe contener al menos un carácter especial (!@#$%^&*)',
  passwordTooShort: 'La contraseña debe tener al menos 8 caracteres',
  
  // Específicos de Vertex
  profile: {
    summaryRequired: 'El resumen profesional es obligatorio',
    summaryMinLength: 'El resumen debe tener al menos 20 caracteres para describir tu perfil',
    summaryMaxLength: 'El resumen no puede exceder 500 caracteres',
    skillNameRequired: 'El nombre de la habilidad es obligatorio',
    skillNameMinLength: 'El nombre de la habilidad debe tener al menos 2 caracteres',
    skillLevelRequired: 'Debes seleccionar un nivel de experiencia',
    yearsRequired: 'Los años de experiencia son obligatorios',
    yearsInvalid: 'Los años de experiencia deben estar entre 0 y 50',
    atLeastOneSkill: 'Debes agregar al menos una habilidad'
  },
  
  experience: {
    companyRequired: 'El nombre de la empresa es obligatorio',
    companyMinLength: 'El nombre de la empresa debe tener al menos 2 caracteres',
    positionRequired: 'El puesto es obligatorio',
    positionMinLength: 'El puesto debe tener al menos 2 caracteres',
    startDateRequired: 'La fecha de inicio es obligatoria',
    endDateRequired: 'La fecha de fin es obligatoria (o marca como trabajo actual)',
    atLeastOneJob: 'Debes agregar al menos un empleo'
  }
};

/**
 * Helper para obtener el mensaje de error de un control
 */
export function getValidationMessage(
  controlErrors: any,
  fieldName: string = 'campo'
): string {
  if (!controlErrors) return '';
  
  // Obtener el primer error
  const errorKey = Object.keys(controlErrors)[0];
  const errorValue = controlErrors[errorKey];
  
  // Buscar mensaje específico
  if (typeof ValidationMessages[errorKey as keyof typeof ValidationMessages] === 'function') {
    return (ValidationMessages[errorKey as keyof typeof ValidationMessages] as Function)(errorValue);
  }
  
  if (typeof ValidationMessages[errorKey as keyof typeof ValidationMessages] === 'string') {
    return ValidationMessages[errorKey as keyof typeof ValidationMessages] as string;
  }
  
  // Fallback genérico
  return `El ${fieldName} tiene un error de validación`;
}

/**
 * Helper específico para skills
 */
export function getSkillFieldError(
  control: any,
  fieldName: 'name' | 'level' | 'yearsOfExperience'
): string {
  if (!control || !control.errors) return '';
  
  const errors = control.errors;
  
  // Mapeo específico para cada campo de skill
  if (fieldName === 'name') {
    if (errors['required']) return ValidationMessages.profile.skillNameRequired;
    if (errors['minlength']) return ValidationMessages.profile.skillNameMinLength;
    if (errors['containsEmoji']) return ValidationMessages.containsEmoji;
    if (errors['unsafeCharacters']) return ValidationMessages.unsafeCharacters;
  }
  
  if (fieldName === 'level') {
    if (errors['required']) return ValidationMessages.profile.skillLevelRequired;
  }
  
  if (fieldName === 'yearsOfExperience') {
    if (errors['required']) return ValidationMessages.profile.yearsRequired;
    if (errors['min'] || errors['max'] || errors['outOfRange']) {
      return ValidationMessages.profile.yearsInvalid;
    }
  }
  
  return getValidationMessage(errors, fieldName);
}

/**
 * Helper específico para jobs
 */
export function getJobFieldError(
  control: any,
  fieldName: 'company' | 'position' | 'startDate' | 'endDate'
): string {
  if (!control || !control.errors) return '';
  
  const errors = control.errors;
  
  if (fieldName === 'company') {
    if (errors['required']) return ValidationMessages.experience.companyRequired;
    if (errors['minlength']) return ValidationMessages.experience.companyMinLength;
    if (errors['containsEmoji']) return ValidationMessages.containsEmoji;
    if (errors['unsafeCharacters']) return ValidationMessages.unsafeCharacters;
  }
  
  if (fieldName === 'position') {
    if (errors['required']) return ValidationMessages.experience.positionRequired;
    if (errors['minlength']) return ValidationMessages.experience.positionMinLength;
    if (errors['containsEmoji']) return ValidationMessages.containsEmoji;
    if (errors['unsafeCharacters']) return ValidationMessages.unsafeCharacters;
  }
  
  if (fieldName === 'startDate') {
    if (errors['required']) return ValidationMessages.experience.startDateRequired;
    if (errors['futureDate']) return ValidationMessages.futureDate;
  }
  
  if (fieldName === 'endDate') {
    if (errors['required']) return ValidationMessages.experience.endDateRequired;
    if (errors['futureDate']) return ValidationMessages.futureDate;
  }
  
  return getValidationMessage(errors, fieldName);
}
