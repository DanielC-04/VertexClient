import { createAction, props } from '@ngrx/store';
import { OnboardingFormData, ProcessedOnboardingData } from '../../models';

/**
 * Onboarding Actions - NgRx Store
 * Maneja el estado del formulario multi-paso
 */

// Initialize Onboarding (Resiliencia F5)
export const initOnboarding = createAction('[Onboarding] Init');

export const initOnboardingSuccess = createAction(
  '[Onboarding] Init Success',
  props<{ data: ProcessedOnboardingData }>()
);

export const initOnboardingFailure = createAction(
  '[Onboarding] Init Failure',
  props<{ error: string }>()
);

// Save Progress
export const saveProgress = createAction(
  '[Onboarding] Save Progress',
  props<{ currentStep: number; formData: OnboardingFormData; isCompleted?: boolean }>()
);

export const saveProgressSuccess = createAction(
  '[Onboarding] Save Progress Success'
);

export const saveProgressFailure = createAction(
  '[Onboarding] Save Progress Failure',
  props<{ error: string }>()
);

// Update Form Data (local state)
export const updateFormData = createAction(
  '[Onboarding] Update Form Data',
  props<{ formData: Partial<OnboardingFormData> }>()
);

// Navigate Steps
export const setCurrentStep = createAction(
  '[Onboarding] Set Current Step',
  props<{ step: number }>()
);

export const nextStep = createAction('[Onboarding] Next Step');

export const previousStep = createAction('[Onboarding] Previous Step');

// Complete Onboarding
export const completeOnboarding = createAction('[Onboarding] Complete');

export const completeOnboardingSuccess = createAction(
  '[Onboarding] Complete Success'
);

export const completeOnboardingFailure = createAction(
  '[Onboarding] Complete Failure',
  props<{ error: string }>()
);

// Reset Onboarding
export const resetOnboarding = createAction('[Onboarding] Reset');
