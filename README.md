# Confirmación de Rutinas — Escorial

App para registrar confirmaciones de las 8 rutinas de gestión (CDP, CDR de CDP, Reunión de 5', RDP, 5S, ASAKAI, CDR de CDR, TJI) y feedback aislado con metodología SICA. Guarda el puntaje, la persona evaluada, el sector y las acciones (abierta / en proceso / cerrada), para poder ver la evolución de cada persona en el tiempo.

## Estructura

```
index.html      → estructura y contenedor de la app
styles.css      → estilos (encabezado azul Escorial, Arial; paleta propia de cada rutina)
app.js          → motor config-driven: las 8 rutinas están definidas como datos, no como código repetido
charts3d.js     → gráficos 3D en SVG de la vista Indicadores (sin librerías externas)
assets/logo.png → logo de Escorial
```

## 1. Base de datos — Supabase

Podés reutilizar el **mismo proyecto de Supabase** que ya armaste para la app de diagnóstico de nivelación (no hace falta crear uno nuevo) — esta app usa una tabla distinta, así que no pisa nada.

En **SQL Editor**, corré:

```sql
create table if not exists confirmaciones (
  id text primary key,
  tipo text not null,
  rutina_codigo text,
  rutina_nombre text,
  fecha date,
  sector text,
  evaluador text,
  evaluado text,
  operacion text,
  turno text,
  items jsonb,
  puntaje_obtenido numeric,
  puntaje_maximo numeric,
  verificacion_final text,
  sica_situacion text,
  sica_impacto text,
  sica_causa text,
  sica_accion text,
  resumen_feedback text,
  aprendizajes text,
  oportunidades_mejora text,
  acciones jsonb,
  created_at timestamptz default now()
);

alter table confirmaciones enable row level security;

create policy "permitir lectura y escritura al anon"
  on confirmaciones
  for all
  to anon
  using (true)
  with check (true);
```

⚠️ Misma nota de seguridad que en la app de diagnóstico: esta política deja la tabla abierta a cualquiera con la URL y la anon key del proyecto (ambas quedan visibles en el código fuente — es así de diseño en Supabase, la protección real la da la política de RLS). Razonable para uso interno; si más adelante lo abrís a más gente, convendría sumar autenticación.

## 2. Cargar las credenciales

Abrí `app.js`, cerca del principio, y reemplazá:

```js
const SUPABASE_URL = 'https://TU-PROYECTO.supabase.co';
const SUPABASE_ANON_KEY = 'TU-ANON-KEY';
```

Por los valores de tu proyecto (Project Settings → API).

## 3. Desplegar

Igual que la otra app: subís estos archivos con la misma estructura relativa a GitHub Pages, Netlify, o el hosting que estés usando.

## Nota pendiente — CDR de ASAKAI (FR-MCO-014)

La planilla original de Asakai mezcla un encabezado tipo Sí/No con categorías (Diseño / Calidad de la ejecución / Efectividad) y un puntaje total de 20 — pero no se pudieron leer los valores máximos por ítem del archivo. Quedó armada **como checklist Sí/No** (interina) en `app.js`, dentro del objeto `RUTINAS.CDR_ASAKAI`.

Si Asakai en realidad se puntúa como las demás CDR (0 a 1 o 0 a 2 por ítem), el cambio es puntual: en `RUTINAS.CDR_ASAKAI`, poner `tipo: 'puntaje'` y convertir cada ítem de texto plano a `{ t: 'texto del ítem', max: 1 }` (o `max: 2`), sumando 20 en total entre los 16 ítems. No hace falta tocar nada más de la app — el motor renderiza automáticamente el selector de puntaje en vez de Sí/No para cualquier rutina marcada `tipo: 'puntaje'`.

## Cómo agregar o modificar una rutina

Todo está en el objeto `RUTINAS` al principio de `app.js`. Cada rutina es una entrada con:
- `codigo`, `nombre`
- `tipo`: `'checklist'` (Sí/No) o `'puntaje'` (0 a `max` por ítem)
- `rolEvaluador` / `rolEvaluado`: las etiquetas que se muestran en el formulario (ej. "Líder" / "Operador")
- `pideOperacion` / `pideTurno`: `true` si esa rutina necesita esos campos extra en el encabezado (como CDP y TJI)
- `preguntaFinal`: una pregunta Sí/No de cierre, aparte de las categorías (la usa TJI)
- `extra`: `true` si suma los tres campos extra de feedback (los usa CDR de CDR)
- `categorias`: array de `{ nombre, items }`, donde cada ítem es un string (checklist) o `{ t, max }` (puntaje)

Agregar una rutina nueva es agregar una entrada más a ese objeto — el resto de la app (formulario, cálculo de puntaje, guardado, dashboard) funciona igual sin tocar nada más.
