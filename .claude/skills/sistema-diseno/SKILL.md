---
name: sistema-diseno
description: Crea páginas o secciones nuevas de la web Kilómetro Cero con su estilo (tokens, temas de sección, componentes). Úsala cuando pidan "añade una página/sección" o "hazlo al estilo de la web".
---
1. Lee `docs/contexto.md` y abre `/sistema-diseno/` (`src/pages/sistema-diseno.mjs`) para ver lo disponible.
2. Usa solo tokens de `src/assets/css/tokens.css` (nunca colores ni tamaños sueltos) y estilos de texto `.t-*`.
3. Cada sección es `<section class="seccion" data-tema="crema|negro|amarillo|crema-apagada">` con `.contenedor` dentro. Alterna temas: nunca dos secciones seguidas del mismo color.
4. Reutiliza los componentes de `src/templates/componentes.mjs` (`boton`, `lineas`, `etiquetas`, `marquesina`, `newsletter`, `tarjetaReto`, `cabezaPagina`). Si creas uno nuevo, añádelo allí y su CSS comentado en `components.css`, y muéstralo en `/sistema-diseno/`.
5. Página nueva = archivo en `src/pages/` que exporta `default (datos) => [{ ruta, titulo, descripcion, contenido }]`. Añádela a `NAV` en `layout.mjs` solo si el usuario lo pide.
6. Termina siempre con la página de newsletter si es contenido público, y ejecuta `npm run revisar`.
