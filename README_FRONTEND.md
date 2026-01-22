# Smart Resume Tracker - Angular 21 Frontend

Frontend moderno desarrollado con Angular 21 para el sistema Smart Resume Tracker.

## 🚀 Quick Start

```bash
npm install
npm start
```

La aplicación estará disponible en `http://localhost:4200`

## 📖 Documentación Completa

Ver [FRONTEND_DOCUMENTATION.md](./FRONTEND_DOCUMENTATION.md) para documentación detallada.

## 🏗️ Arquitectura

- **Framework**: Angular 21 (Standalone Components)
- **State Management**: NgRx Store + Effects
- **Reactividad**: Angular Signals
- **Real-time**: SignalR
- **Forms**: Reactive Forms tipados

## 🔗 Integración con Backend

Este frontend está diseñado para trabajar con el backend Vertex (.NET 9):
- **Backend Path**: `C:\Users\Práctica Profesional\Documents\Vertex`
- **API URL**: `https://localhost:7001`

## 📋 Scripts Disponibles

- `npm start` - Servidor de desarrollo
- `npm run build` - Build de producción
- `npm test` - Tests unitarios
- `npm run watch` - Build en modo watch

## 🎯 Features Principales

1. ✅ Autenticación JWT con interceptor
2. ✅ Formulario multi-paso con auto-save
3. ✅ Resiliencia F5 (recuperación automática)
4. ✅ Guards de navegación inteligentes
5. ✅ Notificaciones SignalR en tiempo real
6. ✅ NgRx Store para gestión de estado

## 📁 Estructura

```
src/app/
├── core/           # Guards, Interceptors, Services, Store
├── features/       # Componentes por feature (auth, onboarding, success)
└── environments/   # Configuración por ambiente
```

Para más detalles, consulta la documentación completa.
