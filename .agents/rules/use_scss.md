---
description: Usar siempre SCSS en lugar de tailwind
---

Al momento de estilizar aplicaciones, componentes o elementos visuales:

- **Utilizar siempre SCSS y CSS Vanilla** (preferentemente CSS Modules con extensión `.module.scss`) en lugar de Tailwind CSS.
- **Evitar por completo TailwindCSS** y sus clases utilitarias (`flex`, `text-center`, `bg-blue-500`, etc.).
- Todo diseño debe realizarse mediante selectores de clase clásicos, estilos estructurados y un archivo de estilos separado, aprovechando las ventajas de SCSS como mixins, variables y anidamiento.
- A menos que se indique estrictamente lo contrario de manera explícita para una excepción muy particular, toda la estructura visual en la aplicación web debe construirse usando SCSS puro para el máximo control sobre los estilos.
