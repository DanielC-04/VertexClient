import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormArray, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import * as OnboardingActions from '../../core/store/onboarding/onboarding.actions';
import * as OnboardingSelectors from '../../core/store/onboarding/onboarding.selectors';
import { ProfileData, Skill } from '../../core/models';

/**
 * Profile Component - Standalone (Angular 21)
 * Paso 2: Perfil Profesional con Habilidades
 * 
 * Features:
 * - FormArray tipado para Skills
 * - Signals para UI state
 * - Control Flow Syntax (@for, @if)
 * - Sincronización con NgRx Store
 */
@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css'
})
export class ProfileComponent implements OnInit {
  private fb = inject(FormBuilder);
  private store = inject(Store);
  private router = inject(Router);

  // Signals
  currentStep = signal(2);
  
  // Form
  profileForm: FormGroup;

  // Store selectors
  formData$ = this.store.select(OnboardingSelectors.selectFormData);
  saving$ = this.store.select(OnboardingSelectors.selectOnboardingSaving);

  // Skill levels para dropdown
  skillLevels: Array<'Básico' | 'Intermedio' | 'Avanzado' | 'Experto'> = [
    'Básico',
    'Intermedio',
    'Avanzado',
    'Experto'
  ];

  constructor() {
    this.profileForm = this.fb.group({
      summary: ['', [Validators.required, Validators.minLength(50)]],
      skills: this.fb.array([], Validators.required)
    });
  }

  ngOnInit(): void {
    // Establecer checkpoint en paso 2 (para resiliencia F5)
    this.store.dispatch(OnboardingActions.setCurrentStep({ step: 2 }));

    // Cargar datos previos desde NgRx Store
    this.formData$.subscribe(formData => {
      if (formData.profile) {
        this.loadProfileData(formData.profile);
      } else {
        // Agregar un skill inicial si no hay datos
        this.addSkill();
      }
    });
  }

  /**
   * Getter para FormArray de Skills (tipado)
   */
  get skills(): FormArray {
    return this.profileForm.get('skills') as FormArray;
  }

  /**
   * Crear FormGroup para un Skill
   */
  createSkillFormGroup(skill?: Skill): FormGroup {
    return this.fb.group({
      name: [skill?.name || '', [Validators.required, Validators.minLength(2)]],
      level: [skill?.level || 'Básico', Validators.required],
      yearsOfExperience: [skill?.yearsOfExperience || 0, [Validators.required, Validators.min(0), Validators.max(50)]]
    });
  }

  /**
   * Agregar nuevo Skill al FormArray
   */
  addSkill(): void {
    this.skills.push(this.createSkillFormGroup());
  }

  /**
   * Eliminar Skill del FormArray
   */
  removeSkill(index: number): void {
    if (this.skills.length > 1) {
      this.skills.removeAt(index);
    } else {
      alert('Debes tener al menos una habilidad');
    }
  }

  /**
   * Cargar datos previos en el formulario
   */
  private loadProfileData(profile: ProfileData): void {
    this.profileForm.patchValue({
      summary: profile.summary
    });

    // Limpiar FormArray y cargar skills
    this.skills.clear();
    profile.skills.forEach(skill => {
      this.skills.push(this.createSkillFormGroup(skill));
    });
  }

  /**
   * Guardar y continuar al siguiente paso
   */
  onNext(): void {
    if (this.profileForm.valid) {
      const profileData: ProfileData = this.profileForm.value;
      
      // Actualizar store local
      this.store.dispatch(OnboardingActions.updateFormData({ 
        formData: { profile: profileData } 
      }));

      // Guardar progreso en backend y avanzar el checkpoint al paso 3
      this.store.dispatch(OnboardingActions.saveProgress({
        currentStep: 3,
        formData: { profile: profileData }
      }));

      // Navegar al siguiente paso
      this.store.dispatch(OnboardingActions.setCurrentStep({ step: 3 }));
      this.router.navigate(['/onboarding/step3']);
    } else {
      this.profileForm.markAllAsTouched();
      alert('Por favor completa todos los campos requeridos');
    }
  }

  /**
   * Volver al paso anterior (login)
   */
  onPrevious(): void {
    this.router.navigate(['/login']);
  }

  /**
   * Helpers de validación
   */
  isFieldInvalid(fieldName: string): boolean {
    const field = this.profileForm.get(fieldName);
    return !!(field?.invalid && field?.touched);
  }

  isSkillFieldInvalid(index: number, fieldName: string): boolean {
    const field = this.skills.at(index).get(fieldName);
    return !!(field?.invalid && field?.touched);
  }

  getFieldError(fieldName: string): string {
    const field = this.profileForm.get(fieldName);
    if (!field?.errors || !field?.touched) return '';

    if (field.errors['required']) return 'Este campo es requerido';
    if (field.errors['minlength']) {
      const minLength = field.errors['minlength'].requiredLength;
      return `Mínimo ${minLength} caracteres`;
    }
    return '';
  }
}
