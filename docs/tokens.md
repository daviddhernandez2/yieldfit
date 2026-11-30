# Tokens de diseño: de dónde salen y cómo se cambian

[← Índice](README.md)

Los tokens son los valores con nombre del diseño: colores, espacios, radios, tamaños y pesos de
letra, sombras y transiciones (`color-accent`, `space-md`, `radius-sm`…). La web y la app móvil
usan **los mismos**, y hay un solo original.

## De dónde salen

```mermaid
flowchart LR
    DS["Design system<br/>(artefacto de claude.ai)<br/>ORIGINAL"] -->|"se descarga"| J["compartido/tokens.json"]
    J -->|"se copia a mano<br/>(la prueba lo vigila)"| CSS["client/src/styles/variables.css<br/>(web)"]
    J -->|"npm run tokens<br/>(script)"| APP["mobile/src/tema/tokens.js<br/>(app)"]
```

1. **El original es el design system** del artefacto de claude.ai (CLAUDE.md, sección Diseño;
   DECISIONS 0047). Ahí se diseña y se aprueba cualquier cambio.
2. **`compartido/tokens.json`** es su exportación (`project/tokens.json` del artefacto), copiada en
   el repo para que la web y la app la lean sin depender del artefacto.
3. **Web:** `variables.css` lleva los mismos valores como variables CSS. Se copia a mano (tiene
   comentarios y variables propias de maqueta que no son del design system), pero la prueba
   `compartido/tokens.test.js` falla si un valor no coincide con `tokens.json`.
4. **App:** `mobile/src/tema/tokens.js` lo **genera un script** (`compartido/generarTokens.js`) con
   los valores convertidos a React Native (tema Premium, números en vez de `rem` y `px`, nombres en
   camelCase). No se edita a mano: la misma prueba falla si no está generado desde el
   `tokens.json` actual.

Las variables de maqueta de la web que no son del design system (`--ancho-pagina`,
`--widget-relleno`…) viven solo en `variables.css`.

## Cómo se cambia un token

1. **Diseño:** cambiar el token en el design system y que David lo apruebe (como cualquier cambio
   de diseño).
2. **Descargar** `project/tokens.json` del artefacto y sustituir `compartido/tokens.json`.
3. **Web:** cambiar el mismo valor en `client/src/styles/variables.css`.
4. **App:** desde `mobile/`, `npm run tokens`.
5. **Probar:** `node compartido/tokens.test.js` tiene que decir `TODO CORRECTO`. Si falla, dice qué
   token no coincide y dónde.
6. Un solo commit con los tres archivos (`tokens.json`, `variables.css` y `mobile/src/tema/tokens.js`).

Un token **nuevo** sigue el mismo camino; si la app lo necesita con otro nombre o en otro formato,
se cambia `compartido/tokens.js` (la conversión), nunca el archivo generado.
