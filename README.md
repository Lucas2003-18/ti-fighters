# TI Fighters

Beat 'em up side-scroller pixel art ambientado num departamento de TI corporativo. O jogador controla membros da equipe de TI para resolver tickets de suporte — cada fase é um chamado, cada boss é quem abriu o ticket.

## Stack

- **Phaser.js 3** — engine do jogo (side-scroller, combate, cenas)
- **React 18** — UI sobreposta ao canvas (telas de ticket, HUD, overlays)
- **TypeScript** — tipagem estrita
- **Vite** — bundler

## Personagens jogáveis

| Personagem | Role | Habilidade especial |
|---|---|---|
| Lucas "Glitch" | Full Stack Wizard | Deploy Rápido — dano em área + stun |
| Elton | Infra Tank | Infra Lock — escudo + rebate dano |
| Robert | Support/Balanced | Suporte Tático — cura aliado + buff ATK |
| Miguel | Wildcard | DNS Wild Guess — crítico ou falha (45% chance) |
| Marcelo | Code Mage | Bug Feature — transforma erro em dano |
| Carlos | Suporte Veterano (OP) | Alinhamento — buff time todo por 10s |

## Como rodar

```bash
npm install
npm run dev
```

Build de produção:

```bash
npm run build
npm run preview
```

## Status

Alpha — núcleo funcional implementado: hub explorável, seleção de personagens, sistema de combate, mural de chamados e sistema de assistência.
