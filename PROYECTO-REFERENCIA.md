# Urban Park (React) — Referencia del proyecto

Documento de apoyo para retomar el desarrollo, hacer cambios o presentar el sistema.  
**Ruta del proyecto:** `C:\Users\smith\Desktop\Projects\UrbanPark-React`  
**Última actualización documentada:** octubre 2026 (incluye exportación de comprobante a PDF).

---

## 1. Qué es el sistema

**Urban Park** es una aplicación web de gestión de parqueadero:

- Registro de **ingreso** y **egreso** de vehículos por placa.
- Cobro **por hora** según tipo de vehículo y tarifa vigente al ingreso.
- Panel con vehículos activos, historial, estadísticas del día y edición de tarifas (solo administrador).
- **Comprobante de salida** tras un egreso: imprimir (`window.print`) o **descargar PDF** (jsPDF + html2canvas).
- Autenticación con roles **Administrador** y **Empleado** (JWT).

---

## 2. Arquitectura

```mermaid
flowchart LR
  subgraph cliente
    Vite[React + Vite :5173]
  end
  subgraph api
    Express[Express :3001]
  end
  subgraph datos
    SQL[(SQL Server UrbanParkDb)]
  end
  Vite -->|/api proxy| Express
  Express --> SQL
```

| Capa | Tecnología |
| --- | --- |
| Frontend | React 19, Vite 8, TypeScript, React Router 7 |
| API | Node, Express 5, TypeScript (`server/`) |
| Base de datos | SQL Server — base **`UrbanParkDb`** |
| PDF | **jspdf** + **html2canvas** (cliente) |

El frontend llama a `/api/*`; Vite redirige al puerto **3001** (`vite.config.ts`).

---

## 3. Estructura de carpetas

```
UrbanPark-React/
├── database/
│   └── CreateUrbanParkDb.sql    # Script inicial SSMS
├── server/                      # API REST
│   ├── .env / .env.example
│   └── src/
│       ├── index.ts             # Arranque, CORS, rutas, seed
│       ├── config.ts            # Puerto, JWT, conexión SQL
│       ├── domain.ts            # Tipos y constantes (servidor)
│       ├── parkingBilling.ts    # Horas cobrables, placa, zona horaria CO
│       ├── tariffDefaults.ts
│       ├── db/
│       │   ├── pool.ts          # Pool mssql / msnodesqlv8 (Windows)
│       │   └── seed.ts          # Tarifas demo, usuarios, vehículos demo
│       ├── middleware/auth.ts   # JWT Bearer
│       ├── routes/
│       │   ├── auth.ts
│       │   └── parking.ts
│       └── services/
│           ├── authService.ts
│           └── parkingService.ts
├── src/                         # Cliente React
│   ├── App.tsx                  # Rutas
│   ├── main.tsx
│   ├── index.css                # Estilos globales + ticket + print
│   ├── api/client.ts            # fetch + token en sessionStorage
│   ├── domain/types.ts          # Tipos compartidos (conceptualmente)
│   ├── context/UrbanParkContext.tsx  # Estado global de la app
│   ├── components/
│   │   ├── Layout.tsx
│   │   ├── AlertBanner.tsx
│   │   └── TicketReceipt.tsx    # Comprobante (forwardRef para PDF)
│   ├── pages/
│   │   ├── HomePage.tsx
│   │   ├── LoginPage.tsx
│   │   ├── RegisterPage.tsx
│   │   └── DashboardPage.tsx    # Panel + PDF + imprimir
│   └── services/
│       ├── authService.ts
│       ├── parkingApi.ts
│       ├── parkingService.ts    # Estimados en cliente
│       ├── parkingBilling.ts
│       ├── parkFormat.ts
│       ├── colombiaClock.ts
│       └── exportReceiptPdf.ts  # jsPDF + html2canvas
├── package.json
├── vite.config.ts
├── README.md
└── PROYECTO-REFERENCIA.md       # Este archivo
```

---

## 4. Rutas del frontend

| Ruta | Página | Notas |
| --- | --- | --- |
| `/` | HomePage | Landing, tarifas públicas |
| `/login` | LoginPage | |
| `/registro` | RegisterPage | Alta de empleados |
| `/panel` | DashboardPage | Requiere sesión (`Navigate` a login) |

Estado global: `UrbanParkProvider` en `App.tsx` → hook `useUrbanPark()`.

---

## 5. API REST

Base: `http://localhost:3001` (o mismo origen vía proxy `/api`).

### Público

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/health` | Salud del servicio |
| GET | `/api/public/tariffs` | Tarifas sin login (home) |

### Auth (`/api/auth`)

| Método | Ruta | Auth | Descripción |
| --- | --- | --- | --- |
| POST | `/login` | No | `{ email, password }` → `{ ok, message, token?, user? }` |
| POST | `/register` | No | Registro empleado |
| GET | `/me` | Bearer JWT | Usuario actual |

Token en cliente: `sessionStorage` clave `urbanpark-token` (`src/api/client.ts`).

### Parqueadero (`/api/parking`) — todas requieren JWT

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/dashboard` | `{ now, tariffs, active, history, stats }` |
| POST | `/entry` | `{ plate, type }` |
| POST | `/exit` | `{ plate }` → devuelve `vehicle` con cobro |
| PATCH | `/tariffs/:type` | `{ rate }` — **solo Administrador** |

---

## 6. Base de datos

Script: `database/CreateUrbanParkDb.sql`

### Tablas

- **Users** — Id, FullName, Email, PasswordHash, Role, CreatedAt  
- **Tariffs** — VehicleType (PK), RatePerHour  
- **Vehicles** — movimientos: placa, tipo, EntryTime, ExitTime, RatePerHour, HoursCharged, TotalPaid, Status  

Índice: `IX_Vehicles_Plate_Status` en (Plate, Status).

### Seed automático (al iniciar API)

`server/src/db/seed.ts` (al primer request que llama `prepareApi()`):

- Tarifas por defecto si faltan: Carro 3000, Moto 1500, Bicicleta 500, Camión 6000 (COP/hora).
- Usuarios y vehículos demo **solo** si `SEED_DEMO=true` **y** las tablas están vacías (ver sección 8).
- En producción con `SEED_DEMO=false` (Vercel): no se insertan usuarios demo ni vehículos de ejemplo en cada despliegue.

---

## 7. Reglas de negocio (cobro)

Implementadas en `server/src/parkingBilling.ts` (y parte en cliente para estimados):

- **Placa (ingreso):** formato fijo de **6 caracteres** según tipo (Carro/Camión `AAA000`, Moto `AAA00A`, Bicicleta `BIC001`–`BIC020`); mayúsculas.
- **Placa (egreso):** 3–8 alfanuméricos para placas antiguas ya registradas.
- **Horas cobradas:** diferencia ingreso–egreso, redondeo **hacia arriba** (`Math.ceil`); mínimo **1 hora** si el tiempo es ≤ 0 o muy corto.
- **Total:** `hoursCharged * ratePerHour` (tarifa congelada al ingreso en `Vehicles.RatePerHour`).
- **Zona horaria:** `America/Bogota` (`colombiaNow()` en servidor).
- **Estados:** `En parqueadero` / `Retirado` (constantes en `domain/types.ts` y `server/domain.ts`).

Tipos de vehículo: `Carro`, `Moto`, `Bicicleta`, `Camión`.

---

## 8. Cuentas demo

| Correo | Contraseña | Rol |
| --- | --- | --- |
| `admin@urbanpark.com` | `Admin123!` | Administrador |
| `caja@urbanpark.com` | `Empleado123!` | Empleado |

Documentadas para desarrollo local. En Vercel, `SEED_DEMO=false` impide que la API las cree de nuevo; si `admin@` / `caja@` existen en Supabase, suele deberse a un **seed inicial** (deploy temporal con `SEED_DEMO=true`, pruebas locales con Supabase o inserción manual). Para producción real: rotar contraseñas o reemplazar por cuentas no públicas.

Solo el administrador puede cambiar tarifas (`canEditTariffs` / middleware en PATCH tariffs).

---

## 9. Comprobante e impresión / PDF

### UI

- Componente: `src/components/TicketReceipt.tsx` — muestra placa, tipo, ingreso, egreso, horas, tarifa, total.
- Tras un egreso exitoso, `UrbanParkContext` guarda `receipt` (`vehicle` con status `Retirado`).
- `DashboardPage` muestra la barra con **Descargar PDF** e **Imprimir**.

### Imprimir

- `window.print()` + estilos `@media print` en `src/index.css` (oculta `.no-print`, navbar, panel, etc.).

### PDF (requisito docente)

- Librerías: **`jspdf`** (genera el archivo PDF) y **`html2canvas`** (captura el DOM del ticket).
- Servicio: `src/services/exportReceiptPdf.ts`
- Flujo: `ref` en `<article class="ticket">` → `html2canvas` → imagen PNG → `jsPDF.addImage` → `pdf.save('comprobante-PLACA-FECHA.pdf')`.
- Estado de carga: botón deshabilitado con texto «Generando PDF…».

**Archivos clave si hay que cambiar el PDF:**  
`exportReceiptPdf.ts`, `DashboardPage.tsx` (`onExportPdf`, `receiptRef`), `TicketReceipt.tsx` (ref).

---

## 10. Configuración y ejecución

### Requisitos

- Node.js (npm)
- SQL Server con base `UrbanParkDb` creada (script SQL)
- En Windows: driver ODBC 17 (API usa `msnodesqlv8` + Trusted Connection por defecto)

### Variables (`server/.env`)

Ver `server/.env.example`:

- `PORT=3001`
- `JWT_SECRET=...`
- `DB_SERVER=SmItHy777` (ajustar a tu instancia)
- `DB_NAME=UrbanParkDb`

### Comandos (raíz del proyecto)

```powershell
npm install
cd server; npm install; copy .env.example .env

# Desde la raíz:
npm run dev:all      # Web :5173 + API :3001
npm run dev          # Solo frontend
npm run dev:server   # Solo API
npm run build        # Build producción cliente
npm run lint         # oxlint
```

---

## 11. Flujo de datos (panel)

1. Login → token → `fetchMe` + `fetchDashboard`.
2. Ingreso → `POST /entry` → alerta → refresh dashboard.
3. Egreso → confirmación → `POST /exit` → si OK, `setReceipt(vehicle)` + refresh.
4. Tarifa (admin) → `PATCH /tariffs/:type` → refresh.
5. Refresh automático cada 60 s en dashboard (`setInterval`).

---

## 12. Guía rápida: «¿Dónde cambio X?»

| Cambio deseado | Dónde mirar |
| --- | --- |
| Textos / diseño del comprobante | `TicketReceipt.tsx`, `.ticket*` en `index.css` |
| Botones PDF / imprimir | `DashboardPage.tsx` |
| Lógica PDF (márgenes, calidad) | `exportReceiptPdf.ts` (opciones `html2canvas`, `jsPDF`) |
| Validación ingreso/egreso | `server/services/parkingService.ts` |
| Cálculo de horas / placa | `server/parkingBilling.ts`, `src/services/parkingBilling.ts` |
| Nuevo tipo de vehículo | `VehicleTypes` en `src/domain/types.ts` y `server/domain.ts`, tarifas seed/SQL |
| Permisos | `authService.ts` (cliente), `middleware/auth.ts` y rutas (servidor) |
| Nueva página / ruta | `App.tsx` + nueva page en `src/pages/` |
| Estilos generales | `src/index.css`, `Layout.tsx` |
| Conexión SQL | `server/config.ts`, `server/db/pool.ts` |
| Usuarios iniciales | `server/db/seed.ts` |

---

## 13. Dependencias principales

### Cliente (`package.json`)

- react, react-dom, react-router-dom  
- **jspdf**, **html2canvas**  
- vite, typescript, oxlint, concurrently  

### Servidor (`server/package.json`)

- express, cors, dotenv, jsonwebtoken, bcryptjs  
- mssql, **msnodesqlv8** (Windows / ODBC)  
- tsx (dev)

---

## 14. Notas para mantenimiento

- El bundle del cliente creció por jsPDF; si hace falta optimizar, se puede usar `import()` dinámico solo al pulsar «Descargar PDF».
- No commitear `server/.env` con secretos reales.
- Proyecto relacionado histórico: nombre de BD antigua `ParkSmartReactDb` → ahora **`UrbanParkDb`** (ver `README.md`).

---

## 15. Checklist de prueba manual

- [ ] API arranca y conecta a SQL (`/api/health`)
- [ ] Login admin y empleado
- [ ] Ingreso placa nueva / duplicada activa (error esperado)
- [ ] Egreso con comprobante visible
- [ ] Descargar PDF y abrir archivo
- [ ] Imprimir (vista previa limpia)
- [ ] Empleado no puede guardar tarifas
- [ ] Admin sí puede cambiar tarifa
- [ ] Stats del día tras egresos

---

*Generado como referencia interna del proyecto Urban Park — React.*
