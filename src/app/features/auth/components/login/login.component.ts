import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators, AbstractControl, ValidationErrors } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { Store } from '@ngrx/store';
import { Subject, takeUntil } from 'rxjs';
import { NzMessageService } from 'ng-zorro-antd/message';
import * as AuthActions from '../../../../core/store/auth/auth.actions';
import * as AuthSelectors from '../../../../core/store/auth/auth.selectors';
import { strongPasswordValidator } from '../../../../core/validators';

/**
 * Login Component - Standalone (Angular 21)
 * Paso 1: Autenticación
 * 
 * Features:
 * - Reactive Forms tipado
 * - Signals para UI state
 * - Control Flow Syntax (@if)
 * - Dispatch a NgRx Store
 */
@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
  providers: [NzMessageService]
})
export class LoginComponent implements OnInit, OnDestroy {
  private fb = inject(FormBuilder);
  private store = inject(Store);
  private router = inject(Router);
  private message = inject(NzMessageService);
  private destroy$ = new Subject<void>();

  // Signals (Angular 21)
  showRegister = signal(false);
  
  // Reactive Forms
  loginForm: FormGroup;
  registerForm: FormGroup;

  // Store selectors
  loading$ = this.store.select(AuthSelectors.selectAuthLoading);
  error$ = this.store.select(AuthSelectors.selectAuthError);

  constructor() {
    // Inicializar formulario de login
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(6)]]
    });

    // Inicializar formulario de registro
    this.registerForm = this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(3)]],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [
        Validators.required, 
        Validators.minLength(8),
        strongPasswordValidator()
      ]],
      confirmPassword: ['', [Validators.required]]
    }, { 
      validators: this.passwordMatchValidator 
    });
  }

  ngOnInit(): void {
    // Suscribirse a errores de autenticación y mostrar mensajes amigables y específicos
    this.error$.pipe(takeUntil(this.destroy$)).subscribe(error => {
      if (error) {
        console.log('🔴 Error de autenticación recibido:', error);
        
        // Mapear errores técnicos a mensajes muy específicos para el usuario
        let userMessage = '';
        const errorLower = error.toLowerCase();
        
        // ERRORES DE LOGIN - Ser muy específico (español e inglés)
        if (errorLower.includes('email not found') || 
            errorLower.includes('user not found') ||
            errorLower.includes('no user') ||
            errorLower.includes('usuario no encontrado') ||
            errorLower.includes('email no encontrado') ||
            errorLower.includes('correo no encontrado')) {
          userMessage = '❌ Este email no está registrado. ¿Quieres crear una cuenta?';
        }
        else if (errorLower.includes('invalid password') || 
                 errorLower.includes('incorrect password') ||
                 errorLower.includes('wrong password') ||
                 errorLower.includes('contraseña incorrecta') ||
                 errorLower.includes('contraseña inválida') ||
                 errorLower.includes('password incorrecta')) {
          userMessage = '❌ La contraseña es incorrecta. Por favor verifica tu contraseña';
        }
        else if (errorLower.includes('invalid credentials') || 
                 errorLower.includes('invalid email or password') ||
                 errorLower.includes('credenciales inválidas') ||
                 errorLower.includes('credenciales incorrectas') ||
                 errorLower.includes('email o contraseña') ||
                 errorLower.includes('incorrect') ||
                 errorLower.includes('credentials')) {
          userMessage = '❌ Email o contraseña incorrectos. Verifica tus datos';
        }
        // ERRORES DE REGISTRO - Email duplicado (español e inglés)
        else if (errorLower.includes('user already exists') || 
                 errorLower.includes('already exists') ||
                 errorLower.includes('email already registered') ||
                 errorLower.includes('email already in use') ||
                 errorLower.includes('email already taken') ||
                 errorLower.includes('duplicate email') ||
                 errorLower.includes('duplicate') ||
                 errorLower.includes('usuario ya existe') ||
                 errorLower.includes('ya existe') ||
                 errorLower.includes('el email ya está registrado') ||
                 errorLower.includes('el correo ya está registrado') ||
                 errorLower.includes('email ya está registrado') ||
                 errorLower.includes('correo ya está registrado') ||
                 errorLower.includes('email ya registrado') ||
                 errorLower.includes('correo ya registrado') ||
                 errorLower.includes('email en uso') ||
                 errorLower.includes('correo en uso') ||
                 errorLower.includes('email duplicado')) {
          userMessage = '❌ Este email ya está registrado. Usa otro email o inicia sesión';
        }
        // ERRORES DE FORMATO (español e inglés)
        else if (errorLower.includes('invalid email format') || 
                 errorLower.includes('email format') ||
                 errorLower.includes('formato de email inválido') ||
                 errorLower.includes('formato de correo') ||
                 errorLower.includes('formato del email') ||
                 errorLower.includes('formato inválido')) {
          userMessage = '❌ El formato del email es inválido. Ejemplo: usuario@dominio.com';
        }
        else if (errorLower.includes('invalid email') ||
                 errorLower.includes('email inválido') ||
                 errorLower.includes('correo inválido')) {
          userMessage = '❌ El email ingresado no es válido';
        }
        // ERRORES DE CONTRASEÑA (español e inglés)
        else if (errorLower.includes('password too short') ||
                 errorLower.includes('contraseña muy corta') ||
                 errorLower.includes('contraseña corta')) {
          userMessage = '❌ La contraseña es muy corta. Debe tener al menos 8 caracteres';
        }
        else if (errorLower.includes('password must contain uppercase') ||
                 errorLower.includes('must contain uppercase') ||
                 errorLower.includes('debe contener mayúscula') ||
                 errorLower.includes('falta mayúscula')) {
          userMessage = '❌ La contraseña debe contener al menos una letra mayúscula';
        }
        else if (errorLower.includes('password must contain lowercase') ||
                 errorLower.includes('must contain lowercase') ||
                 errorLower.includes('debe contener minúscula') ||
                 errorLower.includes('falta minúscula')) {
          userMessage = '❌ La contraseña debe contener al menos una letra minúscula';
        }
        else if (errorLower.includes('password must contain number') || 
                 errorLower.includes('password must contain digit') ||
                 errorLower.includes('must contain number') ||
                 errorLower.includes('debe contener número') ||
                 errorLower.includes('debe contener dígito') ||
                 errorLower.includes('falta número')) {
          userMessage = '❌ La contraseña debe contener al menos un número';
        }
        else if (errorLower.includes('password must contain special character') ||
                 errorLower.includes('must contain special') ||
                 errorLower.includes('debe contener carácter especial') ||
                 errorLower.includes('debe contener caracter especial') ||
                 errorLower.includes('falta carácter especial')) {
          userMessage = '❌ La contraseña debe contener al menos un carácter especial (!@#$%^&*)';
        }
        else if (errorLower.includes('password') && 
                 (errorLower.includes('weak') || 
                  errorLower.includes('requirements') ||
                  errorLower.includes('not meet') ||
                  errorLower.includes('débil') ||
                  errorLower.includes('requisitos') ||
                  errorLower.includes('no cumple'))) {
          userMessage = '❌ La contraseña no cumple con los requisitos de seguridad';
        }
        // ERRORES DE CUENTA (español e inglés)
        else if (errorLower.includes('account locked') || 
                 errorLower.includes('account disabled') ||
                 errorLower.includes('cuenta bloqueada') ||
                 errorLower.includes('cuenta deshabilitada') ||
                 errorLower.includes('cuenta desactivada')) {
          userMessage = '❌ Tu cuenta ha sido bloqueada. Contacta a soporte';
        }
        else if (errorLower.includes('email not verified') || 
                 errorLower.includes('verify your email') ||
                 errorLower.includes('email no verificado') ||
                 errorLower.includes('correo no verificado') ||
                 errorLower.includes('verifica tu email') ||
                 errorLower.includes('verifica tu correo')) {
          userMessage = '❌ Debes verificar tu email antes de iniciar sesión';
        }
        // ERRORES DE RED/SERVIDOR (español e inglés)
        else if (errorLower.includes('network error') || 
                 errorLower.includes('network') || 
                 errorLower.includes('connection') ||
                 errorLower.includes('failed to fetch') ||
                 errorLower.includes('error de red') ||
                 errorLower.includes('error de conexión') ||
                 errorLower.includes('conexión') ||
                 errorLower.includes('no se pudo conectar')) {
          userMessage = '🌐 Error de conexión. Verifica tu internet e intenta nuevamente';
        }
        else if (errorLower.includes('timeout') || 
                 errorLower.includes('timed out') ||
                 errorLower.includes('tiempo agotado') ||
                 errorLower.includes('tiempo excedido')) {
          userMessage = '⏱️ La solicitud tardó demasiado. Intenta nuevamente';
        }
        else if (errorLower.includes('server error') || 
                 errorLower.includes('500') ||
                 errorLower.includes('internal server') ||
                 errorLower.includes('error del servidor') ||
                 errorLower.includes('error interno') ||
                 errorLower.includes('servidor no disponible')) {
          userMessage = '🔧 Error del servidor. Por favor intenta más tarde';
        }
        // Error genérico si no se puede identificar
        else {
          userMessage = '❌ Ha ocurrido un error. Por favor intenta nuevamente';
          console.warn('⚠️ Error no identificado:', error);
        }
        
        console.log('💬 Mostrando mensaje específico al usuario:', userMessage);
        this.message.error(userMessage, { nzDuration: 6000 });
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Custom validator: contraseñas coinciden
   */
  private passwordMatchValidator(form: AbstractControl): ValidationErrors | null {
    const password = form.get('password')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { passwordMismatch: true };
  }

  /**
   * Obtener mensaje de error de contraseña
   */
  getPasswordErrors(): string[] {
    const passwordControl = this.registerForm.get('password');
    if (!passwordControl || !passwordControl.errors || !passwordControl.touched) {
      return [];
    }

    const errors: string[] = [];
    if (passwordControl.errors['minLength']) {
      errors.push('Mínimo 8 caracteres');
    }
    if (passwordControl.errors['noUppercase']) {
      errors.push('Al menos una mayúscula');
    }
    if (passwordControl.errors['noLowercase']) {
      errors.push('Al menos una minúscula');
    }
    if (passwordControl.errors['noNumber']) {
      errors.push('Al menos un número');
    }
    if (passwordControl.errors['noSpecialChar']) {
      errors.push('Al menos un carácter especial (!@#$%^&*)');
    }

    return errors;
  }

  /**
   * Submit login
   */
  onLogin(): void {
    if (this.loginForm.valid) {
      const credentials = this.loginForm.value;
      this.store.dispatch(AuthActions.login({ credentials }));
    } else {
      this.loginForm.markAllAsTouched();
      this.message.warning('Por favor completa todos los campos correctamente');
    }
  }

  /**
   * Submit register
   */
  onRegister(): void {
    if (this.registerForm.valid) {
      const credentials = this.registerForm.value;
      this.store.dispatch(AuthActions.register({ credentials }));
    } else {
      this.registerForm.markAllAsTouched();
      
      // Mostrar mensaje específico según el error
      if (this.registerForm.errors?.['passwordMismatch']) {
        this.message.warning('Las contraseñas no coinciden');
      } else if (this.registerForm.get('password')?.errors) {
        const passwordErrors = this.getPasswordErrors();
        if (passwordErrors.length > 0) {
          this.message.warning('La contraseña debe cumplir: ' + passwordErrors.join(', '));
        }
      } else {
        this.message.warning('Por favor completa todos los campos correctamente');
      }
    }
  }

  /**
   * Toggle entre Login y Registro
   */
  toggleForm(): void {
    this.showRegister.update(value => !value);
    this.loginForm.reset();
    this.registerForm.reset();
  }

  /**
   * Helpers para validación de campos
   */
  isFieldInvalid(formGroup: FormGroup, fieldName: string): boolean {
    const field = formGroup.get(fieldName);
    return !!(field?.invalid && field?.touched);
  }

  getFieldError(formGroup: FormGroup, fieldName: string): string {
    const field = formGroup.get(fieldName);
    if (!field?.errors || !field?.touched) return '';

    if (field.errors['required']) return 'Este campo es requerido';
    if (field.errors['email']) return 'Email inválido';
    if (field.errors['minlength']) {
      const minLength = field.errors['minlength'].requiredLength;
      return `Mínimo ${minLength} caracteres`;
    }
    return '';
  }
}
