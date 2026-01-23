import { ApplicationConfig, provideBrowserGlobalErrorListeners, isDevMode } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideStore } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';
import { provideStoreDevtools } from '@ngrx/store-devtools';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';

import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors';
import { authReducer } from './core/store/auth/auth.reducer';
import { onboardingReducer } from './core/store/onboarding/onboarding.reducer';
import { AuthEffects } from './core/store/auth/auth.effects';
import { OnboardingEffects } from './core/store/onboarding/onboarding.effects';
import { en_US, provideNzI18n } from 'ng-zorro-antd/i18n';
import { registerLocaleData } from '@angular/common';
import en from '@angular/common/locales/en';

registerLocaleData(en);

/**
 * Application Configuration - Angular 21
 * Configuración global con NgRx Store, Effects y HTTP Interceptors
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    
    // Routing
    provideRouter(routes),
    
    // HTTP Client con Interceptor funcional
    provideHttpClient(
      withInterceptors([authInterceptor])
    ),
    
    // Animations para ng-zorro
    provideAnimationsAsync(),
    
    // NgRx Store
    provideStore({
      auth: authReducer,
      onboarding: onboardingReducer
    }),
    
    // NgRx Effects
    provideEffects([AuthEffects, OnboardingEffects]),
    
    // NgRx DevTools (solo en desarrollo)
    provideStoreDevtools({
      maxAge: 25,
      logOnly: !isDevMode(),
      autoPause: true,
      trace: false,
      traceLimit: 75
    }), 
    
    // ng-zorro i18n
    provideNzI18n(en_US)
  ]
};
