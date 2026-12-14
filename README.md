# Azure App Identity

When you sign in to an app and it calls Azure, whose permissions does Azure check?

These are my study notes on Microsoft Entra ID and application identity. Follow an order from the browser to a backend API and Azure SQL, then see how an AI assistant uses Azure Resource Manager to investigate a tracking delay.

## Explore the [study guide](notes.md)

| Question | Start here |
| --- | --- |
| Which token goes to the API? | [ID tokens vs access tokens](notes.md#3-id-token-vs-access-token) |
| How does a browser app sign in without a client secret? | [OAuth and PKCE](notes.md#7-what-is-pkce) |
| What does the gateway check? | [API Management and token validation](notes.md#8-apim-and-entra-token-validation) |
| Why does an MCP server need two tokens? | [MCP server to Azure Resource Manager](notes.md#11-mcp-server-to-azure-resource-manager) |
| When does the backend act as the user? | [On-Behalf-Of vs managed identity](notes.md#obo-vs-managed-identity) |
| Why might a valid token still result in denied access? | [API permissions vs Azure RBAC](notes.md#13-api-permissions-vs-azure-rbac) |

## Run Identity Lab locally

Use Node.js 24 LTS and npm. From the repository root:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. The site uses the `/azure-app-identity/` base path. Run `npm run build` to type-check and build the static site in `dist/`.

## Interactive walkthroughs

Choose **Start walkthrough** for Chapter 01 or open any of the six chapters directly. Step through the diagram, change the scenario under **Try it**, and follow the footer link for the corresponding notes. All examples are simulated; no sign-in, real tokens or Azure subscription required.

In Chapter 02, open **Under the hood: OAuth & PKCE** to explore the same token request in more detail. Return to the overview to resume your step, or continue straight to the gateway in Chapter 03.

In Chapter 04, compare the Orders API’s managed identity with a developer’s Azure CLI account. Toggle `SELECT` on the Orders table to see why Alice’s `Orders.Read` scope alone cannot grant database access.
