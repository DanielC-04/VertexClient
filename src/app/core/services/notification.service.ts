import { Injectable, inject, signal } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { environment } from '../../../environments/environment';
import { Notification, NotificationType, OnboardingCompletedMessage } from '../models';
import { AuthService } from './auth.service';

/**
 * Notification Service con SignalR
 * Según PDF: Sección 4 (Notificaciones Real-Time)
 * 
 * Funcionalidades:
 * - Conexión a SignalR Hub del backend
 * - Escucha mensaje "OnboardingCompleted"
 * - Gestiona notificaciones con Angular Signals
 */
@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private authService = inject(AuthService);
  private hubConnection: signalR.HubConnection | null = null;

  // Signals para reactividad (Angular 21)
  public notifications = signal<Notification[]>([]);
  public isConnected = signal<boolean>(false);

  /**
   * Iniciar conexión a SignalR Hub
   */
  async startConnection(): Promise<void> {
    const token = this.authService.getToken();
    
    if (!token) {
      console.warn('⚠️ No hay token JWT. No se puede conectar a SignalR.');
      return;
    }

    // Prevenir múltiples conexiones: verificar si ya está conectado o conectando
    if (this.hubConnection) {
      const state = this.hubConnection.state;
      if (state === signalR.HubConnectionState.Connected) {
        console.log('ℹ️ SignalR ya está conectado. Omitiendo nueva conexión.');
        return;
      }
      if (state === signalR.HubConnectionState.Connecting) {
        console.log('ℹ️ SignalR está conectando. Omitiendo nueva conexión.');
        return;
      }
    }

    try {
      // Configurar conexión
      this.hubConnection = new signalR.HubConnectionBuilder()
        .withUrl(`${environment.apiUrl}/hubs/notifications`, {
          accessTokenFactory: () => token
        })
        .withAutomaticReconnect()
        .configureLogging(signalR.LogLevel.Information)
        .build();

      // Registrar handlers de eventos
      this.registerEventHandlers();

      // Iniciar conexión
      await this.hubConnection.start();
      this.isConnected.set(true);
      console.log('✅ SignalR conectado exitosamente');
    } catch (error) {
      console.error('❌ Error conectando a SignalR:', error);
      this.isConnected.set(false);
    }
  }

  /**
   * Registrar handlers para mensajes del backend
   */
  private registerEventHandlers(): void {
    if (!this.hubConnection) return;

    // Escuchar mensaje "OnboardingProgress" (actualiza progreso en tiempo real)
    this.hubConnection.on('OnboardingProgress', (data: any) => {
      console.log('📊 Progreso de onboarding recibido:', data);
      
      // Opcional: Crear notificación informativa
      const notification: Notification = {
        id: crypto.randomUUID(),
        type: NotificationType.INFO,
        title: 'Progreso Guardado',
        message: data.message || `Paso ${data.currentStep} guardado`,
        timestamp: new Date(),
        userId: ''
      };
      
      this.notifications.update(list => [...list, notification]);
    });

    // Escuchar mensaje "OnboardingCompleted"
    this.hubConnection.on('OnboardingCompleted', (message: OnboardingCompletedMessage) => {
      console.log('🎉 Onboarding completado (SignalR):', message);
      
      // Crear notificación
      const notification: Notification = {
        id: crypto.randomUUID(),
        type: NotificationType.SUCCESS,
        title: '¡Felicitaciones!',
        message: message.message || '¡Has completado el proceso de onboarding exitosamente!',
        timestamp: new Date(),
        userId: message.userId
      };

      // Agregar a la lista de notificaciones (inmutable)
      this.notifications.update(current => [...current, notification]);

      // Mostrar alerta (temporal - se puede reemplazar con Toast library)
      this.showAlert(notification);
    });

    // Escuchar eventos de reconexión
    this.hubConnection.onreconnecting(() => {
      console.warn('⚠️ SignalR reconectando...');
      this.isConnected.set(false);
    });

    this.hubConnection.onreconnected(() => {
      console.log('✅ SignalR reconectado');
      this.isConnected.set(true);
    });

    this.hubConnection.onclose(() => {
      console.warn('🔌 SignalR desconectado');
      this.isConnected.set(false);
    });
  }

  /**
   * Mostrar alerta (placeholder - usar Toast library en producción)
   */
  private showAlert(notification: Notification): void {
    alert(`${notification.title}\n\n${notification.message}`);
  }

  /**
   * Detener conexión a SignalR
   */
  async stopConnection(): Promise<void> {
    if (this.hubConnection) {
      await this.hubConnection.stop();
      this.isConnected.set(false);
      console.log('👋 SignalR desconectado');
    }
  }

  /**
   * Limpiar notificación por ID
   */
  dismissNotification(id: string): void {
    this.notifications.update(current => 
      current.filter(n => n.id !== id)
    );
  }

  /**
   * Limpiar todas las notificaciones
   */
  clearAllNotifications(): void {
    this.notifications.set([]);
  }
}
