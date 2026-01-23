import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormArray, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { take } from 'rxjs/operators';
import * as OnboardingActions from '../../core/store/onboarding/onboarding.actions';
import * as OnboardingSelectors from '../../core/store/onboarding/onboarding.selectors';
import * as AuthSelectors from '../../core/store/auth/auth.selectors';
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
      console.log('📋 ProfileComponent - Datos recibidos del store:');
      console.log('   - formData:', formData);
      console.log('   - formData.profile:', formData.profile);
      console.log('   - skills actuales en formulario:', this.skills.length);
      
      // Verificar si hay datos de perfil con skills
      if (formData.profile && formData.profile.skills && formData.profile.skills.length > 0) {
        console.log('✅ Detectados', formData.profile.skills.length, 'skills. Cargando en formulario...');
        this.loadProfileData(formData.profile);
      } else if (this.skills.length === 0) {
        // Solo agregar skill inicial si el FormArray está vacío y no hay datos
        console.log('➕ No hay datos previos. Agregando skill inicial vacío');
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
   * IMPORTANTE: patchValue NO funciona con FormArrays vacíos
   * Debemos crear los controles primero
   */
  private loadProfileData(profile: ProfileData): void {
    console.log('🔄 Cargando profile en formulario:', profile);
    console.log('   - Summary:', profile.summary);
    console.log('   - Skills:', profile.skills);
    
    // 1. Cargar el campo summary
    this.profileForm.patchValue({
      summary: profile.summary || ''
    });

    // 2. Limpiar y recrear el FormArray de skills
    // CRÍTICO: Limpiar antes de agregar nuevos
    while (this.skills.length > 0) {
      this.skills.removeAt(0);
    }

    // 3. Crear un FormGroup por cada skill y agregarlo al FormArray
    if (profile.skills && profile.skills.length > 0) {
      profile.skills.forEach((skill, index) => {
        console.log(`   - Agregando skill ${index + 1}:`, skill);
        const skillGroup = this.createSkillFormGroup(skill);
        this.skills.push(skillGroup);
      });
    }
    
    console.log('✅ Formulario cargado:');
    console.log('   - Summary:', this.profileForm.get('summary')?.value);
    console.log('   - Total skills:', this.skills.length);
    console.log('   - Valor del formulario:', this.profileForm.value);
  }

  /**
   * Guardar y continuar al siguiente paso
   */
  onNext(): void {
    if (this.profileForm.valid) {
      const profileData: ProfileData = this.profileForm.value;
      
      // Obtener el usuario autenticado del store (take(1) para auto-completar)
      this.store.select(AuthSelectors.selectUser).pipe(take(1)).subscribe(user => {
        const formData = {
          personalInfo: {
            fullName: user?.fullName || '',
            email: user?.email || ''
          },
          profile: profileData
        };
        
        console.log('💾 Guardando con personalInfo:', formData);
        
        // Actualizar store local
        this.store.dispatch(OnboardingActions.updateFormData({ formData }));

        // Guardar progreso en backend y avanzar el checkpoint al paso 3
        this.store.dispatch(OnboardingActions.saveProgress({
          currentStep: 3,
          formData
        }));

        // Navegar al siguiente paso
        this.store.dispatch(OnboardingActions.setCurrentStep({ step: 3 }));
        this.router.navigate(['/onboarding/step3']);
      });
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
