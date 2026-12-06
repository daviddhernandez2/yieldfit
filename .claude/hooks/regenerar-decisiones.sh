#!/bin/bash
# Hook PostToolUse: Claude Code lo ejecuta después de cada Edit/Write.
# Recibe por stdin un JSON con la herramienta usada y su input; de ahí sacamos qué fichero se tocó.
archivo=$(python3 -c 'import json,sys; print(json.load(sys.stdin).get("tool_input",{}).get("file_path",""))')

# Solo regeneramos si el fichero editado es DECISIONS.md: el resto de ediciones no nos interesan
# y así el hook no añade tiempo a cada cambio de código.
case "$archivo" in
  */DECISIONS.md)
    # CLAUDE_PROJECT_DIR = raíz del repo (la pone Claude Code). El script recibe la raíz como argumento.
    script="$CLAUDE_PROJECT_DIR/docs/_herramientas/generar-decisiones.py"
    # El script y las notas generadas son solo locales (.gitignore, "solo en su ordenador").
    # En un clon nuevo o en la nube no existe: el hook no hace nada en vez de dar error.
    [ -f "$script" ] || exit 0
    python3 "$script" "$CLAUDE_PROJECT_DIR"
    estado=$?
    # PostToolUse se ejecuta con la edición ya hecha: no puede bloquearla.
    # Si el script falla (código ≠ 0), devolvemos ese código para que Claude Code
    # muestre un aviso visible. El 2 se evita porque tiene un significado especial
    # en los hooks (le pasa el error a Claude como instrucción); lo convertimos en 1.
    [ "$estado" -eq 2 ] && estado=1
    exit $estado
    ;;
esac
# Cualquier otro fichero: no hacemos nada.
exit 0
