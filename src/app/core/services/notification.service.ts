import { Injectable, inject, signal } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { NzMessageService } from 'ng-zorro-antd/message';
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
  private message = inject(NzMessageService);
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
      console.log('📡 Estado de conexión:', this.hubConnection.state);
      console.log('🎧 Listeners registrados: OnboardingProgress, OnboardingCompleted');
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

    console.log('🔧 Registrando event handlers de SignalR...');

    // Escuchar mensaje "OnboardingProgress" (actualiza progreso en tiempo real)
    this.hubConnection.on('OnboardingProgress', (data: any) => {
      console.log('📊 ===== SEÑAL OnboardingProgress RECIBIDA =====');
      console.log('   - Data completo:', JSON.stringify(data, null, 2));
      console.log('   - currentStep:', data.currentStep);
      console.log('   - isCompleted:', data.isCompleted);
      console.log('   - message:', data.message);
      
      // Si es el paso 3, mostrar felicitaciones (el backend no envía OnboardingCompleted)
      if (data.currentStep === 3) {
        console.log('🎉 Paso 3 completado - mostrando felicitaciones');
        const completedNotification: Notification = {
          id: crypto.randomUUID(),
          type: NotificationType.SUCCESS,
          title: '¡Felicitaciones!',
          message: '¡Has completado el proceso de onboarding exitosamente!',
          timestamp: new Date(),
          userId: data.userId || ''
        };
        
        console.log('💬 Mostrando notificación de felicitaciones:', completedNotification);
        this.notifications.update(list => [...list, completedNotification]);
        
        this.message.success(`${completedNotification.title} - ${completedNotification.message}`, {
          nzDuration: 5000
        });
        console.log('✅ Toast de felicitaciones mostrado');
        return;
      }
      
      // Crear notificación informativa para progreso normal (pasos 1 y 2)
      const notification: Notification = {
        id: crypto.randomUUID(),
        type: NotificationType.INFO,
        title: 'Progreso Guardado',
        message: data.message || `Paso ${data.currentStep} guardado`,
        timestamp: new Date(),
        userId: ''
      };
      
      console.log('💬 Mostrando notificación:', notification);
      this.notifications.update(list => [...list, notification]);
      
      // Mostrar toast informativo
      this.message.info(notification.message);
      console.log('✅ Toast informativo mostrado');
    });

    // Escuchar mensaje "OnboardingCompleted"
    this.hubConnection.on('OnboardingCompleted', (message: OnboardingCompletedMessage) => {
      console.log('🎉 ===== SEÑAL OnboardingCompleted RECIBIDA =====');
      console.log('   - Message completo:', JSON.stringify(message, null, 2));
      
      // Crear notificación
      const notification: Notification = {
        id: crypto.randomUUID(),
        type: NotificationType.SUCCESS,
        title: '¡Felicitaciones!',
        message: message.message || '¡Has completado el proceso de onboarding exitosamente!',
        timestamp: new Date(),
        userId: message.userId
      };

      console.log('💬 Mostrando notificación de felicitaciones:', notification);
      // Agregar a la lista de notificaciones (inmutable)
      this.notifications.update(current => [...current, notification]);

      // Mostrar toast de éxito con duración extendida (solo una vez)
      this.message.success(`${notification.title} - ${notification.message}`, {
        nzDuration: 5000 // 5 segundos
      });
      console.log('✅ Toast de felicitaciones mostrado');
    });

    // Escuchar eventos de reconexión
    this.hubConnection.onreconnecting(() => {
      console.warn('⚠️ SignalR reconectando...');
      this.isConnected.set(false);
      this.message.loading('Reconectando notificaciones...', { nzDuration: 0 });
    });

    this.hubConnection.onreconnected(() => {
      console.log('✅ SignalR reconectado');
      this.isConnected.set(true);
      this.message.remove();
      this.message.success('Notificaciones reconectadas');
    });

    this.hubConnection.onclose(() => {
      console.warn('🔌 SignalR desconectado');
      this.isConnected.set(false);
      this.message.warning('Notificaciones desconectadas');
    });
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
