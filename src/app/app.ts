import { Component, signal, inject, OnInit } from '@angular/core';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { Store } from '@ngrx/store';
import { filter } from 'rxjs/operators';
import { NotificationService } from './core/services/notification.service';
import * as OnboardingActions from './core/store/onboarding/onboarding.actions';
import * as AuthSelectors from './core/store/auth/auth.selectors';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {
  protected readonly title = signal('VertexApp');
  private store = inject(Store);
  private router = inject(Router);
  private notificationService = inject(NotificationService);

  ngOnInit(): void {
    // Verificar si el usuario ya está autenticado al cargar la app
    this.store.select(AuthSelectors.selectIsAuthenticated).subscribe(isAuthenticated => {
      if (isAuthenticated) {
        console.log('✅ Usuario autenticado detectado al iniciar app');
        
        // Iniciar conexión SignalR
        this.notificationService.startConnection();
        
        // Solo inicializar onboarding si NO estamos en el landing o login
        const currentUrl = this.router.url;
        if (currentUrl !== '/' && currentUrl !== '/login') {
          console.log('📍 No estamos en landing/login, iniciando onboarding...');
          this.store.dispatch(OnboardingActions.initOnboarding());
        } else {
          console.log('🏠 Estamos en landing/login, esperando navegación del usuario');
        }
      }
    });

    // Escuchar cambios de ruta para iniciar onboarding cuando sea necesario
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: NavigationEnd) => {
      // Verificar autenticación actual desde el store (no desde localStorage)
      this.store.select(AuthSelectors.selectIsAuthenticated).pipe(
        // take(1) para evitar múltiples suscripciones
      ).subscribe(isAuthenticated => {
        // Si está autenticado y navega a una ruta protegida, iniciar onboarding
        if (isAuthenticated && 
            (event.url.includes('/onboarding') || event.url.includes('/dashboard') || event.url.includes('/success'))) {
          console.log('🔄 Navegación a ruta protegida detectada, verificando onboarding...');
          this.store.dispatch(OnboardingActions.initOnboarding());
        }
      }).unsubscribe();
    });
  }
}
