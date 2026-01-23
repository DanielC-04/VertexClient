import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { Store } from '@ngrx/store';
import { Subject, takeUntil } from 'rxjs';
import { NzMessageService } from 'ng-zorro-antd/message';
import * as AuthActions from '../../core/store/auth/auth.actions';
import * as AuthSelectors from '../../core/store/auth/auth.selectors';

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
      password: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', [Validators.required]]
    }, { 
      validators: this.passwordMatchValidator 
    });
  }

  ngOnInit(): void {
    // Suscribirse a errores de autenticación y mostrar mensajes amigables
    this.error$.pipe(takeUntil(this.destroy$)).subscribe(error => {
      if (error) {
        // Mapear errores técnicos a mensajes amigables
        let userMessage = 'Ha ocurrido un error. Por favor intenta nuevamente.';
        
        if (error.includes('Invalid credentials') || error.includes('credentials')) {
          userMessage = 'Email o contraseña incorrectos';
        } else if (error.includes('User already exists') || error.includes('already exists')) {
          userMessage = 'Este email ya está registrado';
        } else if (error.includes('Network') || error.includes('network')) {
          userMessage = 'Error de conexión. Verifica tu internet';
        } else if (error.includes('timeout')) {
          userMessage = 'La solicitud tardó demasiado. Intenta nuevamente';
        }
        
        this.message.error(userMessage);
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
  private passwordMatchValidator(form: FormGroup) {
    const password = form.get('password')?.value;
    const confirmPassword = form.get('confirmPassword')?.value;
    return password === confirmPassword ? null : { passwordMismatch: true };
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
