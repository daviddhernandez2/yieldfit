# Avisos de terceros

Yield Fit incluye código copiado y modificado de otros proyectos. Este archivo recoge sus avisos
de copyright y de licencia, tal como esas licencias exigen. Las dependencias instaladas con npm
traen su propia licencia en `node_modules` y no se repiten aquí, salvo las fuentes Geist: van
dentro de la app y su licencia (OFL) pide acompañarlas del aviso.

## React Bits

- **Proyecto:** React Bits, de David Haz. https://reactbits.dev ·
  https://github.com/DavidHDev/react-bits
- **Componentes:**
  - `client/src/components/Dither/` (`Dither.jsx`, `Dither.css`)
  - `client/src/components/DarkVeil/` (`DarkVeil.jsx`; su `.css` se eliminó por no usarse)
  - `mobile/src/portada/shaderDither.js`: el shader de Dither adaptado a la app (bloque 12c, paso
    11, 2026-12-02), a partir de la copia de la web; lo dibuja `mobile/src/portada/Dither.jsx`
- **Copiados el:** 2026-07-07. Se modificaron después; los cambios están en la cabecera de cada
  `.jsx` (y de `shaderDither.js`).
- **Licencia:** MIT + Commons Clause License Condition v1.0. Se puede usar como parte de una
  aplicación, también comercial, pero **no se pueden vender, sublicenciar ni redistribuir los
  componentes por separado**.

Texto de la licencia en la versión vigente cuando se copiaron los componentes (commit `ecdd797`
del repositorio de React Bits):

```text
MIT + Commons Clause License Condition v1.0

Copyright (c) 2026 David Haz

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, and distribute the Software **as part of an application, website, or product**, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

## Commons Clause Restriction

You may use this Software, including for any commercial purpose, **so long as you do not sell, sublicense, or redistribute the components themselves-whether alone, in a bundle, or as a ported version.**

## No Warranty

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Fuentes Geist y Geist Mono

- **Proyecto:** Geist, de The Geist Project Authors (Vercel). https://github.com/vercel/geist-font
- **Dónde se usan:**
  - **Web:** paquetes npm `@fontsource-variable/geist` (5.2.9) y `@fontsource-variable/geist-mono`
    (5.2.7), en `woff2`; se importan en `client/src/main.jsx`.
  - **App móvil:** paquetes npm `@expo-google-fonts/geist` y `@expo-google-fonts/geist-mono`, en
    TTF (la versión de Google Fonts); se cargan en `mobile/app/_layout.jsx` y van dentro de la app.
  - No hay archivos de fuente en el repo: vienen con esos paquetes.
- **Licencia:** SIL Open Font License 1.1 (OFL). Se pueden usar e incluir dentro de una aplicación,
  también comercial, siempre que se acompañen de este aviso y de la licencia; lo que no se permite
  es vender las fuentes por separado. El código de los paquetes de Expo es MIT.

Texto de la licencia (el mismo para Geist y Geist Mono):

```text
Copyright 2024 The Geist Project Authors (https://github.com/vercel/geist-font.git)

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
https://openfontlicense.org


-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded, 
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
```
