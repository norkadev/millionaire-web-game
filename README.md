# Interview Millionaire

Juego de trivia interactivo inspirado en *¿Quién quiere ser millonario?*, diseñado para practicar conceptos técnicos y habilidades prácticas con preguntas generadas en vivo.

> Proyecto personal de portafolio, sin fines comerciales.

## Características principales

- **Categorías y temas dependientes:**
  - **Lenguajes de Programación:** Java, Python, TypeScript
  - **Frameworks:** React, Spring Boot
  - **Bases de Datos:** SQL & PostgreSQL, Redis & Caching
  - **IA y Recuperación:** RAG & Embeddings, LLM Engineering
- **Temas y categorías personalizadas:**
  - **Proponer tema:** genera 10 preguntas nuevas dentro de la categoría seleccionada (por ejemplo, `C#`, `Go`, `Rust`, `MongoDB`, `Entity Framework`).
  - **+ Otra categoría:** permite crear cualquier categoría y tema técnico o práctico seguro (por ejemplo, mecánica, cocina, pastelería, electrónica o redes). Si la categoría se deja vacía, se usa `"General"`.
- **Aleatoriedad en cada partida:** todas las partidas —incluidos los 9 temas predefinidos y cada **Jugar de nuevo**— generan 10 preguntas nuevas en vivo con progresión de dificultad (`Básico` → `Intermedio` → `Avanzado`).
- **Moderación y validación rápida:**
  - Rechazo inmediato de entradas vacías, sin sentido o repetitivas.
  - Filtro previo de seguridad que bloquea temas que atenten contra la integridad o el bienestar de las personas y temas no válidos, sin reintentos innecesarios.
- **Mecánicas clásicas del programa:**
  - Escalera de premios de 10 niveles (`100` a `100,000` pts) con seguros en **Q4 (1,000 pts)** y **Q7 (10,000 pts)**.
  - 3 comodines de un uso por partida: **50:50**, **Pista** y **Público**.
  - Explicación detallada al revelar cada respuesta, ejemplos de código cuando el tema lo requiere y enlace a documentación de referencia.
  - Efectos de sonido (Web Audio API) con botón de silencio y confeti en hitos/victoria.
- **Experiencia de carga y controles:**
  - *Skeleton* de carga con el mismo formato del panel de pregunta y respuestas, contador de segundos y botón **Cancelar**.
  - Selector de idioma (`ES`/`EN`) en la pantalla de inicio y resumen (se oculta durante la partida activa para mantener coherencia con el idioma en que se generaron las preguntas).
  - Modo oscuro y modo claro.
  - Logros y mejor puntaje guardados localmente en el navegador (`localStorage`).
- **Atajos de teclado:**
  - `Enter` / `Espacio`: iniciar partida en la pantalla principal o pasar a la siguiente pregunta tras revelar la respuesta.
  - `A`–`D` o `1`–`4`: seleccionar una opción.

## Stack tecnológico

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, Motion, Canvas Confetti
- **Backend:** Función serverless de Node.js para Vercel (`api/questions/generate.ts`) + `@google/genai` (llamadas a Gemini exclusivamente del lado del servidor)
- **Pruebas unitarias:** `node:test` + `tsx`

## Requisitos previos

- **Node.js** (recomendado v22+)
- Una clave válida de **Gemini API** (`GEMINI_API_KEY`)

## Instalación y ejecución local

1. Clona el repositorio e instala las dependencias:

   ```bash
   git clone <URL_DE_TU_REPOSITORIO>
   cd <NOMBRE_DE_LA_CARPETA>
   npm install
   ```

2. Crea un archivo `.env` en la raíz a partir de `.env.example`:

   ```bash
   cp .env.example .env
   ```

   Configura tu clave de API en `.env`:

   ```env
   GEMINI_API_KEY="TU_CLAVE_DE_GEMINI"
   ```

3. Inicia el entorno de desarrollo (interfaz Vite + adaptador local para `api/questions/generate.ts` en el puerto `3000`):

   ```bash
   npm run dev
   ```

   *(Opcionalmente, si prefieres emular el runtime exacto de Vercel, ejecuta `npx vercel dev`.)*

4. Abre `http://localhost:3000` en tu navegador.

## Despliegue en Vercel (Hobby)

El proyecto está listo para desplegarse como sitio estático de **Vite** (`dist/`) más una función serverless en **`api/questions/generate.ts`** (sin Express). Consulta la guía paso a paso en [`VERCEL-DEPLOY.md`](./VERCEL-DEPLOY.md).

## Scripts disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Inicia Vite en desarrollo (`http://localhost:3000`) ejecutando `api/questions/generate.ts` mediante un adaptador solo local |
| `npm run build` | Compila el sitio estático de producción en `dist/` |
| `npm start` | Previsualiza el build estático de `dist/` (`vite preview` en el puerto `3000`) |
| `npm run lint` | Ejecuta la verificación de tipos con TypeScript (`tsc --noEmit`) |
| `node --import tsx --test src/game/engine.test.ts` | Ejecuta las pruebas unitarias del motor y validadores |

## Endpoint del servidor

### `POST /api/questions/generate`

Valida la categoría y el tema en servidor y genera un mazo de 10 preguntas en el idioma solicitado.

**Cuerpo de ejemplo:**

```json
{
  "category": "Programming Languages",
  "topic": "Rust",
  "language": "es"
}
```

**Respuestas principales:**

- `200 OK`: `{ category, topic, language, questions }` (10 preguntas validadas).
- `400 Bad Request`: tema o categoría inválidos (`INVALID_TOPIC`, `INVALID_CATEGORY`), JSON inválido (`INVALID_JSON`) o bloqueados por seguridad (`UNSAFE_TOPIC`).
- `403 Forbidden`: clave de API inválida (`API_KEY_INVALID`).
- `405 Method Not Allowed`: método HTTP distinto a `POST` (`METHOD_NOT_ALLOWED`).
- `413 Payload Too Large`: el cuerpo supera el límite de 16 KB (`PAYLOAD_TOO_LARGE`).
- `429 Too Many Requests`: límite de cuota alcanzado (`QUOTA_EXCEEDED`).
- `503 Service Unavailable`: falta `GEMINI_API_KEY` (`MISSING_API_KEY`) o alta demanda temporal del modelo (`MODEL_BUSY`).
- `504 Gateway Timeout`: tiempo de generación agotado (`TIMEOUT`).

## Estructura del proyecto

```text
├── api/
│   └── questions/
│       └── generate.ts        # Función serverless Vercel (POST /api/questions/generate) + filtro de seguridad
├── vercel.json                # Configuración de Vite estático y reescritura SPA excluyendo /api/*
├── vite.config.ts             # Configuración de Vite + adaptador dev-only para /api/questions/generate
├── VERCEL-DEPLOY.md           # Guía detallada de despliegue en Vercel (plan Hobby)
├── index.html                 # Punto de entrada HTML
├── .env.example               # Plantilla de variables de entorno
└── src/
    ├── App.tsx                # Estado general, flujo de pantallas y llamadas a la API
    ├── index.css              # Estilos globales y Tailwind CSS v4
    ├── components/
    │   ├── BrandMark.tsx      # Logotipo geométrico del juego
    │   ├── GameHeader.tsx     # Cabecera con logros, sonido, tema, idioma y salir
    │   ├── GameScreen.tsx     # Escenario de juego, comodines, explicaciones y errores
    │   ├── PrizeLadder.tsx    # Escalera de 10 niveles con seguros Q4 y Q7
    │   ├── QuestionSkeleton.tsx # Loader skeleton con temporizador y cancelar
    │   ├── RichText.tsx       # Renderizado seguro de código en línea (`...`)
    │   ├── StudioBackdrop.tsx # Fondo atmosférico oscuro/claro
    │   ├── SummaryScreen.tsx  # Resumen final, récord y logros desbloqueados
    │   └── TitleScreen.tsx    # Configuración inicial de categoría y tema
    └── game/
        ├── audio.ts           # Efectos de sonido sintetizados con Web Audio API
        ├── customDeck.ts      # Validación de entradas, URLs seguras y mazos generados
        ├── engine.ts          # Lógica pura: escalera, 50:50, público, logros y parser
        ├── engine.test.ts     # Pruebas unitarias
        ├── questions.ts       # Catálogo de categorías, temas y logros
        └── types.ts           # Tipos TypeScript compartidos
```

## Notas de seguridad y privacidad

- La clave `GEMINI_API_KEY` se usa únicamente en el servidor (`api/questions/generate.ts`) y nunca se envía al navegador.
- No se almacenan cuentas ni datos en bases de datos externas; el nombre del jugador, récord, logros y preferencias se guardan únicamente en el `localStorage` del navegador.
- Las URLs de referencia se sanitizan para permitir únicamente protocolos `http:` y `https:`.

## Uso y licencia

Este proyecto fue desarrollado exclusivamente con fines **personales, educativos y de portafolio**. No tiene fines comerciales ni está afiliado ni respaldado por el programa *Who Wants to Be a Millionaire* / *¿Quién quiere ser millonario?*.
