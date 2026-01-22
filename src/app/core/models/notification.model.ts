/**
 * Modelo de notificaciones real-time con SignalR
 * Según Sección 4 del documento PDF
 */

export enum NotificationType {
  SUCCESS = 'success',
  ERROR = 'error',
  WARNING = 'warning',
  INFO = 'info',
}

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: Date;
  userId?: string;
}

/**
 * Mensaje enviado por SignalR cuando se completa el onboarding
 */
export interface OnboardingCompletedMessage {
  userId: string;
  completedAt: Date;
  message: string;
}
