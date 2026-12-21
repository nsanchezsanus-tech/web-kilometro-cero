---
name: revision-lanzamiento
description: Revisa la web antes de publicarla y arregla lo que pueda. Úsala con "revisa la web", "¿está lista?", "antes de publicar".
---
1. `npm run revisar` y corrige todos los errores (enlaces rotos, imágenes sin alt o inexistentes). Los avisos: corrige o explica al usuario.
2. Comprueba en navegador (Playwright si está disponible) a 1440 px y en móvil (iPhone): sin scroll horizontal, el personaje carga, sigue el cursor/dedo y saluda tras 4 s, menú móvil, FAQ, formularios.
3. Contenido: nada inventado (`docs/contexto.md`), sin "[COMPLETAR]" ni textos de ejemplo, fechas y datos coherentes.
4. SEO: un `<h1>` por página, títulos ≤ 65 car., descripciones 50-160, `site.json → url` correcto (canonical y sitemap salen de ahí), imagen social presente.
5. Rendimiento: imágenes ≤ 300 KB, el personaje solo se carga en la home.
6. Entrega un resumen: qué arreglaste, qué queda pendiente y qué necesita decisión del usuario. No publiques nada sin permiso.
