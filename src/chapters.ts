import { Bot, Boxes, Cloud, Database, Fingerprint, Globe, KeyRound, Laptop, Route, Server, ShieldCheck, Ticket, type LucideIcon } from 'lucide-react'
import type { Actor, Step } from './Flow'

type Lesson = {
  headline: [string, string]
  actors: [Actor, Actor, Actor]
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
    story: 'Alice signs in to check an order. The store knows who she is, but should it show her every order?',
    bridge: 'How does the storefront tell the Orders API who Alice is?',
    text: 'How is proving who you are different from getting access?',
    anchor: '1-the-big-picture',
    lesson: {
      headline: ['Signed in.', 'Allowed in?'],
      actors: [['Alice’s app', Laptop], ['Entra ID', 'shield'], ['Orders API', Server]],
      script: [
        ['Authenticate Alice', 'Alice signs in with Microsoft Entra ID. Authentication answers the first question: who is using the app?', '0-1'],
        ['Issue an access token', 'The app receives a token for the Orders API with permission to read orders on Alice’s behalf.', '1-0'],
        ['Authorize the read', 'The API validates the token and checks which order Alice wants. In this store, customers can read only their own orders.', '0-2'],
      ],
      question: 'Which order can Alice read?',
      options: [
        ['Alice’s order', 'Allowed', 'The token permits reads and the order belongs to Alice.'],
        ['Sam’s order', 'Denied', 'Alice is still signed in. The order belongs to someone else, so the ownership check fails.'],
      ],
      takeaway: 'Authentication establishes identity. Authorization decides whether that identity can perform this action on this resource.',
    },
  },
  {
    id: 'tokens', title: 'Inside a token', icon: Ticket,
    pathLabel: 'Tokens',
    story: 'Alice is signed in. The storefront needs her name for the welcome screen and permission to request her order. Those are different jobs.',
    bridge: 'How does a browser get these tokens without a permanent secret?',
    text: 'See who issued a token and which API it belongs to.',
    anchor: '3-id-token-vs-access-token',
    lesson: {
      headline: ['Two tokens.', 'Two audiences.'],
      actors: [['Storefront', Laptop], ['Entra ID', 'shield'], ['Orders API', Server]],
      script: [
        ['Ask for sign-in and API access', 'The storefront asks Entra ID to sign Alice in and requests the Orders.Read scope for its backend.', '0-1'],
        ['Identify the user', 'The ID token tells the storefront about Alice. Its audience is the storefront’s client ID, not the Orders API.', '1-0'],
        ['Call the API', 'The storefront sends the access token. The Orders API verifies the token and checks the requested operation.', '0-2'],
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
    story: 'Rewind to Alice’s first visit. Before the storefront can use either token, the browser has to finish the sign-in exchange.',
    bridge: 'Where does the access token go when Alice opens an order?',
    text: 'Follow a browser sign-in from the first redirect to a cached token.',
    anchor: '7-what-is-pkce',
    lesson: {
      headline: ['One sign-in.', 'Many requests.'],
      actors: [['Browser app', Laptop], ['Entra ID', 'shield'], ['Orders API', Server]],
      script: [
        ['Start sign-in', 'The Microsoft Authentication Library (MSAL) creates a temporary verifier. It sends a derived challenge with the sign-in request.', '0-1'],
        ['Return a code', 'After sign-in and consent, Entra ID redirects the browser back to the app with a short-lived authorization code.', '1-0'],
        ['Prove continuity', 'MSAL submits the code with the original verifier. Entra ID checks it against the challenge. This is Proof Key for Code Exchange (PKCE).', '0-1'],
        ['Cache the result', 'Entra ID issues tokens. MSAL caches them so the app can request an access token silently on later visits.', '1-0'],
        ['Request an order', 'The app attaches the access token to its request. The API still checks the token and Alice’s access to this order.', '0-2'],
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
    story: 'Alice opens her order. The browser now has an access token, but the request must pass both the store’s gateway and the Orders API.',
    bridge: 'What if the store needs to call Azure without Alice?',
    text: 'What does a gateway check, and what must the backend still decide?',
    anchor: '8-apim-and-entra-token-validation',
    lesson: {
      headline: ['One request.', 'Two checks.'],
      actors: [['Storefront', Laptop], ['API Management', 'shield'], ['Orders API', Server]],
      script: [
        ['Reach the gateway', 'The storefront sends a request for Alice’s order to Azure API Management (APIM) with an access token for the Orders API.', '0-1'],
        ['Forward the request', 'In this setup APIM checks the signature, issuer, lifetime, audience and read scope. It forwards the original token to the API.', '1-2'],
        ['Check the order', 'The backend validates the token again and checks ownership. Alice owns this order, so the API returns it through the gateway.', '2-1'],
        ['Return the response', 'APIM passes the order back to the storefront. No second token was needed for this forwarding pattern.', '1-0'],
      ],
      question: 'Where does the request stop?',
      options: [
        ['Wrong audience', 'Gateway', 'This APIM policy rejects a token meant for a different API before the backend receives the request.'],
        ['Wrong owner', 'Backend', 'The token passes the gateway checks. The Orders API denies the read because the order belongs to Sam.'],
        ['Alice’s order', 'Delivered', 'The token meets the gateway policy and Alice owns the order. Both checks pass.'],
      ],
      takeaway: 'APIM can also authenticate to a backend with its own managed identity. In that design the backend sees the gateway identity for that call, not automatically Alice.',
    },
  },
  {
    id: 'managed-identity', title: 'Managed Identity', icon: Cloud,
    pathLabel: 'App identity',
    story: 'Behind the storefront, a monitoring app reads the store’s Azure resource group even when Alice is offline. It needs an identity of its own.',
    bridge: 'What changes when an API needs to act for Alice instead?',
    text: 'Compare a developer with a cloud app to see whose permissions count.',
    anchor: '9-managed-identity',
  },
  {
    id: 'on-behalf-of', title: 'On-Behalf-Of', icon: Route,
    pathLabel: 'Delegation',
    story: 'Alice opens her profile. Unlike the monitoring app, the store’s Profile API needs to call Microsoft Graph as Alice, not as itself.',
    bridge: 'Can a single tool call involve both a caller and a workload?',
    text: 'How can one API call another on behalf of a signed-in user?',
    anchor: '12-on-behalf-of-obo-flow',
    lesson: {
      headline: ['A new token.', 'The same user.'],
      actors: [['Client app', Laptop], ['Profile API', Server], ['Microsoft Graph', Globe]],
      script: [
        ['Receive token A', 'Alice’s app calls the Profile API with a delegated access token. The Profile API is its audience.', '0-1'],
        ['Call Graph with token B', 'The Profile API validates A, then authenticates to Entra ID and exchanges A for a delegated Graph token. It sends only B to Graph.', '1-2'],
        ['Read Alice’s profile', 'Graph evaluates the delegated permission and user context. Here, User.Read lets the app read Alice’s own profile.', '2-1'],
        ['Return the profile', 'The Profile API sends Alice’s profile data to the client. The Graph token stays with the Profile API.', '1-0'],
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
    story: 'The store’s operations team asks its AI assistant for a resource summary. The tool must authorize the caller, then read Azure as a workload.',
    bridge: 'From Alice’s order to the assistant, ask at each hop: who is calling, which API receives the token, and whose permissions count?',
    text: 'Trace the two tokens behind a single request to an MCP server.',
    anchor: '11-mcp-server-to-azure-resource-manager',
    lesson: {
      headline: ['One tool.', 'Two identities.'],
      actors: [['AI agent', Bot], ['MCP server', Boxes], ['Resource Manager', Database]],
      script: [
        ['Ask for a resource summary', 'An agent calls a Model Context Protocol (MCP) server with token A. The server validates the caller and checks permission to use this tool for the demo group.', '0-1'],
        ['Read as the server', 'The server independently gets token B using its managed identity. It calls Azure Resource Manager with B, not the incoming agent token.', '1-2'],
        ['Evaluate Azure access', 'Azure checks the managed identity’s role on the demo group. With Reader, the server can retrieve the resource details.', '2-1'],
        ['Return the tool result', 'The server returns only the authorized summary to the agent. Its Azure token stays on the server.', '1-0'],
      ],
      question: 'Which permission is missing?',
      options: [
        ['Tool access', 'Stopped at MCP', 'The caller cannot use the summary tool. The server makes no Azure request, even if it has Reader.'],
        ['Azure Reader', 'Stopped at Azure', 'The caller can use the tool, but the server has no permission to read this group.'],
        ['Neither', 'Summary returned', 'The caller is authorized for this tool and group. The managed identity can read the group.'],
      ],
      takeaway: 'This design uses the server’s own identity downstream. Tool permissions and Azure permissions are separate decisions; neither one implies the other.',
    },
  },
]
