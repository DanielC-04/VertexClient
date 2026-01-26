// Third-party Libraries
import { createReducer, on } from '@ngrx/store';

// Core - Models & Actions
import { User } from '../../models';
import * as AuthActions from './auth.actions';

// Core - Constants
import { StorageKeys } from '../../constants';

/**
 * Auth State - NgRx Store
 * Gestiona JWT Token y User Session
 */
export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
}

/**
 * Inicializar estado desde localStorage para resiliencia F5 y navegación
 */
function getInitialAuthState(): AuthState {
  try {
    const token = localStorage.getItem(StorageKeys.JwtToken);
    const userData = localStorage.getItem(StorageKeys.UserData);
    
    if (token && userData) {
      const user = JSON.parse(userData);
      console.log('🔄 Estado de auth restaurado desde localStorage');
      return {
        user,
        token,
        isAuthenticated: true,
        loading: false,
        error: null,
      };
    }
  } catch (error) {
    console.error('❌ Error restaurando estado de auth:', error);
  }
  
  return {
    user: null,
    token: null,
    isAuthenticated: false,
    loading: false,
    error: null,
  };
}

export const initialState: AuthState = getInitialAuthState();

export const authReducer = createReducer(
  initialState,
  
  // Login
  on(AuthActions.login, (state) => ({
    ...state,
    loading: true,
    error: null,
  })),
  
  on(AuthActions.loginSuccess, (state, { authResponse }) => ({
    ...state,
    user: { email: authResponse.data.email, fullName: authResponse.data.fullName },
    token: authResponse.data.token,
    isAuthenticated: true,
    loading: false,
    error: null,
  })),
  
  on(AuthActions.loginFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error,
  })),
  
  // Register
  on(AuthActions.register, (state) => ({
    ...state,
    loading: true,
    error: null,
  })),
  
  on(AuthActions.registerSuccess, (state, { authResponse }) => ({
    ...state,
    user: { email: authResponse.data.email, fullName: authResponse.data.fullName },
    token: authResponse.data.token,
    isAuthenticated: true,
    loading: false,
    error: null,
  })),
  
  on(AuthActions.registerFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error,
  })),
  
  // Logout
  on(AuthActions.logout, () => initialState),
  
  // Check Auth
  on(AuthActions.checkAuth, (state) => ({
    ...state,
    loading: true,
  })),
  
  on(AuthActions.checkAuthSuccess, (state, { user }) => ({
    ...state,
    user,
    isAuthenticated: true,
    loading: false,
  })),
  
  on(AuthActions.checkAuthFailure, (state) => ({
    ...state,
    user: null,
    token: null,
    isAuthenticated: false,
    loading: false,
  }))
);
