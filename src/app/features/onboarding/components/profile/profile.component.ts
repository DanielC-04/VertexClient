// Angular Core
import { Component, inject, OnInit, signal, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormArray, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';

// Third-party Libraries
import { Store } from '@ngrx/store';
import { take, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { Subject, takeUntil } from 'rxjs';
import { NzMessageService } from 'ng-zorro-antd/message';

// Core - Store
import * as OnboardingActions from '../../../../core/store/onboarding/onboarding.actions';
import * as OnboardingSelectors from '../../../../core/store/onboarding/onboarding.selectors';
import * as AuthSelectors from '../../../../core/store/auth/auth.selectors';

// Core - Models, Validators, Constants
import { ProfileData, Skill } from '../../../../core/models';
import { 
  noEmojiValidator, 
  safeTextValidator, 
  maxLengthWithMessage,
  minLengthWithMessage,
  noWhitespaceValidator,
  getSkillFieldError, 
  ValidationMessages
} from '../../../../core/validators';
import { 
  ProfileFormKeys, 
  SkillFormKeys, 
  OnboardingSteps, 
  SkillLevelsArray,
  ValidationConfig,
  AppRoutes
} from '../../../../core/constants';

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
  styleUrl: './profile.component.css',
  providers: [NzMessageService]
})
export class ProfileComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private store = inject(Store);
  private router = inject(Router);
  private message = inject(NzMessageService);
  private destroy$ = new Subject<void>();

  // Signals
  currentStep = signal(OnboardingSteps.Profile);
  
  // Form
  profileForm: FormGroup;

  // Store selectors
  formData$ = this.store.select(OnboardingSelectors.selectFormData);
  saving$ = this.store.select(OnboardingSelectors.selectOnboardingSaving);
  user$ = this.store.select(AuthSelectors.selectUser);

  // Skill levels para dropdown
  readonly skillLevels = SkillLevelsArray;

  // Form keys para template (expuestos como getters readonly)
  readonly FormKeys = {
    Summary: ProfileFormKeys.Summary,
    Skills: ProfileFormKeys.Skills,
    SkillName: SkillFormKeys.Name,
    SkillLevel: SkillFormKeys.Level,
  };

  constructor() {
    this.profileForm = this.fb.group({
      [ProfileFormKeys.Summary]: ['', [
        Validators.required,
        noWhitespaceValidator(),
        minLengthWithMessage(ValidationConfig.Summary.MinLength),
        maxLengthWithMessage(ValidationConfig.Summary.MaxLength),
        noEmojiValidator(),
        safeTextValidator()
      ]],
      [ProfileFormKeys.Skills]: this.fb.array([], Validators.required)
    });
  }

  ngOnInit(): void {
    // Establecer checkpoint en paso 2 (para resiliencia F5)
    this.store.dispatch(OnboardingActions.setCurrentStep({ step: OnboardingSteps.Profile }));

    // Cargar datos previos desde NgRx Store - usar take(1) para evitar múltiples cargas
    this.formData$.pipe(take(1)).subscribe(formData => {
      console.log('📋 ProfileComponent - Datos recibidos del store (una sola vez):');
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

    // Auto-guardado: guardar cambios mientras el usuario escribe
    this.profileForm.valueChanges
      .pipe(
        takeUntil(this.destroy$),
        debounceTime(ValidationConfig.AutoSaveDebounce),
        distinctUntilChanged((prev, curr) => JSON.stringify(prev) === JSON.stringify(curr))
      )
      .subscribe(() => {
        if (this.profileForm.valid) {
          console.log('💾 Auto-guardando progreso del step 2...');
          this.autoSave();
        }
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Getter para FormArray de Skills (tipado)
   */
  get skills(): FormArray {
    return this.profileForm.get(ProfileFormKeys.Skills) as FormArray;
  }

  /**
   * Crear FormGroup para un Skill
   */
  createSkillFormGroup(skill?: Skill): FormGroup {
    return this.fb.group({
      [SkillFormKeys.Name]: [skill?.name || '', [
        Validators.required,
        noWhitespaceValidator(),
        minLengthWithMessage(ValidationConfig.Skill.NameMinLength),
        maxLengthWithMessage(ValidationConfig.Skill.NameMaxLength),
        noEmojiValidator(),
        safeTextValidator()
      ]],
      [SkillFormKeys.Level]: [skill?.level || SkillLevelsArray[0], Validators.required]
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
      this.message.success('Habilidad eliminada correctamente');
    } else {
      this.message.warning(ValidationMessages.profile.atLeastOneSkill);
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
      [ProfileFormKeys.Summary]: profile.summary || ''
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
    console.log('   - Summary:', this.profileForm.get(ProfileFormKeys.Summary)?.value);
    console.log('   - Total skills:', this.skills.length);
    console.log('   - Valor del formulario:', this.profileForm.value);
  }

  /**
   * Auto-guardar progreso sin navegar
   */
  private autoSave(): void {
    const profileData: ProfileData = {
      summary: this.profileForm.value.summary,
      skills: this.profileForm.value.skills
    };

    this.user$.pipe(take(1)).subscribe(user => {
      this.formData$.pipe(take(1)).subscribe(currentFormData => {
        const formData = {
          personalInfo: {
            fullName: user?.fullName || '',
            email: user?.email || ''
          },
          profile: profileData,
          ...(currentFormData.experience && { experience: currentFormData.experience })
        };

        // Solo actualizar store y guardar en backend, NO navegar
        this.store.dispatch(OnboardingActions.updateFormData({ formData }));
        this.store.dispatch(OnboardingActions.saveProgress({
          currentStep: OnboardingSteps.Profile,
          formData
        }));
      });
    });
  }

  /**
   * Guardar y continuar al siguiente paso
   */
  onNext(): void {
    if (this.profileForm.valid) {
      const profileData: ProfileData = this.profileForm.value;
      
      console.log('📝 ProfileData del formulario:', profileData);
      console.log('   - Summary:', profileData.summary);
      console.log('   - Skills:', profileData.skills);
      
      // Obtener el usuario autenticado y el formData actual del store
      this.store.select(AuthSelectors.selectUser).pipe(take(1)).subscribe(user => {
        console.log('👤 Usuario del store:', user);
        
        if (!user || !user.email) {
          console.error('❌ No hay usuario autenticado');
          this.message.error('Error: No se pudo obtener la información del usuario. Por favor, inicia sesión nuevamente.');
          return;
        }
        
        // Obtener formData previo para asegurar que personalInfo esté presente
        this.formData$.pipe(take(1)).subscribe(currentFormData => {
          console.log('📦 FormData actual del store:', currentFormData);
          
          const formData = {
            personalInfo: {
              fullName: user.fullName || '',
              email: user.email
            },
            profile: profileData,
            // Preservar experience si existe
            ...(currentFormData.experience && { experience: currentFormData.experience })
          };
          
          console.log('💾 FormData completo a guardar:', formData);
          console.log('   - personalInfo:', formData.personalInfo);
          console.log('   - profile.summary:', formData.profile.summary);
          console.log('   - profile.skills.length:', formData.profile.skills.length);
          
          // Actualizar store local
          this.store.dispatch(OnboardingActions.updateFormData({ formData }));

          // Guardar progreso en backend
          this.store.dispatch(OnboardingActions.saveProgress({
            currentStep: OnboardingSteps.Experience,
            formData
          }));

          // Actualizar paso actual y navegar
          this.store.dispatch(OnboardingActions.setCurrentStep({ step: OnboardingSteps.Experience }));
          
          // Navegar después de un pequeño delay para que el save se complete
          setTimeout(() => {
            this.router.navigate([AppRoutes.Onboarding.Experience]);
          }, 300);
        });
      });
    } else {
      this.profileForm.markAllAsTouched();
      this.message.error('Por favor completa todos los campos requeridos correctamente');
      this.showValidationErrors();
    }
  }

  /**
   * Volver al paso anterior (login)
   */
  onPrevious(): void {
    this.router.navigate([AppRoutes.Login]);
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

  getSkillFieldError(index: number, fieldName: string): string {
    const field = this.skills.at(index).get(fieldName);
    return getSkillFieldError(field, fieldName as 'name' | 'level');
  }

  /**
   * Mostrar errores de validación específicos
   */
  private showValidationErrors(): void {
    // Validar summary
    const summaryControl = this.profileForm.get('summary');
    if (summaryControl?.invalid && summaryControl?.touched) {
      const errors = summaryControl.errors;
      if (errors) {
        if (errors['required']) {
          this.message.warning(ValidationMessages.profile.summaryRequired);
        } else if (errors['minlength']) {
          this.message.warning(ValidationMessages.profile.summaryMinLength);
        } else if (errors['maxlength']) {
          this.message.warning(ValidationMessages.profile.summaryMaxLength);
        } else if (errors['containsEmoji']) {
          this.message.warning('El resumen no puede contener emojis');
        } else if (errors['unsafeCharacters']) {
          this.message.warning('El resumen contiene caracteres no permitidos');
        }
      }
    }

    // Validar skills
    if (this.skills.length === 0) {
      this.message.warning(ValidationMessages.profile.atLeastOneSkill);
      return;
    }

    // Mostrar primer error de skill encontrado
    for (let i = 0; i < this.skills.length; i++) {
      const skillGroup = this.skills.at(i);
      
      const nameControl = skillGroup.get('name');
      if (nameControl?.invalid && nameControl?.touched) {
        this.message.warning(`Habilidad ${i + 1}: ${getSkillFieldError(nameControl, 'name')}`);
        return;
      }

      const levelControl = skillGroup.get('level');
      if (levelControl?.invalid && levelControl?.touched) {
        this.message.warning(`Habilidad ${i + 1}: ${getSkillFieldError(levelControl, 'level')}`);
        return;
      }
    }
  }
}
