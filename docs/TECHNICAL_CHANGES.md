# Resumen Técnico de Cambios y Patrones Aplicados

Documento de referencia para portafolio sobre las mejoras de arquitectura, calidad de código, experiencia de usuario y resiliencia aplicadas en **Interview Millionaire** (`src/` y `api/`).

---

## Índice

1. [Objetivo y criterios](#1-objetivo-y-criterios)
2. [Voz (TTS): guiones breves y degradación elegante sin voz robótica](#2-voz-tts-guiones-breves-y-degradación-elegante-sin-voz-robótica)
3. [Tema claro/oscuro: eliminación de parpadeo y soporte nativo](#3-tema-clarooscuro-eliminación-de-parpadeo-y-soporte-nativo)
4. [Refactorización de arquitectura (Frontend + API)](#4-refactorización-de-arquitectura-frontend--api)
5. [Extracción de `AppFooter` compartido](#5-extracción-de-appfooter-compartido)
6. [Resiliencia de la cadena multi-LLM (`Gemini → Groq → OpenRouter`)](#6-resiliencia-de-la-cadena-multi-llm-gemini--groq--openrouter)
7. [Principios, patrones y estándares de la industria aplicados](#7-principios-patrones-y-estándares-de-la-industria-aplicados)
8. [Verificación ejecutada](#8-verificación-ejecutada)
9. [Backlog honesto de mejoras opcionales](#9-backlog-honesto-de-mejoras-opcionales)

---

## 1. Objetivo y criterios

- Elevar la calidad del código para presentación en portafolio **tanto en frontend (`src/`) como en funciones serverless (`api/`)**.
- Aplicar patrones clásicos y estándares de la industria **sin sobreingeniería** (sin dependencias extra, sin capas de `Context` innecesarias, sin infraestructura externa como Redis).
- Mantener intacta la experiencia visual, la cadena gratuita de proveedores y la suite de pruebas existente.

---

## 2. Voz (TTS): guiones breves y degradación elegante sin voz robótica

### Qué se cambió y por qué
- **Guiones más breves** (`src/game/voice.ts`): se redujeron pausas largas y frases de relleno en los textos enviados a Gemini TTS para recortar latencia y tiempo de espera.
- **Eliminación de `window.speechSynthesis` como respaldo** (`src/hooks/useVoiceInterviewer.ts`, `src/hooks/useIntroAudio.ts`, `src/game/voice.ts`, `src/components/GameScreen.tsx`, `src/App.tsx`): cuando se agota la cuota de voz o hay error de permisos (`429` / `403`), una voz robótica del navegador rompía la calidad de la experiencia.
- **Cooldown de 1 hora + ocultamiento del botón «Activar Voz»**: ante errores `429` o `403`, se silencia la voz de forma limpia, se persiste un *cooldown* temporal y se oculta el botón para no ofrecer una función que va a fallar a mitad de partida.
- **Audio de intro estático**: se mantuvo el botón de reproducción manual porque los navegadores bloquean el *autoplay* con sonido sin interacción previa del usuario.

### Estándar / patrón
- **Graceful Degradation (Degradación elegante)**: ante la caída de un servicio no crítico (voz), la aplicación continúa funcionando al 100% en modo texto sin errores ni experiencias degradadas engañosas.

---

## 3. Tema claro/oscuro: eliminación de parpadeo y soporte nativo

### Qué se cambió y por qué
- **`index.html`**: se añadió un script inline *pre-paint* que lee `localStorage` (`interview-millionaire-profile-v1`) antes del primer render de React. Esto evita el *flash* oscuro al recargar la página cuando el usuario eligió modo claro (incluso si el sistema operativo usa `prefers-color-scheme: dark`).
- **`src/index.css`**: se declaró `color-scheme: light` en `html` y `color-scheme: dark` en `html.dark` para que controles nativos del navegador (scrollbars, inputs, etc.) respeten el tema activo.

### Estándar / patrón
- **Pre-paint theme initialization (FOUC prevention)**: técnica estándar en SPAs/SSR para evitar el *Flash of Unstyled/Wrong-Theme Content* antes de la hidratación.

---

## 4. Refactorización de arquitectura (Frontend + API)

### 4.1 Backend compartido y Singletons
- **`api/_lib/http.ts`**: centralizó `NodeRequest`, `RequestBodyError`, `sendJson`, `ensurePostMethod`, `readJsonBody`, `sanitizeLabel` y `toTopicSlug`, eliminando código duplicado entre `api/questions/generate.ts` y `api/tts.ts`.
- **`api/_lib/geminiClient.ts`**: implementó el Singleton `getGeminiClient(apiKey)` para reutilizar la instancia de `GoogleGenAI` por clave en cada instancia *warm* de serverless.
- **`api/_lib/llm/providers/geminiProvider.ts`**: pasó a consumir `getGeminiClient` y extrajo `assertResponseNotBlocked` para aislar la validación de bloqueos de seguridad.
- **`src/game/audio.ts`**: encapsuló el manejo de `AudioContext` en el Singleton `SoundEngine`, manteniendo las 4 funciones exportadas de efectos de sonido para compatibilidad.

### 4.2 Internacionalización centralizada EN/ES
- **`src/i18n/messages.ts`**: concentró cadenas traducidas (`DIFFICULTY_LABELS`, `MESSAGES`, `getMessages`, `localizeGenerationError`, `isPolicyErrorCode`) con tipado estricto en TypeScript.
- Corrección posterior de tipado: se reemplazó el alias inexistente `Difficulty` por el tipo real exportado `DifficultyLevel` (`src/game/types.ts`).

### 4.3 Custom Hooks con `useReducer` (sin librerías de estado extra)
- **`src/hooks/usePlayerProfile.ts`**: encapsula perfil persistido en `localStorage`, sincronización de la clase `.dark` y acciones de actualización.
- **`src/hooks/useGameSession.ts`**: concentra las transiciones de la partida en un reducer puro (`gameSessionReducer`), temporizador de bloqueo de respuesta y sincronización de `body.dataset.state`.
- **`src/hooks/useQuestionDeck.ts`**: maneja `fetch`, `AbortController`, timeout de 35s, localización de errores y logs de proveedor/fallback.
- **`src/hooks/useGameKeyboard.ts`**: aísla atajos globales (`Enter`/`Space`, `A–D`/`1–4`) ignorando pulsaciones dentro de campos de entrada.
- **`src/hooks/useVoiceInterviewer.ts`**: ahora lee avisos directamente desde `getMessages(language)`.

### 4.4 Componetización y simplificación de `App.tsx`
- **Controles compartidos**: `src/components/shared/HeaderControls.tsx` (`MuteButton`, `ThemeToggleButton`, `LanguageToggleButton`).
- **Pantalla de inicio** (`src/components/TitleScreen.tsx`): dividida en `src/components/title/CategoryTabs.tsx` y `src/components/title/TopicSelector.tsx`.
- **Pantalla de juego** (`src/components/GameScreen.tsx`): dividida en:
  - `src/components/game/VoiceStatusBar.tsx`
  - `src/components/game/AnswerGrid.tsx`
  - `src/components/game/LifelineBar.tsx`
  - `src/components/game/RevealFeedbackCard.tsx`
  - `src/components/game/GenerationErrorCard.tsx`
- **`src/App.tsx`**: quedó como orquestador delgado que conecta hooks y pantallas sin cargar detalles de bajo nivel de presentación o persistencia.

---

## 5. Extracción de `AppFooter` compartido

### Problema detectado
Durante la revisión posterior se identificó que `<footer>` seguía duplicado entre `src/components/TitleScreen.tsx` (con enlace a `norkadev`) y `src/App.tsx` (solo texto plano), junto con dos claves redundantes en `src/i18n/messages.ts` (`common.footer` y `common.footerPrefix`).

### Solución
- Se creó **`src/components/shared/AppFooter.tsx`** como única fuente de verdad del pie de página con el enlace oficial `https://norkadev.github.io/norkadev/`.
- Se reemplazó el marcado duplicado en `TitleScreen.tsx` y `App.tsx`.
- Se eliminó la clave duplicada `common.footer` de `src/i18n/messages.ts`.

---

## 6. Resiliencia de la cadena multi-LLM (`Gemini → Groq → OpenRouter`)

### Diagnóstico real a partir de logs de producción (Vercel)
En una petición fallida se observaron tres fallos encadenados (~28.4s totales):
1. **Gemini (`gemini-3.5-flash-lite`)** devolvió `MODEL_BUSY` (694ms) y anteriormente `TIMEOUT` (6003ms) en `screen` — pico temporal 503/latencia del proveedor.
2. **Groq (`openai/gpt-oss-120b`)** devolvió `INVALID_OUTPUT` (9029ms). Al ser un **modelo de razonamiento** con `reasoning_effort: "medium"` por defecto, sus tokens internos comparten el límite `max_tokens: 4096` con la salida JSON, provocando riesgo de JSON truncado, respuesta vacía o menos de 10 preguntas válidas.
3. **OpenRouter (`openrouter/free`)** dio `TIMEOUT` (16003ms) porque selecciona dinámicamente modelos gratuitos con latencia muy variable.
4. Además, los logs `[llm-fallback]` solo registraban `errorCode: "INVALID_OUTPUT"` sin indicar la causa (`truncated_json`, `empty_content`, `count_X_of_10`).

### Mejoras implementadas
1. **Ajuste para modelos de razonamiento en Groq** (`api/_lib/llm/registry.ts`, `api/_lib/llm/providers/openaiCompatibleProvider.ts`):
   - `reasoning_effort: "low"` cuando el modelo coincide con `/gpt-oss/i`.
   - `generateMaxTokens: 8192` para dar margen suficiente a razonamiento + JSON de 10 preguntas.
2. **Observabilidad estructurada** (`api/_lib/llm/types.ts`, `api/_lib/llm/providers/openaiCompatibleProvider.ts`, `api/_lib/llm/orchestrator.ts`):
   - Se agregó `detail?: string` a `ProviderError` y `ProviderAttempt`, además de lectura de `finish_reason` en respuestas OpenAI-compatibles.
   - Los logs `[llm-fallback]` ahora registran causas concretas y seguras (sin exponer datos sensibles): `truncated_json(finish=length)`, `empty_content(finish=...)`, `missing_questions_array`, `invalid_json`, `count_X_of_10`, `deadline_exhausted` y `circuitOpen: true`.
3. **Deadline Budget compartido** (`api/_lib/llm/orchestrator.ts`, `api/questions/generate.ts`):
   - Un único `deadlineAt = Date.now() + 28_000` (por debajo del timeout de 35s del cliente).
   - Topes por etapa/proveedor: `SCREEN_TIMEOUT_MS = 5_000`, `GENERATE_TIMEOUT_MS = 14_000`, `OPENROUTER_GENERATE_TIMEOUT_MS = 12_000`, siempre acotados por `Math.min(cap, remainingMs)`.
   - Si quedan menos de `1_500ms` de presupuesto, la cadena se detiene de forma limpia sin iniciar una llamada condenada a fallar.
4. **Circuit Breaker ligero en memoria** (`ProviderCircuitBreaker` en `api/_lib/llm/orchestrator.ts`):
   - Máquina de estados `closed → open → half-open` por instancia caliente de serverless.
   - Tras `2` fallos consecutivos de `MODEL_BUSY` o `QUOTA_EXCEEDED`, el proveedor se marca `open` durante `45s` y se salta en peticiones siguientes.
   - Al vencer el *cooldown*, deja pasar una petición de prueba (*half-open*): si responde bien, se cierra y limpia el contador.
   - **Fail-open**: si todos los proveedores quedaran abiertos a la vez, vuelve a intentar con la lista completa para no dejar al usuario sin opciones.
   - *Nota de arquitectura*: al ser memoria local por instancia *warm* en Vercel, no es un estado global distribuido, pero reduce latencia y ruido durante picos reales sin añadir Redis.

### Flujo de ejecución de la cadena
```text
POST /api/questions/generate  (deadline total: 28s)
  │
  ├─ Etapa 1: screen (solo temas custom, cap 5s)
  └─ Etapa 2: generate (cap 14s; OpenRouter cap 12s)

Selección de pool:
  1. Excluye proveedores que ya fallaron en esta petición (failedProviders).
  2. Excluye proveedores con Circuit Breaker abierto (salvo si todos están abiertos → fail-open).

Ejecución secuencial (await):
  • Si remainingBudget < 1.5s → corta limpio (TIMEOUT / deadline_exhausted).
  • Éxito → circuitBreaker.recordSuccess() + return inmediato (NUNCA pasa al siguiente).
  • TopicPolicyError → detiene toda la cadena de inmediato (HTTP 400).
  • Error de proveedor → registra detail, actualiza circuit breaker y salta al siguiente.
    (Solo reintenta 1 vez el mismo proveedor si queda 1 en pool, error == MODEL_BUSY
     y hay presupuesto suficiente tras el delay de 450ms).
```

---

## 7. Principios, patrones y estándares de la industria aplicados

| Principio / Patrón | ¿Estándar de industria? | Qué resuelve y dónde se aplicó |
| :--- | :--- | :--- |
| **DRY** (*Don't Repeat Yourself*) | Sí — principio fundamental | Evita lógica y UI duplicada (`api/_lib/http.ts`, `HeaderControls.tsx`, `AppFooter.tsx`, `messages.ts`). |
| **KISS** (*Keep It Simple*) | Sí — principio fundamental | Evita librerías externas de estado, Redis innecesario o sobre-abstracción; funciones y hooks directos. |
| **SOLID — SRP** (*Single Responsibility*) | Sí — POO / arquitectura moderna | Cada hook y subcomponente tiene una sola razón para cambiar (`useGameSession`, `useQuestionDeck`, `AnswerGrid`, `LifelineBar`, etc.). |
| **SOLID — OCP / DIP** (*Open/Closed* y *Dependency Inversion*) | Sí — POO / arquitectura | `orchestrator.ts` depende de la interfaz `QuestionProvider`, no de proveedores concretos; añadir otro proveedor solo requiere registrarlo en `registry.ts`. |
| **Singleton** | Sí — patrón creacional GoF | Una sola instancia reutilizable de recursos costosos o con estado único: `AudioContext` (`SoundEngine`) y `GoogleGenAI` (`getGeminiClient`). |
| **Custom Hooks + `useReducer`** | Sí — patrón oficial de React | Separa lógica de dominio/efectos de la UI y centraliza transiciones de estado predecibles con un reducer puro (`useGameSession`). |
| **Circuit Breaker** (`closed → open → half-open`) | Sí — estándar SRE / microservicios | Evita golpear repetidamente un servicio externo degradado y acelera el fallback (`ProviderCircuitBreaker`). |
| **Deadline / Timeout Budget Propagation** | Sí — estándar gRPC / Google SRE | Un presupuesto total de tiempo compartido entre llamadas encadenadas impide exceder el timeout del cliente o plataforma. |
| **Graceful Degradation & Fail-Open** | Sí — estándar de resiliencia | Mantiene la app usable cuando falla la voz (silencio limpio) o cuando todos los circuitos están abiertos (reintento controlado). |
| **Structured Observability** | Sí — estándar de producción | Logs JSON con `stage`, `provider`, `model`, `errorCode`, `detail`, `circuitOpen`, `durationMs` para diagnosticar fallos en minutos. |

---

## 8. Verificación ejecutada

- **Pruebas unitarias (`node:test`)**: **28/28 en verde** (`src/game/engine.test.ts` y `src/game/llmFallback.test.ts`), incluyendo 3 nuevas pruebas para:
  - `ProviderCircuitBreaker` (apertura tras 2 fallos, salto en cooldown y recuperación *half-open*).
  - Corte limpio por presupuesto agotado (`deadline_exhausted`).
  - Envío de `reasoning_effort: "low"` / `max_tokens: 8192` en Groq y reporte `truncated_json(finish=length)`.
- **Build y tipos**: `vite build` y `tsc --noEmit` sin errores.
- **Bundles serverless (`esbuild`)**: `api/questions/generate.ts` y `api/tts.ts` compilados correctamente.
- **Revisión en navegador (`playwright-cli`)**: inicio en oscuro/claro, partida iniciada con opciones `A–D`, enlace `norkadev` en footer y 0 errores / 0 advertencias en consola.

---

## 9. Backlog honesto de mejoras opcionales

Si en el futuro quieres seguir puliendo el portafolio:
1. Unificar `toTopicSlug` (hoy existe tanto en `src/App.tsx` como en `api/_lib/http.ts`).
2. Extraer el formulario de tema personalizado y el botón principal repetidos dentro de `src/components/title/TopicSelector.tsx`.
3. Separar los paneles de Pista (`hintVisible`) y Encuesta (`audiencePoll`) de `src/components/GameScreen.tsx`.
4. Valorar fijar un modelo gratuito rápido específico en OpenRouter (`OPENROUTER_MODEL`) en lugar del router aleatorio `openrouter/free`.
