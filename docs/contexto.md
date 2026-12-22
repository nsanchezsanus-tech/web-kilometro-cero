# Contexto de marca — Kilómetro Cero

**Qué es:** la web personal de Nacho. "El punto de partida que lo cambió todo." Cuenta el proceso real: retos deportivos (trail, bici, maratón, HYROX), hábitos, mentalidad frente a la adversidad y emprendimiento (su agencia, Podium Agency).

**Objetivo principal de la web:** que el visitante se suscriba a la newsletter (Buttondown). Todo lo demás apoya eso.

**Tono:** primera persona, honesto, sin postureo, sin vender fórmulas. Frases cortas. Reconoce errores y días malos. Nunca "gurú".
Frases propias que se pueden reutilizar: "No hace falta saber a dónde vas para dar el primer paso. Solo hace falta dar el paso." · "Hacer cosas incómodas hasta que dejan de serlo." · "Los límites son mentales." · "Un día a la vez."

**Reglas de contenido**
- No inventar datos, testimonios, cifras ni logros. Si falta algo, se deja vacío en el JSON y se avisa.
- La historia personal (pérdida de su madre) la cuenta él con sus palabras: no reescribirla ni dramatizarla.
- La agencia es un pilar más, no el protagonista. La web no es un embudo de ventas.

**Identidad visual**
- Colores: negro `#0e0d0c`, crema `#faf5ea`, amarillo `#f0a828` (acento y héroe), amarillo profundo `#c97e1b`.
- Tipografía: Montserrat (autoalojada). Titulares 900 en mayúsculas, tracking negativo.
- Símbolo: el logo-círculo con punto y trazo (en `componentes.mjs → logo()`).
- Personaje: Nacho estilo Pixar, en vídeo generado con IA (pelo rizado oscuro, bigote y barba corta, camiseta y pantalón cortos negros, zapatillas negras). Respira, saluda y corre de perfil.

**Técnica:** web estática generada con Node sin dependencias (`scripts/build.mjs`), alojada en Netlify. Formularios: Buttondown (newsletter) y Netlify Forms (contacto). Analítica: GA4 solo con consentimiento.
