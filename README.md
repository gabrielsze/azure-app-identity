# Identity Lab: Microsoft Entra ID and app identity

[Open the live demo](https://gabrielsze.github.io/azure-app-identity/) · [Start Chapter 1](https://gabrielsze.github.io/azure-app-identity/#fundamentals) · [Read the study guide](notes.md)

**Alice can read her order. Why can the API still get a database permission error?**

I built Identity Lab to explore a question that kept coming up in my Microsoft Entra ID notes: when one service calls another, whose permissions count? Follow Alice’s order #1042 from sign-in to Azure SQL, then see how the store’s AI assistant investigates a tracking delay.

Everything runs in the browser with simulated identities and permissions. No sign-in, real tokens, or Azure subscription required.

## Try the database experiment

1. Open [Managed Identity](https://gabrielsze.github.io/azure-app-identity/#managed-identity) and leave **In Azure** selected.
2. Turn off **SELECT on Orders for the API’s managed identity**. The database read fails even though Alice still has `Orders.Read`.
3. Switch to **On your laptop**. The same read succeeds because the local API connects as the developer, who has permission to read the table.

![Architecture view showing the Orders API reading Azure SQL as its managed identity, alongside the database permission switch](docs/screenshots/architecture.png)

## Explore the six chapters

| Chapter | Question |
| --- | --- |
| 01 · [Sign-in](https://gabrielsze.github.io/azure-app-identity/#fundamentals) | What does signing in establish about Alice? |
| 02 · [Inside a token](https://gabrielsze.github.io/azure-app-identity/#tokens) | Why does the storefront need an access token as well as an ID token? |
| 03 · [Protecting APIs](https://gabrielsze.github.io/azure-app-identity/#protecting-apis) | What does API Management check, and who checks order ownership? |
| 04 · [Managed Identity](https://gabrielsze.github.io/azure-app-identity/#managed-identity) | Whose permissions does Azure SQL check? |
| 05 · [On-Behalf-Of](https://gabrielsze.github.io/azure-app-identity/#on-behalf-of) | How does the Profile API call Microsoft Graph on Alice’s behalf? |
| 06 · [AI agents & MCP](https://gabrielsze.github.io/azure-app-identity/#agents-mcp) | Why does the MCP server need a separate token for Azure Resource Manager? |

Chapter 2 includes an optional [OAuth & PKCE deep dive](https://gabrielsze.github.io/azure-app-identity/#oauth-pkce). It expands the same token exchange without moving you ahead in the story.

**Architecture** shows how the services fit together. Switch to **Sequence** at any step to follow the messages in order. Select an arrow to jump to that exchange, or focus the playback controls and use the left and right arrow keys.

![Sequence view in dark mode showing Entra ID returning a delegated Microsoft Graph token to the Profile API](docs/screenshots/sequence.png)

For more detail, see the [glossary](notes.md#2-important-terminology), [On-Behalf-Of vs managed identity](notes.md#obo-vs-managed-identity), and [troubleshooting checklist](notes.md#16-troubleshooting-checklist).

## Run locally

The app uses React, TypeScript, Vite, and Tailwind CSS. With Node.js 24 and npm installed, run these commands from the repository root:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite, including the `/azure-app-identity/` path. Run `npm run build` to type-check and build the static site in `dist/`, then `npm run preview` to try the production build locally.

The [GitHub Pages workflow](.github/workflows/deploy.yml) builds and publishes `dist/` on pushes to `main`. If you fork the project under a different repository name, update `base` in [vite.config.ts](vite.config.ts) to match your Pages path.
