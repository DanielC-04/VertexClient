import { Routes } from '@angular/router';
import { authGuard, stepGuard } from './core/guards';

/**
 * Application Routes - Angular 21
 * Con Guards funcionales para protección de rutas
 */
export const routes: Routes = [
  // Landing Page (Home)
  {
    path: '',
    loadComponent: () => import('./features/landing/landing.component').then(m => m.LandingComponent)
  },

  // Auth Routes
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login.component').then(m => m.LoginComponent)
  },

  // Onboarding Routes (protegidas con authGuard y stepGuard)
  {
    path: 'onboarding',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        redirectTo: 'step2',
        pathMatch: 'full'
      },
      {
        path: 'step2',
        loadComponent: () => import('./features/onboarding/profile.component').then(m => m.ProfileComponent)
      },
      {
        path: 'step3',
        canActivate: [stepGuard],
        loadComponent: () => import('./features/onboarding/experience.component').then(m => m.ExperienceComponent)
      }
    ]
  },

  // Success Page (después de completar onboarding)
  {
    path: 'success',
    canActivate: [authGuard],
    loadComponent: () => import('./features/success/success.component').then(m => m.SuccessComponent)
  },

  // Dashboard (revisar perfil después del onboarding)
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent)
  },

  // Wildcard - redirect to login
  {
    path: '**',
    redirectTo: '/login'
  }
];
