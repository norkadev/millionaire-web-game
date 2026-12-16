# Guía de despliegue en Vercel (Plan Hobby)

Esta guía explica cómo desplegar **Interview Millionaire** en una cuenta gratuita de **Vercel Hobby** usando el frontend estático de **Vite** y la función serverless en `api/questions/generate.ts`.

## 1. Arquitectura en Vercel

- **Frontend estático (`dist/`):** Vite compila la aplicación React y copia automáticamente los recursos de `public/` dentro de `dist/`. Vercel entrega esos archivos directamente desde su CDN global (**no** se usa `express.static`).
- **Función serverless (`api/questions/generate.ts`):** Vercel detecta automáticamente los archivos dentro de `api/` y publica `POST /api/questions/generate` como función Node.js serverless (sin Express).
- **Enrutamiento SPA (`vercel.json`):** Todas las rutas que no empiezan por `/api/` se reescriben hacia `/index.html`, evitando errores `404` al recargar la página. Se mantiene el **tiempo límite (timeout) por defecto de Vercel**.

> **Nota sobre `public/` vs `dist/`:** No necesitas copiar ni mover el build a `public/`. Vite usa `public/` como carpeta de recursos estáticos de entrada y genera la salida final en `dist/`, que ya está declarada como `outputDirectory` en `vercel.json`.

## 2. Requisitos previos

- El código subido a tu repositorio de **GitHub**.
- Una cuenta en **Vercel** (plan **Hobby**).
- Una clave válida de **Gemini API** (`GEMINI_API_KEY`).

## 3. Paso a paso para desplegar

1. Inicia sesión en [vercel.com](https://vercel.com) y haz clic en **Add New → Project**.
2. Importa tu repositorio de **GitHub** de *Interview Millionaire*.
3. Verifica la configuración detectada (respaldada por `vercel.json`):
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Antes de desplegar, abre la sección **Environment Variables** y agrega:
   - **Name:** `GEMINI_API_KEY` (proveedor principal y voz TTS)
   - **Value:** tu clave privada de Gemini API
   - **Environments:** marca `Production`, `Preview` y `Development` según necesites.
   - *Importante:* nunca antepongas `VITE_` a ninguna clave; así se mantienen exclusivamente en el servidor.

   **Proveedores de respaldo gratuitos opcionales (orden fijo: `Gemini → Groq → OpenRouter`):**
   Solo se activan los que tengan clave configurada; si Gemini llega a su límite de cuota (`429`) o falla, el endpoint salta automáticamente al siguiente proveedor disponible (tanto para el filtro de seguridad como para la generación de preguntas):

   | Variable | Proveedor | Modelo por defecto (opcional) |
   | --- | --- | --- |
   | `GROQ_API_KEY` | Groq (`api.groq.com`) | `GROQ_MODEL=openai/gpt-oss-120b` |
   | `OPENROUTER_API_KEY` | OpenRouter (`openrouter.ai`) | `OPENROUTER_MODEL=openrouter/free` |

   También puedes sobrescribir el modelo de Gemini con `GEMINI_MODEL`. La respuesta JSON de `POST /api/questions/generate` incluye `provider`, `model` y `usedFallback` (y se registra un log breve en los logs de Vercel sin exponer claves ni prompts).
5. Haz clic en **Deploy** y espera a que termine la compilación.

## 4. Verificación posterior al despliegue

Una vez que Vercel te entregue la URL de producción (`https://tu-proyecto.vercel.app`), comprueba que todo responde correctamente:

### Comprobar la interfaz
- Abre la URL en el navegador, selecciona una categoría/tema e inicia una partida.
- Debes ver el *skeleton* de carga y, en pocos segundos, 10 preguntas generadas en vivo.

### Comprobar el endpoint serverless (`curl`)

1. **Método no permitido (`405`):**
   ```bash
   curl -i https://tu-proyecto.vercel.app/api/questions/generate
   ```
   Debe responder `405 Method Not Allowed` con `Allow: POST`.

2. **Rechazo rápido de tema inválido (`400`):**
   ```bash
   curl -i -X POST https://tu-proyecto.vercel.app/api/questions/generate \
     -H "Content-Type: application/json" \
     -d '{"category":"General","topic":"aaaaaaaa","language":"es"}'
   ```
   Debe responder `400 Bad Request` en menos de 1 segundo con `"code":"INVALID_TOPIC"`.

3. **Generación real de preguntas (`200`):**
   ```bash
   curl -s -X POST https://tu-proyecto.vercel.app/api/questions/generate \
     -H "Content-Type: application/json" \
     -d '{"category":"Programming Languages","topic":"Java","language":"es"}' | head -c 300
   ```
   Debe responder `200 OK` con el objeto JSON que contiene el arreglo `questions`.

## 5. Desarrollo local

Tienes dos formas de probar la aplicación en tu equipo (con `GEMINI_API_KEY` definida en tu `.env` local):

- **Modo rápido con Vite (`npm run dev`):**
  ```bash
  npm install
  cp .env.example .env
  # Edita .env y agrega tu GEMINI_API_KEY
  npm run dev
  ```
  El archivo `vite.config.ts` incluye un adaptador ligero **solo para desarrollo** que ejecuta `api/questions/generate.ts` en `http://localhost:3000`. Este adaptador se ignora por completo al compilar (`npm run build`).

- **Simulando el entorno de Vercel (`vercel dev`):**
  ```bash
  npx vercel dev
  ```
  Útil si quieres probar la ejecución exacta del runtime serverless y las reglas de `vercel.json` antes de hacer push.

## 6. Códigos de error y solución rápida

| Código HTTP | `code` | Causa y solución |
| --- | --- | --- |
| `400` | `INVALID_TOPIC` / `INVALID_CATEGORY` | La entrada está vacía, no tiene sentido o es demasiado rara. Prueba con un tema técnico o práctico real. |
| `400` | `UNSAFE_TOPIC` | El filtro de seguridad bloqueó un tema que puede atentar contra la integridad o el bienestar humano. |
| `400` | `INVALID_JSON` | El cuerpo enviado no es un objeto JSON válido. |
| `403` | `API_KEY_INVALID` | `GEMINI_API_KEY` es incorrecta o fue revocada. Actualízala en **Project Settings → Environment Variables** y vuelve a desplegar (**Redeploy**). |
| `405` | `METHOD_NOT_ALLOWED` | El endpoint solo acepta peticiones `POST`. |
| `413` | `PAYLOAD_TOO_LARGE` | El cuerpo supera el límite permitido de 16 KB. |
| `429` | `QUOTA_EXCEEDED` | Se alcanzó la cuota o el límite de peticiones de tu clave de Gemini API. |
| `503` | `MISSING_API_KEY` | Falta configurar `GEMINI_API_KEY` en Vercel. Agrégala y haz **Redeploy**. |
| `504` | `TIMEOUT` | La generación tardó demasiado. Intenta nuevamente; el filtro interno corta intentos lentos a los 20 s. |

## 7. Actualizaciones futuras

Cada vez que hagas `git push` a tu rama principal en GitHub, Vercel volverá a compilar `dist/` y actualizará la función `api/questions/generate.ts` automáticamente. Si modificas variables de entorno, recuerda ejecutar un **Redeploy** manual desde el panel de Vercel para que el cambio aplique.
