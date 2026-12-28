# SEO y GEO de cpnnetsecurity.com (auditoría del 28-12-2026)

Se revisaron las 189 URL del sitemap (WordPress + Elementor + Rank Math). No se cambió nada en el sitio.

## Lo que está bien
- Las 189 URL responden 200, con canonical correcto e indexables; hay sitemap y robots.txt.
- Los robots de IA probados (GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot) reciben la portada.
- Las páginas de Chile, Perú y Colombia tienen buen contenido y datos estructurados (FAQPage, LocalBusiness).

## Qué corregir, por prioridad

| # | Hallazgo | Acción en WordPress | Archivo |
|---|----------|---------------------|---------|
| 1 | Chile, Perú y Colombia casi no reciben enlaces: solo 3 de 189 páginas, la portada no | Enlazarlas desde el menú o el pie y desde la portada | |
| 2 | La portada no tiene H1 (tampoco empresa, servicios, webinars, eventos) | En Elementor, cambiar el título principal a H1. Portada: "Distribuidor de ciberseguridad para canales en Chile, Perú y Colombia" | |
| 3 | 11 páginas de marca vacías (/safetica/, /action1/, …) y /servicios/ compiten con las páginas completas | Rank Math > Redirecciones: crear cada una como 301 y pasar las vacías a borrador | redirecciones.csv |
| 4 | /nosotros/ aparece en buscadores y da 404 | Incluido en las redirecciones | redirecciones.csv |
| 5 | Páginas de marca y corporativas con descripciones como "MM", "días" o "// Calendario 2026" | Copiar título y descripción en la caja de Rank Math | metadatos.csv |
| 6 | El enlace de LinkedIn en algunas páginas apunta al panel de administrador (/company/9319273/admin/dashboard/) | Cambiar a https://www.linkedin.com/company/cpnnet/ | |
| 7 | La etiqueta social "Escrito por" publica el usuario de administración de WordPress | Cambiar el nombre público del usuario (Usuarios > Perfil) | |
| 8 | La organización en los datos estructurados solo tiene nombre y URL | Rank Math > Títulos y meta > SEO local: completar datos; o pegar el bloque en la portada | schema-organizacion.html |
| 9 | 4 imágenes de la portada pesan unos 2,2 MB | Reemplazarlas por las WebP | imagenes/ |
| 10 | 28 categorías indexadas sin descripción, incluidas "Design", "Development" y "Sin categoría"; hay una noticia de ejemplo | Rank Math > Categorías: noindex; borrar las de demostración y la noticia de ejemplo | |
| 11 | og:locale dice es_ES | Ajustar a es_CL en Rank Math | |
| 12 | Muchas imágenes sin texto alternativo (17 de 50 en la portada) | Completar en Medios, sobre todo logos de marcas | |
| 13 | 92 títulos de noticias superan 65 caracteres | Acortar el título SEO de las más visitadas | |

Evitar pegar el bloque de schema si Rank Math ya genera una organización completa, para no duplicarla.

## GEO (que los asistentes de IA citen a CPNnet)
- Subir llms.txt a la raíz del sitio. Es un estándar propuesto y no está comprobado que los asistentes lo usen; cuesta poco.
- Replicar en cada página de marca el formato de las páginas de país: qué es, para quién, cómo se compra con CPNnet y 4 a 6 preguntas frecuentes visibles.
- Unificar datos: "4 países" incluye EE. UU., pero las descripciones nombran 3; y conviven dos teléfonos en Chile (+56 9 4743 7162 en la cabecera y +56 2 3245 9825 en Contacto). Confirmar cuál usar (llms.txt y el schema usan el segundo).
- Publicar comparativas y guías por normativa (Ley 21.663 y Ley de Datos en Chile; equivalentes en Perú y Colombia), con fecha y autor.
- Conseguir menciones fuera del sitio: listados de partners de cada fabricante, LinkedIn, Crunchbase, prensa TI.

## Rendimiento y accesibilidad
PageSpeed móvil (captura): rendimiento 64, accesibilidad 88. La portada carga 49 scripts y 41 hojas de estilo.
Además de las imágenes, activar caché y minificado (p. ej. un plugin de caché), probando antes en una copia.
No se pudo leer el detalle de PageSpeed desde esta sesión.

## Medición
Enviar el sitemap en Google Search Console y Bing Webmaster Tools, y revisar en 4 a 6 semanas.
