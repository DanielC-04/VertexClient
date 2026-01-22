# 🚀 Smart Resume Tracker - Frontend Angular 21

Frontend desarrollado en **Angular 21** siguiendo las últimas especificaciones del framework con arquitectura moderna y escalable.

---

## 📋 Tabla de Contenidos

- [Características](#características)
- [Arquitectura](#arquitectura)
- [Tecnologías](#tecnologías)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [Instalación](#instalación)
- [Configuración](#configuración)
- [Ejecución](#ejecución)
- [Testing](#testing)
- [Integración con Backend](#integración-con-backend)

---

## ✨ Características

### Angular 21 Features
- ✅ **Standalone Components** (sin NgModules)
- ✅ **Signals** para reactividad granular
- ✅ **Control Flow Syntax** (@if, @for) en templates
- ✅ **HttpInterceptorFn** funcional
- ✅ **CanActivateFn** guards funcionales
- ✅ **Typed Reactive Forms** con FormArray

### Gestión de Estado (NgRx)
- ✅ **NgRx Store** - Estado centralizado
- ✅ **NgRx Effects** - Side effects asíncronos
- ✅ **NgRx Selectors** - Memoización optimizada
- ✅ **NgRx DevTools** - Debugging avanzado

### Características del Negocio
- ✅ **Autenticación JWT** con interceptor automático
- ✅ **Formulario Multi-Paso** (Onboarding)
- ✅ **Resiliencia F5** - Recuperación automática de progreso
- ✅ **Guards de Navegación** - Protección de rutas por validación
- ✅ **SignalR** - Notificaciones en tiempo real
- ✅ **Auto-Save** - Guardado automático del progreso

---

## 🏗️ Arquitectura

```
src/app/
├── core/                        # Funcionalidades core de la app
│   ├── guards/                  # Guards funcionales (authGuard, stepGuard)
│   ├── interceptors/            # HTTP Interceptors (authInterceptor)
│   ├── models/                  # Interfaces TypeScript
│   ├── services/                # Servicios Angular (HTTP, SignalR)
│   └── store/                   # NgRx Store
│       ├── auth/                # Auth State, Actions, Reducers, Effects
│       └── onboarding/          # Onboarding State, Actions, Reducers, Effects
│
├── features/                    # Componentes por feature
│   ├── auth/                    # LoginComponent
│   ├── onboarding/              # ProfileComponent, ExperienceComponent
│   └── success/                 # SuccessComponent
│
├── environments/                # Configuración por ambiente
└── app.config.ts                # Configuración global con providers
```

### Flujo de Datos (NgRx)

```
Component → Dispatch Action → Effect → API Call → Success/Failure Action → Reducer → Store → Selector → Component (Signal)
```

---

## 🛠️ Tecnologías

| Tecnología | Versión | Uso |
|-----------|---------|-----|
| Angular | 21.1.0 | Framework principal |
| TypeScript | ~5.7.0 | Lenguaje tipado |
| NgRx Store | 18.1.1 | Gestión de estado |
| NgRx Effects | 18.1.0 | Side effects |
| SignalR | 8.0.7 | WebSockets real-time |
| RxJS | ~7.8.0 | Programación reactiva |

---

## 📁 Estructura del Proyecto

### Core Modules

#### Guards (`core/guards/`)
- **authGuard**: Protege rutas que requieren autenticación
- **stepGuard**: Valida navegación entre pasos del formulario

#### Interceptors (`core/interceptors/`)
- **authInterceptor**: Adjunta JWT token y maneja errores 401

#### Models (`core/models/`)
- **user.model.ts**: User, AuthResponse, LoginCredentials
- **onboarding.model.ts**: OnboardingFormData, Skill, Job
- **notification.model.ts**: Notification, OnboardingCompletedMessage

#### Services (`core/services/`)
- **AuthService**: Login, Register, Token management
- **OnboardingService**: Save/Resume progress, Complete onboarding
- **NotificationService**: SignalR connection, Real-time notifications

#### Store (`core/store/`)

**Auth State:**
- Actions: login, loginSuccess, logout, checkAuth
- Reducer: Gestiona user, token, isAuthenticated
- Effects: HTTP calls a /api/auth endpoints
- Selectors: selectUser, selectIsAuthenticated

**Onboarding State:**
- Actions: initOnboarding, saveProgress, completeOnboarding
- Reducer: Gestiona currentStep, formData, isCompleted
- Effects: **Resiliencia F5** (auto-restore), HTTP calls
- Selectors: selectCurrentStep, selectFormData, validación por paso

### Features

#### LoginComponent (Paso 1)
- Formulario de Login y Registro
- Reactive Forms con validación
- Dispatch de acciones NgRx
- Signals para toggle UI

#### ProfileComponent (Paso 2)
- FormArray de Habilidades (Skill[])
- CRUD de skills con Signals
- Auto-save al cambiar de paso
- Validación: mínimo 1 habilidad

#### ExperienceComponent (Paso 3)
- FormArray de Empleos (Job[])
- CRUD de trabajos con Signals
- Checkbox "Trabajo Actual" deshabilitando endDate
- Completa onboarding y dispara SignalR

---

## 🚀 Instalación

### Prerrequisitos

- [Node.js](https://nodejs.org/) >= 18.x
- [npm](https://www.npmjs.com/) >= 11.x
- Angular CLI 21.x

### Pasos

```bash
# Clonar el repositorio
cd "C:\\Users\\Práctica Profesional\\Documents\\VertexApp"

# Instalar dependencias
npm install

# Verificar instalación
ng version
```

---

## ⚙️ Configuración

### Environment Variables

Edita `src/environments/environment.ts` para desarrollo:

```typescript
export const environment = {
  production: false,
  apiUrl: 'https://localhost:7001' // URL del backend .NET 9
};
```

Para producción, edita `src/environments/environment.prod.ts`:

```typescript
export const environment = {
  production: true,
  apiUrl: 'https://api.vertex.com'
};
```

### Backend Requirements

El frontend espera los siguientes endpoints en el backend:

**Auth:**
- `POST /api/auth/login`
- `POST /api/auth/register`

**Onboarding:**
- `GET /api/onboarding/resume` (Resiliencia F5)
- `POST /api/onboarding/save`
- `POST /api/onboarding/complete`

**SignalR Hub:**
- `/hubs/notifications` (con autenticación JWT)

---

## 🏃‍♂️ Ejecución

### Desarrollo

```bash
# Iniciar servidor de desarrollo
npm start

# La app estará disponible en:
# http://localhost:4200
```

### Producción

```bash
# Build de producción
npm run build

# Los archivos estarán en dist/vertex-app/
```

### Con el Backend

1. Inicia el backend .NET 9:
```bash
cd "C:\\Users\\Práctica Profesional\\Documents\\Vertex"
dotnet run --project src/Vertex.API/Vertex.API.csproj
```

2. Verifica que esté en `https://localhost:7001`

3. Inicia el frontend:
```bash
npm start
```

---

## 🧪 Testing

```bash
# Ejecutar tests unitarios
npm test

# Tests con cobertura
npm run test:coverage
```

---

## 🔗 Integración con Backend

### Autenticación JWT

1. **Login**: El usuario se autentica en LoginComponent
2. **Token Storage**: El token se guarda en localStorage y NgRx Store
3. **Interceptor**: authInterceptor adjunta automáticamente el token en todas las peticiones
4. **401 Handling**: Si el token expira, redirige automáticamente a /login

### Flujo de Onboarding

```
┌─────────────────┐
│ Usuario hace F5 │
└────────┬────────┘
         │
         ▼
┌──────────────────────────┐
│ OnboardingEffects.init$  │ ← OnInitEffects dispara automáticamente
└────────┬─────────────────┘
         │
         ▼
┌────────────────────────────┐
│ GET /api/onboarding/resume │
└────────┬───────────────────┘
         │
    ┌────┴─────┐
    │          │
    ▼          ▼
┌─────┐    ┌──────┐
│ 200 │    │ 404  │
└──┬──┘    └───┬──┘
   │           │
   ▼           ▼
Restaura    Empieza
FormData    desde cero
   │           │
   └─────┬─────┘
         ▼
  Navega a CurrentStep
```

### SignalR Notifications

1. **Conexión**: Al completar Step 3, se conecta a SignalR Hub
2. **Autenticación**: Usa JWT token en accessTokenFactory
3. **Evento**: Backend envía "OnboardingCompleted" al terminar
4. **Handler**: NotificationService escucha y muestra alerta
5. **Signals**: Notificaciones se gestionan con Angular Signals (reactividad)

---

## 📝 Criterios de Aceptación Implementados

### ✅ Criterio #1: Resiliencia F5
- **Implementado en**: `OnboardingEffects.init$`
- **Comportamiento**: Al recargar la página (F5), llama a GET /api/onboarding/resume
- **Resultado**: Restaura automáticamente formData y navega a CurrentStep guardado

### ✅ Criterio #2: Auto-Save
- **Implementado en**: `OnboardingEffects.saveProgress$`
- **Comportamiento**: Cada vez que cambias de paso, guarda automáticamente
- **Debounce**: 500ms para evitar múltiples saves

### ✅ Criterio #3: Guards de Navegación
- **Implementado en**: `stepGuard` (CanActivateFn)
- **Comportamiento**: No puedes ir al Paso 3 si el Paso 2 es inválido
- **Validación**: Usa selectors de NgRx (selectIsStep1Valid, selectIsStep2Valid)

### ✅ Criterio #4: SignalR Notifications
- **Implementado en**: `NotificationService`
- **Comportamiento**: Al completar onboarding, recibe mensaje real-time
- **UI**: Muestra alerta (placeholder para Toast library)

---

## 🐛 Debugging

### NgRx DevTools

1. Instala [Redux DevTools Extension](https://chrome.google.com/webstore/detail/redux-devtools/lmhkpmbekcpmknklioeibfkpmmfibljd)
2. Abre Chrome DevTools → Redux tab
3. Observa todas las acciones, estado y time-travel debugging

### Logging

El proyecto incluye logs en consola:
- ✅ Login exitoso
- 💾 Progreso guardado
- 🔄 Progreso recuperado (F5)
- 🎉 Onboarding completado
- 🔒 Token inválido/expirado
- ⚠️ Errores de API

---

## 📚 Recursos Adicionales

- [Angular 21 Documentation](https://angular.dev)
- [NgRx Documentation](https://ngrx.io)
- [SignalR Documentation](https://docs.microsoft.com/aspnet/core/signalr)
- [Backend Vertex Documentation](../Vertex/README.md)

---

## 👨‍💻 Autor

Desarrollado para el proyecto Smart Resume Tracker
Integración con backend .NET 9 Clean Architecture

---

## 📄 Licencia

Este proyecto es privado y confidencial.
