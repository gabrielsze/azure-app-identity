import { Bot, Boxes, Cloud, Database, Fingerprint, Globe, KeyRound, Laptop, Route, Server, ShieldCheck, Ticket, type LucideIcon } from 'lucide-react'
import type { Actors, Step } from './Flow'

type Lesson = {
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
  lesson?: Lesson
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
        ['Welcome, Alice', 'After the sign-in exchange, the storefront validates an ID token and uses the name in it to greet Alice. No order data has been requested.', '1-0'],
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
    story: 'Alice selects order #1042. The ID token that powered her greeting belongs to the storefront. The Orders API needs a token meant for it.',
    bridge: 'How did the browser obtain that access token without storing a client secret?',
    text: 'Choose the right token for Alice’s first order request.',
    anchor: '3-id-token-vs-access-token',
    lesson: {
      headline: ['Two tokens.', 'Two audiences.'],
      actors: [['Storefront', Laptop], ['Entra ID', 'shield'], ['Orders API', Server]],
      script: [
        ['Request Orders.Read', 'The storefront requests permission to read orders on Alice’s behalf. Entra ID can use her existing sign-in session.', '0-1'],
        ['Receive an access token', 'After any required consent, Entra ID issues an access token for the Orders API. The ID token stays with the storefront.', '1-0'],
        ['Request order #1042', 'The storefront sends the access token with its request for #1042. This view shows the intended recipient; we’ll follow the request through the gateway in Chapter 4.', '0-2'],
      ],
      question: 'Who should receive this token?',
      options: [
        ['ID token', 'Storefront', 'The audience (aud) identifies the client. The name is for display, not an authorization rule.'],
        ['Access token', 'Orders API', 'The audience now identifies the API. The delegated scope (scp) describes what the client may request for Alice.'],
      ],
      takeaway: 'These are fictional excerpts from JWT payloads. Reading claims is not proof that a token is valid. The receiving application must validate it.',
    },
  },
  {
    id: 'oauth-pkce', title: 'OAuth & PKCE', icon: KeyRound,
    pathLabel: 'OAuth & PKCE',
    story: 'Look inside the first two arrows of Chapter 2. This is the same token request for #1042, shown in detail, not another sign-in or order request.',
    bridge: 'Back to #1042: who checks the token, and who checks whether Alice owns the order?',
    text: 'Explore the code exchange behind the access token and when it can be reused.',
    anchor: '7-what-is-pkce',
    lesson: {
      headline: ['Inside the', 'token exchange.'],
      actors: [['Storefront', Laptop], ['Entra ID', 'shield']],
      script: [
        ['Send a challenge', 'The storefront has no Orders.Read token yet. The Microsoft Authentication Library (MSAL) creates a temporary verifier and sends a challenge derived from it.', '0-1'],
        ['Return a code', 'Entra ID recognizes Alice’s session. After any required consent, it redirects her browser back to the storefront with a short-lived authorization code.', '1-0'],
        ['Prove continuity', 'MSAL submits the code with the original verifier. Entra ID checks it against the challenge. This is Proof Key for Code Exchange (PKCE).', '0-1'],
        ['Cache the access token', 'Entra ID returns the Orders API access token from Chapter 2. MSAL caches it so the storefront can reuse it when Alice refreshes the page.', '1-0'],
      ],
      question: 'Does the next call contact Entra ID?',
      options: [
        ['Usable cached token', 'No new token request', 'For a matching account, resource and scopes, MSAL can return a usable token from its cache.'],
        ['Expired token', 'Renewal needed', 'MSAL tries silent renewal. If interaction is required, the app must prompt Alice again.'],
      ],
      takeaway: 'PKCE connects the start and end of a code exchange without embedding a permanent client secret in the browser. Token caching is a separate job.',
    },
  },
  {
    id: 'protecting-apis', title: 'Protecting APIs', icon: ShieldCheck,
    pathLabel: 'API checks',
    story: 'Follow the last arrow from Chapter 2. The request for #1042 goes through the store’s gateway before reaching the Orders API.',
    bridge: 'Tracking is delayed. How can the store inspect its Azure deployment without using Alice’s account?',
    text: 'Follow #1042 through the gateway and the order ownership check.',
    anchor: '8-apim-and-entra-token-validation',
    lesson: {
      headline: ['One request.', 'Two checks.'],
      actors: [['Storefront', Laptop], ['API Management', 'shield'], ['Orders API', Server]],
      script: [
        ['Reach the gateway', 'Azure API Management (APIM) receives the request for #1042. The token’s audience is still the Orders API, even though the gateway receives it first.', '0-1'],
        ['Forward the request', 'In this setup APIM checks the signature, issuer, lifetime, audience and read scope. It forwards the original token to the API.', '1-2'],
        ['Check ownership', 'The Orders API validates the token and checks the order record. Alice owns #1042, so the API returns the order through the gateway.', '2-1'],
        ['Show order #1042', 'The storefront displays the order: “Shipped. Tracking updates delayed.” Alice has access. The missing update is a separate service issue.', '1-0'],
      ],
      question: 'What if the request changes?',
      options: [
        ['Order #1042', 'Delivered', 'Alice owns #1042. The order displays even though tracking updates are delayed.'],
        ['Wrong audience', 'Gateway', 'This APIM policy rejects a token meant for a different API before the backend receives the request.'],
        ['Wrong owner', 'Backend', 'The token passes the gateway checks. The Orders API denies the read because the order belongs to Sam.'],
      ],
      takeaway: 'APIM can also authenticate to a backend with its own managed identity. In that design the backend sees the gateway identity for that call, not automatically Alice.',
    },
  },
  {
    id: 'managed-identity', title: 'Managed Identity', icon: Cloud,
    pathLabel: 'App identity',
    story: 'While Alice waits for tracking, the store’s monitor checks the Azure resources behind the tracking service. It runs even when no customer is signed in.',
    bridge: 'Alice wants an email update. Can the store use its own identity to look up her signed-in profile?',
    text: 'Check the tracking deployment as a developer and as the store’s monitor.',
    anchor: '9-managed-identity',
  },
  {
    id: 'on-behalf-of', title: 'On-Behalf-Of', icon: Route,
    pathLabel: 'Delegation',
    story: 'Alice selects “Email me when tracking resumes.” To suggest her work address, the store’s Profile API needs her user context, unlike the tracking monitor.',
    bridge: 'Meanwhile, the operations team asks its AI assistant about the delay. Should it use Alice’s identity or its own?',
    text: 'Look up Alice’s work address with delegated access to Microsoft Graph.',
    anchor: '12-on-behalf-of-obo-flow',
    lesson: {
      headline: ['A new token.', 'The same user.'],
      actors: [['Storefront', Laptop], ['Profile API', Server], ['Microsoft Graph', Globe]],
      script: [
        ['Call the Profile API', 'The storefront obtains a separate delegated token (A) for the Profile API. The token for the Orders API cannot be reused here.', '0-1'],
        ['Call Graph with token B', 'The Profile API validates A and authenticates to Entra ID. In the On-Behalf-Of exchange, it uses A to obtain a delegated Graph token (B) and calls /me.', '1-2'],
        ['Read Alice’s address', 'Graph sees Alice’s delegated context and the granted User.Read permission. Her profile includes a work email address. An app-only token cannot call /me.', '2-1'],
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
    story: 'The operations team asks its assistant to summarize the tracking deployment from Chapter 5. Like the Profile API, the tool makes a second call. This time the identity changes.',
    bridge: 'Alice saw #1042 and her work address. Operations saw the deployment, not her order. Which identity did each API see?',
    text: 'Compare the assistant’s tool access with the server’s permission to read Azure.',
    anchor: '11-mcp-server-to-azure-resource-manager',
    lesson: {
      headline: ['One tool.', 'Two identities.'],
      actors: [['AI agent', Bot], ['MCP server', Boxes], ['Resource Manager', Database]],
      script: [
        ['Ask about tracking', 'The assistant calls a Model Context Protocol (MCP) server. The server validates the incoming token and checks whether the caller may use the summary tool for the tracking group.', '0-1'],
        ['Read as the server', 'Unlike the Profile API, the MCP server does not delegate a user’s identity. It gets a Resource Manager token using its own managed identity.', '1-2'],
        ['Evaluate Azure access', 'Azure checks the MCP server’s Reader role on the tracking group. This is the same group the monitor checked, but the server has its own role assignment.', '2-1'],
        ['Return the summary', 'Operations gets the deployment summary to investigate the delay. The tool never needed Alice’s order, email address or tokens. It has not changed the deployment.', '1-0'],
      ],
      question: 'What if one permission is missing?',
      options: [
        ['Both granted', 'Summary returned', 'The caller can use the tool for this group and the server can read the deployment.'],
        ['No tool access', 'Stopped at MCP', 'The caller cannot use the summary tool. The server makes no Azure request, even if it has Reader.'],
        ['No Reader', 'Stopped at Azure', 'The caller can use the tool, but the server has no permission to read this group.'],
      ],
      takeaway: 'This design uses the server’s own identity downstream. Tool permissions and Azure permissions are separate decisions; neither one implies the other.',
    },
  },
]
