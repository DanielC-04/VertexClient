import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { AppRoutes } from '../../../../core/constants';
import * as OnboardingSelectors from '../../../../core/store/onboarding/onboarding.selectors';
import * as AuthSelectors from '../../../../core/store/auth/auth.selectors';
import * as AuthActions from '../../../../core/store/auth/auth.actions';
import { OnboardingFormData, User } from '../../../../core/models';
import { NotificationService } from '../../../../core/services/notification.service';

/**
 * Dashboard Component - Standalone (Angular 21)
 * Muestra el resumen completo del perfil del usuario después de completar el onboarding
 */
@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
  private router = inject(Router);
  private store = inject(Store);
  public notificationService = inject(NotificationService);

  // Datos del usuario y formulario
  user$ = this.store.select(AuthSelectors.selectUser);
  formData$ = this.store.select(OnboardingSelectors.selectFormData);
  isCompleted$ = this.store.select(OnboardingSelectors.selectIsCompleted);

  user: User | null = null;
  formData: OnboardingFormData = {};

  ngOnInit(): void {
    // Suscribirse a los datos del usuario
    this.user$.subscribe(user => {
      this.user = user;
    });

    // Suscribirse a los datos del formulario
    this.formData$.subscribe(data => {
      this.formData = data;
      console.log('📋 Datos del formulario en dashboard:', this.formData);
    });

    // NOTA: No verificamos isCompleted aquí porque:
    // 1. El authGuard ya protege esta ruta
    // 2. El efecto initSuccess$ redirige si no está completo
    // 3. Verificar aquí crea loops de redirección
  }

  /**
   * Editar perfil - volver al onboarding
   */
  editProfile(): void {
    this.router.navigate([AppRoutes.Onboarding.Profile]);
  }

  /**
   * Editar experiencia - ir al step 3
   */
  editExperience(): void {
    this.router.navigate([AppRoutes.Onboarding.Experience]);
  }

  /**
   * Cerrar sesión
   */
  logout(): void {
    this.store.dispatch(AuthActions.logout());
    this.notificationService.stopConnection();
  }

  /**
   * Obtener iniciales del nombre para el avatar
   */
  getInitials(fullName: string | undefined): string {
    if (!fullName) return '?';
    const names = fullName.split(' ');
    if (names.length >= 2) {
      return names[0][0] + names[1][0];
    }
    return names[0][0];
  }
}
