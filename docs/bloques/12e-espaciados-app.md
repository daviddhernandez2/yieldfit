# Bloque 12e — Espaciados de la app como la web

[← Índice](../README.md)

Estado: **en curso** (desde 2026-12-04). Viene del [12c](12c-app-como-la-web.md), que dejó en la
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

Se completan al avanzar el bloque.
