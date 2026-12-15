import { Bot, Boxes, Cloud, Fingerprint, Globe, Laptop, Route, Server, ShieldCheck, Ticket, type LucideIcon } from 'lucide-react'
import type { Actors, Step } from './Flow'

export type Lesson = {
  headline: [string, string]
  actors: Actors
  script: Step[]
  question: string
  options: [label: string, result: string, explanation: string][]
  takeaway: string
}

export type Chapter = {
  id: string
  title: string
  pathLabel: string
  story: string
  bridge: string
  icon: LucideIcon
  text: string
  anchor: string
  lesson?: Lesson & { underTheHood?: Lesson }
}

export const chapters: Chapter[] = [
  {
    id: 'fundamentals', title: 'Identity fundamentals', icon: Fingerprint,
    pathLabel: 'Sign-in',
    story: 'Alice visits her company’s store to track order #1042. Before she opens it, the storefront asks her to sign in with her work account.',
    bridge: 'The storefront knows Alice’s name. What does it need to open order #1042?',
    text: 'Sign Alice in to the company store before she opens an order.',
    anchor: '1-the-big-picture',
    lesson: {
      headline: ['Welcome,', 'Alice.'],
      actors: [['Storefront', Laptop], ['Entra ID', 'shield']],
      script: [
        ['Start sign-in', 'Alice selects Sign in. The storefront redirects her browser to Microsoft Entra ID, which verifies her identity.', '0-1'],
        ['Welcome, Alice', 'The storefront uses the name in Alice’s ID token to greet her. That token is for the storefront, not for calling the Orders API.', '1-0'],
      ],
      question: 'What did sign-in establish?',
      options: [
        ['Who signed in?', 'Alice', 'The ID token is for the storefront. It tells the app which account signed in.'],
        ['Can she read #1042?', 'Not decided yet', 'Signing in does not establish which orders Alice can read. That is a separate authorization decision.'],
      ],
      takeaway: 'Authentication establishes who signed in. Authorization decides what that person can do. The greeting needs only the first.',
    },
  },
  {
    id: 'tokens', title: 'Inside a token', icon: Ticket,
    pathLabel: 'Tokens',
    story: 'Alice selects order #1042. She’s already signed in. Now the storefront needs an access token for the Orders API.',
    bridge: 'With the access token attached, who checks whether Alice owns order #1042?',
    text: 'Choose the right token for Alice’s order and explore OAuth & PKCE under the hood.',
    anchor: '3-id-token-vs-access-token',
    lesson: {
      headline: ['Two tokens.', 'Two audiences.'],
      actors: [['Storefront', Laptop], ['Entra ID', 'shield'], ['Orders API', Server]],
      script: [
        ['Request Orders.Read', 'Orders.Read lets the storefront request orders on Alice’s behalf. This app asks when she opens an order. It could instead request both tokens at sign-in.', '0-1'],
        ['Receive an access token', 'After any required consent, Entra ID issues an access token for the Orders API. The ID token stays with the storefront.', '1-0'],
        ['Request order #1042', 'The storefront sends the access token with its request for #1042. The Orders API is the intended recipient. Next, follow this same request through the gateway.', '0-2'],
      ],
      question: 'Who is this token for?',
      options: [
        ['ID token', 'Storefront', 'The audience (aud) identifies the client. The name is for display, not an authorization rule.'],
        ['Access token', 'Orders API', 'The audience now identifies the API. The delegated scope (scp) describes what the client may request for Alice.'],
      ],
      takeaway: 'These are fictional excerpts from JWT payloads. Reading claims is not proof that a token is valid. The receiving application must validate it.',
      underTheHood: {
        headline: ['Inside the', 'token exchange.'],
        actors: [['Storefront', Laptop], ['Entra ID', 'shield']],
        script: [
          ['Send a challenge', 'When the storefront requested Orders.Read, the Microsoft Authentication Library (MSAL) created a temporary verifier and sent a challenge derived from it.', '0-1'],
          ['Return a code', 'Entra ID redirected the browser back to the storefront with a short-lived authorization code. MSAL handles it automatically. This is not a verification code from Microsoft Authenticator.', '1-0'],
          ['Redeem the code', 'MSAL submitted the code with the original verifier. Entra ID checked it against the challenge. This is Proof Key for Code Exchange (PKCE).', '0-1'],
          ['Cache the access token', 'Entra ID returned the same access token shown in the overview, with Orders.Read in its scope. MSAL cached it for later requests.', '1-0'],
        ],
        question: 'Does the next call contact Entra ID?',
        options: [
          ['Usable cached token', 'No new token request', 'For a matching account, resource and scopes, MSAL can return a usable token from its cache.'],
          ['Expired token', 'Renewal needed', 'MSAL tries silent renewal. If interaction is required, the app must prompt Alice again.'],
        ],
        takeaway: 'PKCE connects the start and end of a code exchange without embedding a permanent client secret in the browser. Token caching is a separate job.',
      },
    },
  },
  {
    id: 'protecting-apis', title: 'Protecting APIs', icon: ShieldCheck,
    pathLabel: 'API checks',
    story: 'Follow the last arrow from Chapter 2. The request for #1042 goes through the store’s gateway before reaching the Orders API.',
    bridge: 'The request reached the Orders API. Whose identity does it use to read #1042 from Azure SQL?',
    text: 'Follow the request for #1042 through the gateway to the Orders API.',
    anchor: '8-apim-and-entra-token-validation',
    lesson: {
      headline: ['One request.', 'Two checks.'],
      actors: [['Storefront', Laptop], ['API Management', 'shield'], ['Orders API', Server]],
      script: [
        ['Reach the gateway', 'Azure API Management (APIM) receives the request for #1042. The token’s audience is still the Orders API, even though the gateway receives it first.', '0-1'],
        ['Forward the request', 'APIM validates the token and checks for Orders.Read. It forwards the same token to the Orders API, which validates it again and limits the lookup to Alice’s orders.', '1-2'],
      ],
      question: 'What if the request changes?',
      options: [
        ['Order #1042', 'Ready for lookup', 'The token permits a read. The API still needs to find an order matching both #1042 and Alice’s account.'],
        ['Wrong audience', 'Gateway', 'This APIM policy rejects a token meant for a different API before the backend receives the request.'],
        ['Wrong owner', 'Backend', 'The token passes the gateway checks. The Orders API denies the read because the order belongs to Sam.'],
      ],
      takeaway: 'APIM can also authenticate to a backend with its own managed identity. In that design the backend sees the gateway identity for that call, not automatically Alice.',
    },
  },
  {
    id: 'managed-identity', title: 'Managed Identity', icon: Cloud,
    pathLabel: 'App identity',
    story: 'The Orders API needs to read #1042 from Azure SQL Database. Alice’s token is for the API, not the database. The API connects as itself using its managed identity.',
    bridge: 'Tracking updates are delayed. How can the store use Microsoft Graph’s /me endpoint to suggest Alice’s email address?',
    text: 'See why Alice’s Orders.Read scope and the API’s SQL permissions are separate.',
    anchor: '9-managed-identity',
  },
  {
    id: 'on-behalf-of', title: 'On-Behalf-Of', icon: Route,
    pathLabel: 'Delegation',
    story: 'Alice selects “Email me when tracking resumes.” The Orders API read SQL as itself. To suggest Alice’s work address, the Profile API needs to call Microsoft Graph on her behalf.',
    bridge: 'Operations asks its AI assistant about the delay. Does the assistant’s tool need Alice’s identity to check the deployment?',
    text: 'Look up Alice’s work address with delegated access to Microsoft Graph.',
    anchor: '12-on-behalf-of-obo-flow',
    lesson: {
      headline: ['A new token.', 'The same user.'],
      actors: [['Storefront', Laptop], ['Profile API', Server], ['Entra ID', 'shield'], ['Microsoft Graph', Globe]],
      script: [
        ['Send token A', 'The storefront calls the Profile API with Alice’s delegated access token for that API. The Orders API token cannot be reused here.', '0-1'],
        ['Request token B', 'The Profile API validates token A, then authenticates itself to Entra ID. It presents token A to request access to Microsoft Graph on Alice’s behalf.', '1-2'],
        ['Issue token B', 'Entra ID verifies the Profile API’s credentials and token A. It issues a token for Microsoft Graph with Alice’s user context and the delegated User.Read permission.', '2-1'],
        ['Call Graph with token B', 'The Profile API sends token B to Microsoft Graph to call /me. Token A stays out of this request because its audience is the Profile API.', '1-3'],
        ['Read Alice’s address', 'Graph sees Alice’s delegated context and the granted User.Read permission. Her profile includes a work email address. An app-only token cannot call /me.', '3-1'],
        ['Suggest the address', 'The Profile API returns the address for Alice to confirm for #1042. The Graph token stays on the server. Looking up an address does not send an email.', '1-0'],
      ],
      question: 'What changes between the two calls?',
      options: [
        ['Token A', 'Audience: Profile API', 'The client calls the middle tier as Alice. This token is not addressed to Microsoft Graph.'],
        ['Token B', 'Audience: Microsoft Graph', 'The middle tier calls Graph for Alice using delegated permissions previously granted for Graph.'],
      ],
      takeaway: 'On-Behalf-Of requires a delegated user token. A workload acting as itself does not have a signed-in user to carry forward.',
    },
  },
  {
    id: 'agents-mcp', title: 'AI agents & MCP', icon: Bot,
    pathLabel: 'AI agents',
    story: 'Operations asks its AI assistant to check the tracking deployment. Unlike the Profile API, the assistant’s tool server calls Azure as itself, not on behalf of a user.',
    bridge: 'Alice saw #1042 and her work address. Operations saw the deployment, not her order. Which identity did each API see?',
    text: 'Compare the assistant’s tool access with the server’s permission to read Azure.',
    anchor: '11-mcp-server-to-azure-resource-manager',
    lesson: {
      headline: ['One tool.', 'Two identities.'],
      actors: [['AI agent', Bot], ['MCP server', Boxes], ['Entra ID', 'shield'], ['ARM', Cloud]],
      script: [
        ['Call the tool', 'The AI agent sends an access token for the Model Context Protocol (MCP) server. The server validates it and checks whether the caller can use the summary tool for the tracking resource group.', '0-1'],
        ['Request ARM token', 'The MCP server uses its managed identity to request a token for Azure Resource Manager (ARM). Unlike Chapter 5, this request does not use the incoming token.', '1-2'],
        ['Issue ARM token', 'Entra ID issues a token for ARM that represents the MCP server’s managed identity. The token identifies the server; it does not grant the Reader role.', '2-1'],
        ['Read deployment', 'The MCP server sends its ARM token with a request for the tracking deployment. ARM checks the server’s Azure role assignments, not the agent’s.', '1-3'],
        ['Return details', 'In this example the server has Reader on the tracking resource group. ARM returns deployment details. Reader does not give the server permission to read orders in Azure SQL.', '3-1'],
        ['Return summary', 'The MCP server sends the agent a summary for Operations. The ARM token stays on the server. The team can investigate the delay without seeing Alice’s order or email address.', '1-0'],
      ],
      question: 'What if one permission is missing?',
      options: [
        ['Both granted', 'Summary returned', 'The caller can use the tool for this group and the server can read the deployment.'],
        ['No tool access', 'Stopped at MCP', 'The caller cannot use the summary tool. The server makes no Azure request, even if it has Reader.'],
        ['No read access', 'Stopped at Azure', 'The caller can use the tool, but no role grants the server permission to read this deployment.'],
      ],
      takeaway: 'This design uses the server’s own identity downstream. Tool permissions and Azure permissions are separate decisions; neither one implies the other.',
    },
  },
]
