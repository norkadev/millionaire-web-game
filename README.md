# Interview Millionaire

Juego de trivia interactivo inspirado en *¿Quién quiere ser millonario?*, diseñado para practicar conceptos técnicos y habilidades prácticas con preguntas generadas en vivo.

> Proyecto personal de portafolio, sin fines comerciales.

## Características principales

- **Categorías y temas dependientes:**
  - **Lenguajes de Programación:** Java, Python, TypeScript
  - **Frameworks:** React, Spring Boot
  - **Bases de Datos:** SQL & PostgreSQL,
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

## Uso y licencia

Este proyecto fue desarrollado exclusivamente con fines **personales, educativos y de portafolio**. No tiene fines comerciales ni está afiliado ni respaldado por el programa *Who Wants to Be a Millionaire* / *¿Quién quiere ser millonario?*.
