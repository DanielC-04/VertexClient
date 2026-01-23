import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/**
 * Validadores personalizados para formularios de Vertex
 * 
 * Incluye validaciones para:
 * - Límites de caracteres específicos
 * - Detección de emojis
 * - Caracteres especiales no permitidos
 * - Fechas futuras
 * - Patrones de texto seguro
 */

/**
 * Validador: No permite emojis ni caracteres especiales Unicode
 * Rechaza: emojis, símbolos matemáticos, flechas, etc.
 */
export function noEmojiValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;
    
    // Patrón que detecta emojis y símbolos Unicode especiales
    const emojiPattern = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F1E0}-\u{1F1FF}]/u;
    
    if (emojiPattern.test(control.value)) {
      return { containsEmoji: true };
    }
    
    return null;
  };
}

/**
 * Validador: Solo permite letras, números, espacios y puntuación básica
 * Útil para nombres de empresas, puestos, etc.
 */
export function safeTextValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;
    
    // Permite: letras (incluye acentos), números, espacios, punto, coma, guion, apóstrofe
    const safePattern = /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ0-9\s.,\-'()&]+$/;
    
    if (!safePattern.test(control.value)) {
      return { unsafeCharacters: true };
    }
    
    return null;
  };
}

/**
 * Validador: Longitud máxima personalizada con mensaje específico
 */
export function maxLengthWithMessage(maxLength: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;
    
    const length = control.value.toString().length;
    
    if (length > maxLength) {
      return { 
        maxlength: { 
          requiredLength: maxLength, 
          actualLength: length 
        } 
      };
    }
    
    return null;
  };
}

/**
 * Validador: Longitud mínima personalizada con mensaje específico
 */
export function minLengthWithMessage(minLength: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;
    
    const length = control.value.toString().trim().length;
    
    if (length > 0 && length < minLength) {
      return { 
        minlength: { 
          requiredLength: minLength, 
          actualLength: length 
        } 
      };
    }
    
    return null;
  };
}

/**
 * Validador: Fecha no puede ser futura
 */
export function dateNotFutureValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;
    
    const inputDate = new Date(control.value);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (inputDate > today) {
      return { futureDate: true };
    }
    
    return null;
  };
}

/**
 * Validador: No permite solo espacios en blanco
 */
export function noWhitespaceValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;
    
    const isWhitespace = (control.value || '').trim().length === 0;
    
    if (isWhitespace) {
      return { whitespace: true };
    }
    
    return null;
  };
}

/**
 * Validador: Email con patrón más estricto
 */
export function strictEmailValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;
    
    // Patrón estricto de email
    const emailPattern = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,6}$/;
    
    if (!emailPattern.test(control.value)) {
      return { invalidEmail: true };
    }
    
    return null;
  };
}

/**
 * Validador: Rango numérico personalizado
 */
export function numberRangeValidator(min: number, max: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value && control.value !== 0) return null;
    
    const value = Number(control.value);
    
    if (isNaN(value)) {
      return { notANumber: true };
    }
    
    if (value < min || value > max) {
      return { 
        outOfRange: { 
          min, 
          max, 
          actual: value 
        } 
      };
    }
    
    return null;
  };
}

/**
 * Validador: Solo letras (con acentos y ñ)
 */
export function lettersOnlyValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;
    
    const lettersPattern = /^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$/;
    
    if (!lettersPattern.test(control.value)) {
      return { notLetters: true };
    }
    
    return null;
  };
}

/**
 * Validador: No permite números consecutivos repetidos (spam)
 */
export function noRepeatedNumbersValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;
    
    // Detecta 3 o más números consecutivos iguales (ej: 111, 0000)
    const repeatedPattern = /(\d)\1{2,}/;
    
    if (repeatedPattern.test(control.value)) {
      return { repeatedNumbers: true };
    }
    
    return null;
  };
}

/**
 * Validador: Nombre completo (mínimo 2 palabras)
 */
export function fullNameValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;
    
    const trimmed = control.value.trim();
    const words = trimmed.split(/\s+/).filter((word: string) => word.length > 0);
    
    if (words.length < 2) {
      return { incompleteFullName: true };
    }
    
    return null;
  };
}

/**
 * Validador: Contraseña fuerte
 * Requiere: 
 * - Al menos 8 caracteres
 * - Al menos una mayúscula
 * - Al menos una minúscula
 * - Al menos un número
 * - Al menos un carácter especial
 */
export function strongPasswordValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    if (!control.value) return null;
    
    const value = control.value;
    const errors: ValidationErrors = {};
    
    // Verificar longitud mínima
    if (value.length < 8) {
      errors['minLength'] = true;
    }
    
    // Verificar mayúscula
    if (!/[A-Z]/.test(value)) {
      errors['noUppercase'] = true;
    }
    
    // Verificar minúscula
    if (!/[a-z]/.test(value)) {
      errors['noLowercase'] = true;
    }
    
    // Verificar número
    if (!/[0-9]/.test(value)) {
      errors['noNumber'] = true;
    }
    
    // Verificar carácter especial
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(value)) {
      errors['noSpecialChar'] = true;
    }
    
    return Object.keys(errors).length > 0 ? errors : null;
  };
}
