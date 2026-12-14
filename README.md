# Azure App Identity

When you sign in to an app and it calls Azure, whose permissions does Azure check?

These are my study notes on Microsoft Entra ID and application identity. They follow a request from the browser to a backend API and then to Azure Resource Manager, showing where the caller's identity can change.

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

## Managed Identity walkthrough

Choose **Start walkthrough** or open Chapter 05. Compare a simulated Azure Container App with a local app using a developer’s Azure CLI account. Toggle Reader for the managed identity to see why a successful local read can fail in Azure. No sign-in, tokens or Azure subscription required.
