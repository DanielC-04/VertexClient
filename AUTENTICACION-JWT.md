# 🔐 Autenticación JWT - Angular 21 + .NET 9

## Flujo de Autenticación

```
┌─────────────┐      ┌──────────────┐      ┌─────────────┐      ┌─────────────────┐
│ LoginComp   │─────▶│ NgRx Store   │─────▶│ AuthEffects │─────▶│ Backend API     │
│ (dispatch)  │      │ (auth.state) │      │ (HTTP call) │      │ POST /api/auth  │
└─────────────┘      └──────────────┘      └─────────────┘      └─────────────────┘
                            │                      │
                            │                      ▼
                            │              ┌─────────────────┐
                            │              │ localStorage    │
                            │              │ ✅ jwt_token    │
                            │              │ ✅ user_data    │
                            └──────────────┤ (Effects)       │
                                           └─────────────────┘
                                                   │
                                                   ▼
                            ┌──────────────────────────────────┐
                            │ Todas las peticiones HTTP        │
                            │ llevan: Authorization: Bearer... │
                            │ (auth.interceptor.ts)            │
                            └──────────────────────────────────┘
```

---

## 1️⃣ LoginComponent - Dispatch de Credenciales

**Archivo:** `src/app/features/auth/login.component.ts`

### Método `onLogin()`

```typescript
onLogin(): void {
  if (this.loginForm.valid) {
    const credentials = this.loginForm.value;
    // Dispatch a NgRx - NO guardamos el token aquí
    this.store.dispatch(AuthActions.login({ credentials }));
  } else {
    this.loginForm.markAllAsTouched();
  }
}
```

✅ **Correcto:** El componente solo dispara la acción. NO maneja localStorage.

---

## 2️⃣ AuthEffects - Guardar Token en localStorage

**Archivo:** `src/app/core/store/auth/auth.effects.ts`

### Effect `loginSuccess$` (actualizado)

```typescript
loginSuccess$ = createEffect(
  () =>
    this.actions$.pipe(
      ofType(AuthActions.loginSuccess),
      tap(({ authResponse }) => {
        // ✅ AQUÍ se guarda explícitamente el token JWT
        localStorage.setItem('jwt_token', authResponse.token);
        localStorage.setItem('user_data', JSON.stringify(authResponse.user));
        
        console.log('✅ Login exitoso. Token guardado. Redirigiendo...');
        this.router.navigate(['/onboarding/step2']);
      })
    ),
  { dispatch: false }
);
```

### Effect `registerSuccess$` (actualizado)

```typescript
registerSuccess$ = createEffect(
  () =>
    this.actions$.pipe(
      ofType(AuthActions.registerSuccess),
      tap(({ authResponse }) => {
        // ✅ AQUÍ se guarda explícitamente el token JWT
        localStorage.setItem('jwt_token', authResponse.token);
        localStorage.setItem('user_data', JSON.stringify(authResponse.user));
        
        console.log('✅ Registro exitoso. Token guardado. Redirigiendo...');
        this.router.navigate(['/onboarding/step2']);
      })
    ),
  { dispatch: false }
);
```

✅ **Correcto:** Los effects son responsables de side effects (persistencia).

---

## 3️⃣ Auth Interceptor - HttpInterceptorFn (Funcional)

**Archivo:** `src/app/core/interceptors/auth.interceptor.ts`

### Implementación

```typescript
import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

/**
 * HTTP Interceptor Funcional (Angular 21)
 * 
 * Funcionalidades:
 * 1. Adjunta el Token JWT en el header Authorization: Bearer
 * 2. Maneja errores 401 redirigiendo al login
 * 3. Maneja errores generales de API
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  
  // ✅ 1. Leer token de localStorage
  const token = localStorage.getItem('jwt_token');
  
  // ✅ 2. Clonar request y agregar header Authorization
  let authReq = req;
  if (token && !req.url.includes('/auth/login') && !req.url.includes('/auth/register')) {
    authReq = req.clone({
      headers: req.headers.set('Authorization', `Bearer ${token}`),
    });
  }
  
  // ✅ 3. Manejar error 401 (token expirado)
  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        console.warn('🔒 Token inválido o expirado. Redirigiendo al login...');
        localStorage.removeItem('jwt_token');
        localStorage.removeItem('user_data');
        router.navigate(['/login']);
      }
      
      return throwError(() => error);
    })
  );
};
```

### Características Funcionales (Angular 21)

✅ **Functional Interceptor**: `HttpInterceptorFn` en lugar de clase  
✅ **Inyección con `inject()`**: No usa constructor  
✅ **Lee `localStorage`**: Sincroniza con NgRx Store  
✅ **Clona request**: Inmutable, no muta la original  
✅ **Maneja 401**: Limpia token y redirige al login  

---

## 4️⃣ Configuración en `app.config.ts`

```typescript
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { authInterceptor } from './core/interceptors/auth.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(
      withInterceptors([authInterceptor]) // ✅ Functional interceptor
    ),
    // ... otros providers
  ]
};
```

✅ **Correcto:** Se usa `withInterceptors()` para interceptores funcionales.

---

## 5️⃣ Backend - SignalR JWT Authentication

**Archivo Backend:** `Vertex/API/Program.cs`

### Configuración JWT para SignalR

```csharp
.AddJwtBearer(options =>
{
    // ... validaciones JWT ...
    
    // ✅ ConfiguraciÃ³n para SignalR: leer token desde query string
    options.Events = new JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            var accessToken = context.Request.Query["access_token"];
            var path = context.HttpContext.Request.Path;

            // Si la petición es hacia el hub de SignalR
            if (!string.IsNullOrEmpty(accessToken) && path.StartsWithSegments("/hubs"))
            {
                context.Token = accessToken;
            }
            return Task.CompletedTask;
        }
    };
});
```

### Mapeo del Hub

```csharp
// Mapear el Hub de SignalR (requiere autenticación)
app.MapHub<NotificationHub>("/hubs/notifications");
```

✅ **Correcto:** El backend acepta JWT via query string para WebSockets.

---

## 6️⃣ NotificationService - SignalR con JWT

**Archivo:** `src/app/core/services/notification.service.ts`

### Conexión con Token JWT

```typescript
async startConnection(): Promise<void> {
  try {
    const token = localStorage.getItem('jwt_token');
    
    this.connection = new signalR.HubConnectionBuilder()
      .withUrl(`${environment.apiUrl}/hubs/notifications`, {
        accessTokenFactory: () => token || '', // ✅ Token en query string
        transport: signalR.HttpTransportType.WebSockets
      })
      .configureLogging(signalR.LogLevel.Information)
      .withAutomaticReconnect()
      .build();

    await this.connection.start();
    console.log('✅ Conectado a SignalR');
    
    this.setupListeners();
  } catch (error) {
    console.error('❌ Error conectando a SignalR:', error);
  }
}
```

✅ **Correcto:** `accessTokenFactory` envía el JWT al backend.

---

## 📋 Checklist de Verificación

- [x] `LoginComponent.onLogin()` dispara `login` action
- [x] `AuthEffects.loginSuccess$` guarda token en `localStorage.setItem('jwt_token', ...)`
- [x] `AuthEffects.registerSuccess$` guarda token en `localStorage.setItem('jwt_token', ...)`
- [x] `authInterceptor` implementado como `HttpInterceptorFn`
- [x] `authInterceptor` lee token con `localStorage.getItem('jwt_token')`
- [x] `authInterceptor` clona request y agrega header `Authorization: Bearer`
- [x] `authInterceptor` maneja error 401 redirigiendo a `/login`
- [x] `app.config.ts` usa `withInterceptors([authInterceptor])`
- [x] Backend acepta JWT en query string para SignalR (`access_token`)
- [x] `NotificationService` envía JWT via `accessTokenFactory`

---

## 🔄 Flujo Completo de Autenticación

1. **Usuario ingresa credenciales** en `LoginComponent`
2. **Component dispara** `login({ credentials })` action
3. **Effect llama HTTP** `POST /api/auth/login`
4. **Backend retorna** `{ token: "...", user: {...} }`
5. **Effect guarda** token en `localStorage.setItem('jwt_token', ...)`
6. **Effect redirige** a `/onboarding/step2`
7. **Todas las HTTP calls** pasan por `authInterceptor`:
   - Lee token de `localStorage`
   - Clona request con header `Authorization: Bearer <token>`
8. **SignalR se conecta** usando `accessTokenFactory` con el mismo token
9. **Si token expira (401)**:
   - Interceptor limpia `localStorage`
   - Redirige a `/login`

---

## 🐛 Errores Comunes y Soluciones

### ❌ Error: "POST /api/onboarding/save 401 (Unauthorized)"

**Causa:** Token no se guarda en `localStorage` o no se envía en el header.

**Solución:**
- Verificar que `auth.effects.ts` ejecute `localStorage.setItem('jwt_token', ...)`
- Verificar que `auth.interceptor.ts` lea `localStorage.getItem('jwt_token')`
- Inspeccionar Network tab (Chrome DevTools) y verificar header `Authorization`

### ❌ Error: "POST /hubs/notifications/negotiate 404 (Not Found)"

**Causa:** URL del backend incorrecta.

**Solución:**
- Verificar `environment.ts` tenga `apiUrl: 'https://localhost:7001'`
- Verificar backend esté corriendo en puerto 7001
- Verificar CORS en `Program.cs` incluya `http://localhost:4200`

---

## 🧪 Testing

### 1. Probar Login

```typescript
// En browser console:
localStorage.getItem('jwt_token')  // Debe retornar el token JWT
```

### 2. Probar Interceptor

```typescript
// Network tab (Chrome DevTools):
// Cualquier petición a /api/* debe tener:
Request Headers:
  Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 3. Probar 401 Handling

```typescript
// En browser console, eliminar token:
localStorage.removeItem('jwt_token');

// Luego hacer cualquier petición protegida
// Debe redirigir automáticamente a /login
```

---

## 📚 Referencias

- [Angular HTTP Interceptors (Functional)](https://angular.dev/guide/http/interceptors)
- [NgRx Effects](https://ngrx.io/guide/effects)
- [SignalR JavaScript Client](https://learn.microsoft.com/en-us/aspnet/core/signalr/javascript-client)
- [JWT Authentication (.NET)](https://learn.microsoft.com/en-us/aspnet/core/security/authentication/jwt-authn)
