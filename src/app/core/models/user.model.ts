/**
 * Modelo de Usuario según backend .NET 9
 * Mapea con Identity User del sistema
 */
export interface User {
  id?: string;
  email: string;
  fullName: string;
}

/**
 * DTO de respuesta de autenticación del backend
 */
export interface AuthResponseDto {
  token: string;
  email: string;
  fullName: string;
  expiresAt: string;
}

/**
 * Respuesta envuelta en ApiResponse<T>
 */
export interface AuthResponse {
  success: boolean;
  message: string;
  data: AuthResponseDto;
  statusCode: number;
}

/**
 * Credenciales de login
 */
export interface LoginCredentials {
  email: string;
  password: string;
}

/**
 * Credenciales de registro
 */
export interface RegisterCredentials {
  email: string;
  password: string;
  confirmPassword: string;
  fullName: string;
}
