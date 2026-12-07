---
id: "12e"
titulo: "Espaciados de la app como la web"
estado: cerrado
orden:
inicio:
cierre: 2026-12-04
tags: [bloque]
---
# Bloque 12e — Espaciados de la app como la web

[← Índice](../README.md)

Estado: **cerrado** (2026-12-04): la app con los espaciados, el catálogo y el botón primario de la
web, en TestFlight en la compilación 4 ([0065](../../DECISIONS.md)). Viene del [12c](12c-app-como-la-web.md), que dejó en la
app todo lo que tiene la web. Va antes del [12b](12b-app-android.md) (decisión de David,
2026-12-04).

## Qué se quiere (David, 2026-12-04)

La app tiene que tener los mismos espaciados que la web: hoy hay sitios donde todo se ve muy
pegado. David marcó dos ejemplos en la sesión activa:

- el crono de la cabecera tiene espacio de más a los lados;
- la pastilla del RPE va pegada a la fila de la serie.

## Enfoque

La app ya usa casi siempre los tokens (`tokens.espacio`): 328 usos frente a 37 valores sueltos. El
fallo no es la falta de tokens, sino que en muchos sitios se eligió uno más pequeño que el de la
web. Por eso no se tocan los valores de los tokens (eso cambiaría también la web y el design
system), sino qué token usa cada sitio de la app.

1. **Medir antes de cambiar:** la web a 390 px con la cuenta del seed y la app en el simulador con
   los mismos datos, pantalla a pantalla. Se miden el margen de página, la cabecera, el relleno de
   las tarjetas y los huecos entre tarjetas, filas y botones. La referencia son los CSS de la web y
   el design system.
2. **Primero lo común** (pantalla, cabecera, tarjeta, fila de lista y grupo de botones), después lo
   propio de cada pantalla.
3. **Sin valores sueltos** donde la web usa un token.

**Descartado:** subir los valores de los tokens (afectaría a la web) y retocar a ojo sin medir.

## Pasos

### 1. Los espaciados de la web (2026-12-04)

Medido con la web a 402 px (el ancho del iPhone 16 Pro) y la app en el simulador, con la cuenta del
seed. Las medidas comunes van en `MAQUETA` (`mobile/src/tema/index.js`), no sueltas en cada pantalla:

| Medida | Web | App antes | App ahora |
|---|---|---|---|
| Margen de página | 24 (`.main` de Layout) | 16 | `MAQUETA.margen` (24) |
| Entre secciones de una página | 24 (`.page`) | 12–16 | `MAQUETA.secciones` (24) |
| Entre tarjetas de una lista | 16 | 8–12 | `MAQUETA.tarjetas` (16) |
| Formularios de rutina y grupo | 32 entre secciones, 16 dentro | 24 y 8 | `MAQUETA.formulario` y `MAQUETA.seccion` |

Además:

- **Sesión:** el crono pierde el ancho mínimo de 110 (era para la cifra de 24 px de la web; con la de
  16 sobraba hueco a los lados) y lleva el relleno de la web (8 y 16). La pastilla del RPE tiene 8
  por encima: antes tocaba la fila, y se notaba con la serie hecha (fondo verde). Los bloques de
  debajo de la lista suman su margen para llegar a los huecos de la web (24 y 40).
- **ListaOrdenable:** 16 entre filas (la sesión y el editor de rutinas), como la web.
- **Perfil:** 8 entre las filas de datos (`.detailsList`).
- **Filas de Ejercicios y del buscador del catálogo:** 16 arriba y abajo, como en la web.

Las barras flotantes (pestañas, MiniSesión, descanso) siguen a 16 del borde, como en la web.

### 2. El catálogo del buscador en una tarjeta (2026-12-04)

En la web, el catálogo (ExercisePicker) es una tarjeta de cristal con líneas entre filas; en la app
eran filas sueltas. `BuscadorEjercicios` (Elegir, editor de rutinas, grupo y catálogo de widgets)
pinta ahora una sola tarjeta, como la pestaña Ejercicios: el contorno de luz va de esquina a esquina
y eso no se puede repartir entre las filas de una FlatList, así que pasa a una ScrollView (unas
decenas de ejercicios: no hace falta virtualizar). La fila elegida, con fondo verde y sin borde. La
prop `margen` deja que la hoja del catálogo de widgets use su margen de 16.

### 3. El botón primario, con el cristal verde de la web (2026-12-04)

En la web, el primario (`.primary` de Button) se ve verde oscuro, más claro arriba, aunque su
cristal (`color-action-glass`) es casi negro: el degradado verde del borde (`color-action-border`)
ocupa todo el botón por debajo, y el cristal, opaco al 62 %, deja pasar el 38 % (medido: arriba
rgb(32, 102, 58) en la captura frente a (32, 100, 57) calculado). En la app, el degradado solo era
el trazo del borde y el interior quedaba casi negro. `Boton` pinta ahora las mismas capas: el
degradado entero, el cristal a 1 px del borde y, al pulsar, el relleno verde.
