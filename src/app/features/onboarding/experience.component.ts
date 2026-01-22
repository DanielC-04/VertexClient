import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormArray, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import * as OnboardingActions from '../../core/store/onboarding/onboarding.actions';
import * as OnboardingSelectors from '../../core/store/onboarding/onboarding.selectors';
import { ExperienceData, Job } from '../../core/models';
import { NotificationService } from '../../core/services/notification.service';

/**
 * Experience Component - Standalone (Angular 21)
 * Paso 3: Experiencia Laboral
 * 
 * Features:
 * - FormArray tipado para Jobs
 * - Signals para UI state
 * - Control Flow Syntax (@for, @if)
 * - SignalR notification on complete
 */
@Component({
  selector: 'app-experience',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './experience.component.html',
  styleUrl: './experience.component.css'
})
export class ExperienceComponent implements OnInit {
  private fb = inject(FormBuilder);
  private store = inject(Store);
  private router = inject(Router);
  private notificationService = inject(NotificationService);

  // Signals
  currentStep = signal(3);
  
  // Form
  experienceForm: FormGroup;

  // Store selectors
  formData$ = this.store.select(OnboardingSelectors.selectFormData);
  saving$ = this.store.select(OnboardingSelectors.selectOnboardingSaving);
  loading$ = this.store.select(OnboardingSelectors.selectOnboardingLoading);

  constructor() {
    this.experienceForm = this.fb.group({
      jobs: this.fb.array([], Validators.required)
    });
  }

  ngOnInit(): void {
    // Conectar SignalR para recibir notificación al completar
    this.notificationService.startConnection();

    // Cargar datos previos desde NgRx Store
    this.formData$.subscribe(formData => {
      if (formData.experience && formData.experience.jobs.length > 0) {
        this.loadExperienceData(formData.experience);
      } else {
        // Agregar un job inicial si no hay datos
        this.addJob();
      }
    });
  }

  /**
   * Getter para FormArray de Jobs (tipado)
   */
  get jobs(): FormArray {
    return this.experienceForm.get('jobs') as FormArray;
  }

  /**
   * Crear FormGroup para un Job
   */
  createJobFormGroup(job?: Job): FormGroup {
    return this.fb.group({
      company: [job?.company || '', [Validators.required, Validators.minLength(2)]],
      position: [job?.position || '', [Validators.required, Validators.minLength(2)]],
      startDate: [job?.startDate || '', Validators.required],
      endDate: [{ value: job?.endDate || '', disabled: job?.isCurrent || false }],
      isCurrent: [job?.isCurrent || false],
      description: [job?.description || '', [Validators.required, Validators.minLength(20)]],
      achievements: this.fb.array(job?.achievements?.map(a => this.fb.control(a)) || [])
    });
  }

  /**
   * Agregar nuevo Job al FormArray
   */
  addJob(): void {
    this.jobs.push(this.createJobFormGroup());
  }

  /**
   * Eliminar Job del FormArray
   */
  removeJob(index: number): void {
    if (this.jobs.length > 1) {
      this.jobs.removeAt(index);
    } else {
      alert('Debes tener al menos un empleo');
    }
  }

  /**
   * Toggle "Trabajo Actual" - deshabilita endDate
   */
  onCurrentJobChange(index: number): void {
    const jobGroup = this.jobs.at(index) as FormGroup;
    const isCurrent = jobGroup.get('isCurrent')?.value;
    const endDateControl = jobGroup.get('endDate');

    if (isCurrent) {
      endDateControl?.disable();
      endDateControl?.setValue('');
    } else {
      endDateControl?.enable();
    }
  }

  /**
   * Cargar datos previos en el formulario
   */
  private loadExperienceData(experience: ExperienceData): void {
    this.jobs.clear();
    experience.jobs.forEach(job => {
      this.jobs.push(this.createJobFormGroup(job));
    });
  }

  /**
   * Completar Onboarding
   */
  onComplete(): void {
    if (this.experienceForm.valid) {
      const experienceData: ExperienceData = {
        jobs: this.jobs.value.map((job: any) => ({
          ...job,
          endDate: job.isCurrent ? undefined : job.endDate
        }))
      };
      
      // Actualizar store local primero
      this.store.dispatch(OnboardingActions.updateFormData({ 
        formData: { experience: experienceData } 
      }));

      // Guardar progreso del paso 3 (el effect de complete esperará 800ms)
      this.store.dispatch(OnboardingActions.saveProgress({
        currentStep: 3,
        formData: { experience: experienceData }
      }));

      // Completar onboarding
      this.store.dispatch(OnboardingActions.completeOnboarding());

      console.log('🎉 Completando onboarding...');
    } else {
      this.experienceForm.markAllAsTouched();
      alert('Por favor completa todos los campos requeridos');
    }
  }

  /**
   * Volver al paso anterior
   */
  onPrevious(): void {
    this.store.dispatch(OnboardingActions.setCurrentStep({ step: 2 }));
    this.router.navigate(['/onboarding/step2']);
  }

  /**
   * Helpers de validación
   */
  isJobFieldInvalid(index: number, fieldName: string): boolean {
    const field = this.jobs.at(index).get(fieldName);
    return !!(field?.invalid && field?.touched);
  }

  getJobFieldError(index: number, fieldName: string): string {
    const field = this.jobs.at(index).get(fieldName);
    if (!field?.errors || !field?.touched) return '';

    if (field.errors['required']) return 'Este campo es requerido';
    if (field.errors['minlength']) {
      const minLength = field.errors['minlength'].requiredLength;
      return `Mínimo ${minLength} caracteres`;
    }
    return '';
  }
}
