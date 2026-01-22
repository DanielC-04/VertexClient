import { createFeatureSelector, createSelector } from '@ngrx/store';
import { OnboardingState } from './onboarding.reducer';

/**
 * Onboarding Selectors - NgRx Store
 */

export const selectOnboardingState = createFeatureSelector<OnboardingState>('onboarding');

export const selectCurrentStep = createSelector(
  selectOnboardingState,
  (state) => state.currentStep
);

export const selectFormData = createSelector(
  selectOnboardingState,
  (state) => state.formData
);

export const selectIsCompleted = createSelector(
  selectOnboardingState,
  (state) => state.isCompleted
);

export const selectOnboardingLoading = createSelector(
  selectOnboardingState,
  (state) => state.loading
);

export const selectOnboardingSaving = createSelector(
  selectOnboardingState,
  (state) => state.saving
);

export const selectOnboardingError = createSelector(
  selectOnboardingState,
  (state) => state.error
);

export const selectLastUpdated = createSelector(
  selectOnboardingState,
  (state) => state.lastUpdated
);

// Selectors específicos por paso
export const selectPersonalInfo = createSelector(
  selectFormData,
  (formData) => formData.personalInfo
);

export const selectProfileData = createSelector(
  selectFormData,
  (formData) => formData.profile
);

export const selectExperienceData = createSelector(
  selectFormData,
  (formData) => formData.experience
);

// Validación de pasos
export const selectIsStep1Valid = createSelector(
  selectPersonalInfo,
  (personalInfo) => {
    if (!personalInfo) return false;
    return !!(personalInfo.fullName && personalInfo.email);
  }
);

export const selectIsStep2Valid = createSelector(
  selectProfileData,
  (profile) => {
    if (!profile) return false;
    return !!(profile.title && profile.summary && profile.skills.length > 0);
  }
);

export const selectIsStep3Valid = createSelector(
  selectExperienceData,
  (experience) => {
    if (!experience) return false;
    return experience.jobs.length > 0;
  }
);

// Selector para validar si se puede navegar al siguiente paso
export const selectCanNavigateToStep = createSelector(
  selectCurrentStep,
  selectIsStep1Valid,
  selectIsStep2Valid,
  (currentStep, isStep1Valid, isStep2Valid) => (targetStep: number) => {
    if (targetStep <= currentStep) return true;
    if (targetStep === 2) return isStep1Valid;
    if (targetStep === 3) return isStep1Valid && isStep2Valid;
    return false;
  }
);
