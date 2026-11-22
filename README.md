# Aura · Ciclo Menstrual y Bienestar

Aplicación progresiva (PWA) y móvil híbrida orientada a la privacidad para el registro del ciclo menstrual, síntomas diarios, biomarcadores, medicación y exportación de informes médicos.

- **Demo en vivo:** [ayudandonos.vercel.app](https://ayudandonos.vercel.app)
- **Documentación de arquitectura:** [DeepWiki - regla](https://deepwiki.com/eneekoruiz/regla)

## Propósito y Valor del Producto

Aura está concebida como una herramienta de salud íntima enfocada en la autonomía y la privacidad de la usuaria. A diferencia de las aplicaciones comerciales tradicionales que monetizan datos biométricos, Aura procesa y almacena todos los registros de salud localmente en el dispositivo.

- **Privacidad Local por Defecto:** Almacenamiento primario en el navegador (IndexedDB y localStorage). Los datos personales y biomarcadores nunca se transmiten a servidores externos sin autorización explícita.
- **Motor Biológico de Ciclo:** Algoritmo determinista de predicción basado en historiales reales, con soporte específico para ciclos irregulares y síndrome de ovario poliquístico (SOP), evitando predicciones ovulatorias especulativas.
- **Avatar Interactivo de Seguimiento:** Componente central visual interactivo desarrollado con Framer Motion que acompaña las fases del ciclo, reacciona a gestos táctiles y muestra avisos contextuales según la cercanía de la menstruación.
- **Exportación Clínica en PDF:** Generador en cliente (jsPDF) de informes estructurados con gráficas de síntomas, duración de fases y notas para revisiones ginecológicas.
- **Soporte Offline Completo:** PWA instalable con Service Worker que permite registrar síntomas, consultar calendarios, revisar tendencias y exportar informes sin conexión a internet.

## Stack Técnico

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Lucide Icons
- **Empaquetado Móvil:** Capacitor (`@capacitor/core`, `@capacitor/android`, `@capacitor/ios`)
- **Almacenamiento & PWA:** IndexedDB, localStorage, Service Worker (Vite Plugin PWA)
- **Generación de Documentos:** jsPDF, Canvas Confetti
- **Backend Opcional & Sincronización:** Node.js, Express, PostgreSQL (`pg`), bcrypt, jsonwebtoken
- **Testing & Calidad:** Playwright (auditorías visuales y accesibilidad WCAG con `@axe-core/playwright`), Selenium WebDriver, Oxlint

## Estructura y Arquitectura

```
├── src/                # Código fuente React 19 + TypeScript
│   ├── components/     # Avatar interactivo, calendario, selector de síntomas y diario
│   ├── lib/            # Motor biológico de ciclo, algoritmos de predicción y persistencia local
│   └── styles/         # Tokens de diseño y utilidades Tailwind v4
├── server/             # API opcional en Express para sincronización multi-dispositivo y PostgreSQL
├── android/ & ios/     # Proyectos nativos autogenerados y sincronizados vía Capacitor
├── tests/              # Suites de Playwright E2E, Selenium y pruebas unitarias con cobertura
└── docs/               # Especificaciones de diseño de diario y contratos del motor biológico
```

## Puesta en Marcha Local

### Prerrequisitos

- Node.js 18+ (o Node 20+)
- PostgreSQL (opcional, solo si se desea levantar el backend sincronizado)

### Instalación

```bash
git clone https://github.com/eneekoruiz/regla.git
cd regla
npm install
```

### Ejecución en Desarrollo

```bash
# Frontend cliente (modo local offline por defecto)
npm run dev

# Frontend + servidor Express con base de datos
npm run dev:full
```

### Verificación y Pruebas

```bash
# Análisis estático rápido
npm run lint

# Suite de pruebas unitarias con cobertura de código
npm run test:coverage

# Pruebas End-to-End con Playwright
npm run test:e2e

# Sincronización de activos a proyectos nativos Capacitor
npm run native:sync
```

## Despliegue y Consideraciones Sanitarias

- **Despliegue Web:** Configurado para Vercel (`api/index.js` devuelve respuestas de seguridad si no hay backend configurado; la PWA opera 100% de forma estática).
- **Aviso Clínico:** Aura es una herramienta de registro, bienestar y apoyo informativo; no constituye un método diagnóstico ni anticonceptivo médico.
