import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormArray, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { combineLatest } from 'rxjs';
import { take } from 'rxjs/operators';
import * as OnboardingActions from '../../core/store/onboarding/onboarding.actions';
import * as OnboardingSelectors from '../../core/store/onboarding/onboarding.selectors';
import * as AuthSelectors from '../../core/store/auth/auth.selectors';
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

    // Guardar que estamos en el paso 3 (para resiliencia F5)
    this.store.dispatch(OnboardingActions.setCurrentStep({ step: 3 }));

    // Cargar datos previos desde NgRx Store
    this.formData$.subscribe(formData => {
      console.log('📋 ExperienceComponent - Datos recibidos del store:');
      console.log('   - formData:', formData);
      console.log('   - formData.experience:', formData.experience);
      console.log('   - jobs actuales en formulario:', this.jobs.length);
      
      // Verificar si hay datos de experiencia con jobs
      if (formData.experience && formData.experience.jobs && formData.experience.jobs.length > 0) {
        console.log('✅ Detectados', formData.experience.jobs.length, 'jobs. Cargando en formulario...');
        this.loadExperienceData(formData.experience);
      } else if (this.jobs.length === 0) {
        // Solo agregar job inicial si el FormArray está vacío y no hay datos
        console.log('➕ No hay datos previos. Agregando job inicial vacío');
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
      isCurrent: [job?.isCurrent || false]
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
   * IMPORTANTE: patchValue NO funciona con FormArrays vacíos
   * Debemos crear los controles primero
   */
  private loadExperienceData(experience: ExperienceData): void {
    console.log('🔄 Cargando experience en formulario:', experience);
    console.log('   - Jobs:', experience.jobs);
    
    // Limpiar y recrear el FormArray de jobs
    // CRÍTICO: Limpiar antes de agregar nuevos
    while (this.jobs.length > 0) {
      this.jobs.removeAt(0);
    }

    // Crear un FormGroup por cada job y agregarlo al FormArray
    if (experience.jobs && experience.jobs.length > 0) {
      experience.jobs.forEach((job, index) => {
        console.log(`   - Agregando job ${index + 1}:`, job);
        const jobGroup = this.createJobFormGroup(job);
        this.jobs.push(jobGroup);
      });
    }
    
    console.log('✅ Formulario cargado:');
    console.log('   - Total jobs:', this.jobs.length);
    console.log('   - Valor del formulario:', this.experienceForm.value);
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
      
      // Obtener usuario y formData del store en una sola suscripción
      combineLatest([
        this.store.select(AuthSelectors.selectUser),
        this.store.select(OnboardingSelectors.selectFormData)
      ]).pipe(take(1)).subscribe(([user, currentFormData]) => {
        const completeFormData = {
          personalInfo: currentFormData.personalInfo || {
            fullName: user?.fullName || '',
            email: user?.email || ''
          },
          profile: currentFormData.profile,
          experience: experienceData
        };
        
        console.log('💾 Completando con datos completos:', completeFormData);
        
        // Actualizar store local primero
        this.store.dispatch(OnboardingActions.updateFormData({ 
          formData: completeFormData
        }));

        // Guardar progreso del paso 3 (el effect de complete esperará 800ms)
        this.store.dispatch(OnboardingActions.saveProgress({
          currentStep: 3,
          formData: completeFormData
        }));

        // Completar onboarding
        this.store.dispatch(OnboardingActions.completeOnboarding());

        console.log('🎉 Completando onboarding...');
      });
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
