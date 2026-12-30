# Publicar

1. Copiá `tools/ac-003.txt` con el número nuevo y completá los datos en los dos idiomas. `Etiqueta:` (opcional) define el texto que acompaña al número, por ejemplo "AC-003 / AWS Networking".
2. En la línea `PDF:` poné la ruta del archivo.
3. Desde la raíz del repo: `node tools/publish.mjs tools/ac-004.txt`
4. Revisá en local y publicá con los comandos que imprime el script.

Genera las páginas en inglés y español, la portada (primera página del PDF, solo en macOS), la tarjeta en el inicio y las entradas del sitemap. Los dos idiomas descargan el mismo PDF. Si tenés cambios sin commitear, resolvelos antes para no mezclarlos.
