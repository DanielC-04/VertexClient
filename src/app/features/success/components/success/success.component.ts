import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { AppRoutes } from '../../../../core/constants';
import { NotificationService } from '../../../../core/services/notification.service';
import * as AuthActions from '../../../../core/store/auth/auth.actions';

/**
 * Success Component - Standalone (Angular 21)
 * Página mostrada después de completar el onboarding exitosamente
 */
@Component({
  selector: 'app-success',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="success-container">
      <div class="success-card">
        <div class="success-icon">✓</div>
        <h1>¡Felicitaciones!</h1>
        <p>Has completado el proceso de onboarding exitosamente</p>
        
        <div class="success-details">
          <p>Tu perfil profesional ha sido creado y guardado.</p>
          <p>Nuestro equipo revisará tu información y te contactará pronto.</p>
        </div>

        <!-- SignalR Status -->
        @if (notificationService.isConnected()) {
          <div class="notification-status">
            <span class="status-dot"></span>
            <span>Notificaciones en tiempo real activadas</span>
          </div>
        }

        <div class="actions">
          <button class="btn btn-primary" (click)="goToDashboard()">
            Ir al Dashboard
          </button>
          <button class="btn btn-outline" (click)="logout()">
            Cerrar Sesión
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .success-container {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      padding: 20px;
    }

    .success-card {
      background: white;
      border-radius: 16px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
      padding: 60px 40px;
      max-width: 550px;
      width: 100%;
      text-align: center;
    }

    .success-icon {
      width: 100px;
      height: 100px;
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      color: white;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 48px;
      margin: 0 auto 30px;
      animation: scaleIn 0.5s ease-out;
    }

    @keyframes scaleIn {
      from {
        transform: scale(0);
      }
      to {
        transform: scale(1);
      }
    }

    h1 {
      color: #333;
      margin: 0 0 15px 0;
      font-size: 36px;
    }

    p {
      color: #666;
      font-size: 16px;
      margin: 0 0 30px 0;
    }

    .success-details {
      background: #f9fafb;
      padding: 20px;
      border-radius: 8px;
      margin-bottom: 30px;
    }

    .success-details p {
      margin: 10px 0;
      font-size: 14px;
    }

    .notification-status {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      margin-bottom: 30px;
      color: #10b981;
      font-size: 14px;
    }

    .status-dot {
      width: 8px;
      height: 8px;
      background: #10b981;
      border-radius: 50%;
      animation: pulse 2s infinite;
    }

    @keyframes pulse {
      0%, 100% {
        opacity: 1;
      }
      50% {
        opacity: 0.3;
      }
    }

    .actions {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .btn {
      padding: 14px 28px;
      border: none;
      border-radius: 8px;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.3s ease;
      width: 100%;
    }

    .btn-primary {
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      color: white;
    }

    .btn-primary:hover {
      transform: translateY(-2px);
      box-shadow: 0 5px 20px rgba(16, 185, 129, 0.4);
    }

    .btn-outline {
      background: white;
      color: #10b981;
      border: 2px solid #10b981;
    }

    .btn-outline:hover {
      background: #f0fdf4;
    }
  `]
})
export class SuccessComponent implements OnInit {
  private router = inject(Router);
  private store = inject(Store);
  public notificationService = inject(NotificationService);

  ngOnInit(): void {
    // Verificar que SignalR esté conectado
    if (!this.notificationService.isConnected()) {
      this.notificationService.startConnection();
    }
  }

  goToDashboard(): void {
    this.router.navigate([AppRoutes.Dashboard]);
  }

  logout(): void {
    this.store.dispatch(AuthActions.logout());
    this.notificationService.stopConnection();
  }
}
