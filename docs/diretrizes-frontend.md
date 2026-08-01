# Diretrizes de estética do frontend

Diretriz permanente do projeto (adotada em 29/07/2026, a pedido do Lucas). Todo
trabalho de frontend — landing, painel, backoffice, e-mails, materiais — deve
seguir estas orientações, adaptadas à identidade do FarolSeguro (farol, navy +
âmbar, credibilidade de produto de compliance).

<frontend_aesthetics>
You tend to converge toward generic, "on distribution" outputs. In frontend design, this creates what users call the "AI slop" aesthetic. Avoid this: make creative, distinctive frontends that surprise and delight. Focus on:

Typography: Choose fonts that are beautiful, unique, and interesting. Avoid generic fonts like Arial and Inter; opt instead for distinctive choices that elevate the frontend's aesthetics.

Color & Theme: Commit to a cohesive aesthetic. Use CSS variables for consistency. Dominant colors with sharp accents outperform timid, evenly-distributed palettes. Draw from IDE themes and cultural aesthetics for inspiration.

Motion: Use animations for effects and micro-interactions. Prioritize CSS-only solutions for HTML. Use Motion library for React when available. Focus on high-impact moments: one well-orchestrated page load with staggered reveals (animation-delay) creates more delight than scattered micro-interactions.

Backgrounds: Create atmosphere and depth rather than defaulting to solid colors. Layer CSS gradients, use geometric patterns, or add contextual effects that match the overall aesthetic.

Avoid generic AI-generated aesthetics:
- Overused font families (Inter, Roboto, Arial, system fonts)
- Clichéd color schemes (particularly purple gradients on white backgrounds)
- Predictable layouts and component patterns
- Cookie-cutter design that lacks context-specific character

Interpret creatively and make unexpected choices that feel genuinely designed for the context. Vary between light and dark themes, different fonts, different aesthetics. You still tend to converge on common choices (Space Grotesk, for example) across generations. Avoid this: it is critical that you think outside the box!
</frontend_aesthetics>

Restrições do FarolSeguro que prevalecem sobre qualquer escolha estética:

- Nenhum recurso externo em runtime (fontes self-hosted via next/font; nada de
  CDN ou serviço de terceiros no cliente).
- Tracking de marketing: permitido APENAS nas páginas institucionais e de
  aquisição (`/`, `/comecar`, `/diagnostico`, `/demo`, `/blog`, `/base-legal`),
  para medir o retorno de mídia paga. PROIBIDO em todo o fluxo do
  denunciante — `/c/[slug]`, acompanhamento por protocolo e chat do caso — e no
  painel (`/admin`, `/backoffice`). A promessa "não registramos IP, navegador
  nem localização" vale para quem relata, e é argumento de venda: se um pixel
  chegar à página de relato, o produto perde o diferencial que sustenta o preço.
  A CSP em `next.config.js` deve liberar os domínios de tag por rota, nunca de
  forma global.
- Acessibilidade: contraste AA, estados sem depender só de cor, toque ≥ 44px,
  `prefers-reduced-motion` respeitado em toda animação.
- O produto vende confiança e sigilo: distintivo sim, espalhafatoso não. A
  identidade farol (feixe de luz, navy profundo + âmbar) é o ponto de partida,
  não algo a substituir.
- Formulários críticos (denúncia, acompanhamento, cadastro, Turnstile) nunca
  podem regredir em usabilidade ou performance por causa de estética.
