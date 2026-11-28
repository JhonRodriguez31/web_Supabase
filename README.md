# Dashboard de fotos de Supabase

## Requisitos

- Node.js 22.12.0 o posterior.
- npm incluido con Node.js.

## Ejecutar en local

1. Revisa las variables de `.env` (se proporciona `.env.example` como referencia).
2. Instala las dependencias:

   ```sh
   npm install
   ```

3. Inicia el servidor de desarrollo:

   ```sh
   npm run dev
   ```

4. Abre la URL que imprime Vite, normalmente `http://127.0.0.1:5173`.

## Cloudflare Pages

- Comando de build: `npm run build`
- Directorio de salida: `dist`
- Configura Node.js 22.12.0 o posterior en el entorno de build.
- Define las variables `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` y `VITE_SUPABASE_BUCKET` en la configuración del proyecto.

La publishable key se usa en el cliente del navegador. No configures una secret key en variables `VITE_*` ni la incluyas en el frontend. Para listar y leer objetos, configura las Policies de Storage necesarias en Supabase.
# Web_SUPA_PHOTOS

# Comandos Rasberry PI

## 1. MPU6050 — Movimiento y giroscopio
   ```sh
  cd ~/biomed/mpu6050
   python3 prueba_mpu6050.py
   ```
## 2. MAX30102 — Pulso cardíaco
   ```sh
cd ~/biomed/max30102
python3 max30102_bpm_mejorado.py
   ```
## 3. Cámara USB — Capturar fotografía
   ```sh
cd ~/biomed/camara
python3 captura.py
   ```
Para comprobar que se guardó:



### Verificar fotos guardadas NUEVO
cd ~/biomed/camara
nano registrar_persona.py
python3 registrar_persona.py

cd ~/biomed/camara
ls -lh fotos/
ls -lh registros/ 