import { createReducer, on } from '@ngrx/store';
import { User } from '../../models';
import * as AuthActions from './auth.actions';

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

export const initialState: AuthState = {
  user: null,
  token: null,
  isAuthenticated: false,
  loading: false,
  error: null,
};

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
