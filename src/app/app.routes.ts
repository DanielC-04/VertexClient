import { Routes } from '@angular/router';
import { LandingComponent } from './features/landing';
import { LoginComponent } from './features/auth';
import { DashboardComponent } from './features/dashboard';
import { ProfileComponent, ExperienceComponent } from './features/onboarding';
import { SuccessComponent } from './features/success';
import { authGuard } from './core/guards/auth.guard';
import { stepGuard } from './core/guards/step.guard';

export const routes: Routes = [
  { 
    path: '', 
    component: LandingComponent 
  },
  { 
    path: 'login', 
    component: LoginComponent 
  },
  { 
    path: 'dashboard', 
    component: DashboardComponent,
    canActivate: [authGuard]
  },
  {
    path: 'onboarding',
    canActivate: [authGuard],
    children: [
      {
        path: 'profile',
        component: ProfileComponent,
        canActivate: [stepGuard]
      },
      {
        path: 'experience',
        component: ExperienceComponent,
        canActivate: [stepGuard]
      }
    ]
  },
  {
    path: 'success',
    component: SuccessComponent,
    canActivate: [authGuard]
  },
  { 
    path: '**', 
    redirectTo: '' 
  }
];
