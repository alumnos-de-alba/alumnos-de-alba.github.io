# Alumnos de Alba

Web no oficial de los alumnos de lenguaje musical de la Escuela Municipal de Música Manuel Vázquez Montalbán (Madrid). Se publica gratis con GitHub Pages en https://alumnos-de-alba.github.io

## Cómo actualizarla

Todo el contenido está en dos sitios: la carpeta `contenido/` (textos en Markdown) y el archivo `datos/sitio.json` (fechas, fichas y novedades). No hace falta tocar el código.

| Quiero… | Edito… |
|---|---|
| Añadir una clase nueva | `contenido/temario.md`: copia una sección `## Clase N · Martes …`, pégala **arriba del todo** y cambia el texto. La línea `- **Tarea:** …` es la que sale en la portada como tarea pendiente. |
| Añadir una audición | `contenido/audiciones.md`: añade una sección `## Título` arriba del todo. |
| Añadir una palabra al glosario | `contenido/glosario.md`: añade una línea `- **Palabra.** Definición. *Clase N · Más en: Título de la ficha.*` en su letra. |
| Añadir una ficha de «Para saber más» | Guarda el `.md` en `contenido/para-saber-mas/` y añade su entrada en `fichas` de `datos/sitio.json` (slug = nombre del archivo sin `.md`). Sus imágenes van en `contenido/para-saber-mas/img/<slug>/`. |
| Marcar un día en el calendario (examen, concierto, actividad, festivo) | `datos/sitio.json`, lista `diasSenalados`. Tipos: `examen`, `concierto`, `actividad`, `sinclase`. Para varios días, añade `"hasta"`. |
| Poner una novedad en la portada | `datos/sitio.json`, lista `novedades` (la más reciente arriba). |
| Poner la ilustración de la portada | Guarda la imagen en `img/ilustracion.png` y en `js/app.js`, función `vInicio`, cambia `${pentagrama()}` por `<img src="img/ilustracion.png" alt="…">`. |

Las fechas van siempre en formato `AAAA-MM-DD`.

## Probarla en tu ordenador

Abrir `index.html` con doble clic no funciona (el navegador no deja leer los archivos de contenido). Desde esta carpeta:

```
python3 -m http.server
```

y abre http://localhost:8000

## Avisos

- Las fechas oficiales son las de la escuela y Aula Virtual.
- No se publican partituras con derechos de autor, datos de contacto ni asuntos personales.
