import { createReducer, on } from '@ngrx/store';
import { OnboardingFormData } from '../../models';
import * as OnboardingActions from './onboarding.actions';

/**
 * Onboarding State - NgRx Store
 * Gestiona CurrentStep y SerializedData (FormData)
 * Según especificación de BD: Tabla OnboardingProcesses
 */
export interface OnboardingState {
  currentStep: number;
  formData: OnboardingFormData;
  isCompleted: boolean;
  loading: boolean;
  saving: boolean;
  error: string | null;
  lastUpdated: Date | null;
}

export const initialState: OnboardingState = {
  currentStep: 1,
  formData: {},
  isCompleted: false,
  loading: false,
  saving: false,
  error: null,
  lastUpdated: null,
};

export const onboardingReducer = createReducer(
  initialState,
  
  // Initialize Onboarding
  on(OnboardingActions.initOnboarding, (state) => ({
    ...state,
    loading: true,
    error: null,
  })),
  
  on(OnboardingActions.initOnboardingSuccess, (state, { data }) => ({
    ...state,
    currentStep: data.currentStep,
    formData: data.formData,
    isCompleted: data.isCompleted,
    lastUpdated: data.lastUpdated || new Date(),
    loading: false,
    error: null,
  })),
  
  on(OnboardingActions.initOnboardingFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error,
  })),
  
  // Save Progress
  on(OnboardingActions.saveProgress, (state, { currentStep, formData }) => ({
    ...state,
    currentStep,
    formData: { ...state.formData, ...formData },
    saving: true,
    error: null,
  })),
  
  on(OnboardingActions.saveProgressSuccess, (state) => ({
    ...state,
    saving: false,
    lastUpdated: new Date(),
  })),
  
  on(OnboardingActions.saveProgressFailure, (state, { error }) => ({
    ...state,
    saving: false,
    error,
  })),
  
  // Update Form Data (local)
  on(OnboardingActions.updateFormData, (state, { formData }) => ({
    ...state,
    formData: { ...state.formData, ...formData },
  })),
  
  // Navigate Steps
  on(OnboardingActions.setCurrentStep, (state, { step }) => ({
    ...state,
    currentStep: step,
  })),
  
  on(OnboardingActions.nextStep, (state) => ({
    ...state,
    currentStep: Math.min(state.currentStep + 1, 3),
  })),
  
  on(OnboardingActions.previousStep, (state) => ({
    ...state,
    currentStep: Math.max(state.currentStep - 1, 1),
  })),
  
  // Complete Onboarding
  on(OnboardingActions.completeOnboarding, (state) => ({
    ...state,
    loading: true,
  })),
  
  on(OnboardingActions.completeOnboardingSuccess, (state) => ({
    ...state,
    isCompleted: true,
    loading: false,
  })),
  
  on(OnboardingActions.completeOnboardingFailure, (state, { error }) => ({
    ...state,
    loading: false,
    error,
  })),
  
  // Reset
  on(OnboardingActions.resetOnboarding, () => initialState)
);
