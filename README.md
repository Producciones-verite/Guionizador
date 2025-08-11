# EEVI — Generador de Guiones (Syd Field + Corto)

Proyecto React (Vite) listo para deploy en **Render** como **Static Site** o como **Web Service**.

## 🧰 Requisitos
- Node 18+

## ▶️ Desarrollo local
```bash
npm install
npm run dev
```
Abrir: http://localhost:5173

## 🏗️ Build
```bash
npm run build
npm run preview
```

## 🚀 Deploy en Render (Static Site)
1. Crear nuevo **Static Site** desde tu repo.
2. **Build Command**: `npm install && npm run build`
3. **Publish Directory**: `dist`
4. Deploy.

## 🚀 Deploy en Render (Web Service)
1. Crear **Web Service** desde tu repo.
2. **Build Command**: `npm install && npm run build`
3. **Start Command**: `npm start` (sirve `dist/` con Express en `server.js`)
4. **PORT** se inyecta por Render automáticamente.

## 📝 Exportación de TXT/PDF
- El botón **Descargar TXT** genera un `.txt` real usando `Blob` + `download` (no requiere backend).
- **Descargar PDF** usa `jsPDF` con tipografía Courier simulada.

## 🧩 Features
- Largometraje / Cortometraje (estructura adaptada)
- Logline, Personajes, Escaleta (beats), Actos, Escenas
- Alertas de coherencia (Syd Field)
- Modal de confirmación antes de avanzar
- Estilo *liquid glass* simple

> Si quieres persistencia de proyectos (cargar/guardar JSON), avísame y agrego almacenamiento local o endpoints.
