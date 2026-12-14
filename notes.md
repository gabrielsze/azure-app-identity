# Microsoft Entra ID, OAuth, PKCE, APIM & Managed Identity

*A practical study guide covering authentication flows from frontend applications to Azure Resource Manager.*

---

## 1. The Big Picture

**Microsoft Entra ID authenticates identities and issues tokens. The receiving API validates those tokens and decides what operations are allowed.**

Three important concepts:

| Concept | Purpose |
|---|---|
| Authentication (AuthN) | Verifies who the user or application is |
| Token issuance | Entra issues a signed token for a specific audience |
| Authorization (AuthZ) | Determines what the identity is permitted to do |

Basic flow:

```text
User / Application
       |
       | 1. Authenticate
       v
Microsoft Entra ID
       |
       | 2. Issues access token
       v
Client Application
       |
       | 3. Calls API with Bearer token
       v
Protected API
       |
       | 4. Validates token and permissions
       v
Allow / Deny
```

**Key learning:** A valid access token does not automatically mean the caller has permission to perform every operation.

---

## 2. Important Terminology

| Term | Explanation |
|---|---|
| App Registration | Defines an application's identity and authentication configuration in Entra |
| Enterprise Application | The service principal representing an application within a tenant |
| Client ID | Unique identifier of an application; not a secret |
| Client Secret | Credential used by a confidential application to authenticate |
| ID Token | Identifies the authenticated user to the client application |
| Access Token | Authorizes access to a particular API |
| Bearer Token | Token presented in an HTTP Authorization header |
| Claim | Information inside a token |
| Audience (`aud`) | The intended recipient of the token |
| Issuer (`iss`) | The authority that issued the token |
| Tenant ID (`tid`) | Identifies the Entra tenant |
| Object ID (`oid`) | Identifies a user or service principal |
| Scope (`scp`) | Delegated API permissions |
| Roles (`roles`) | App roles or application permissions, depending on context |
| MSAL | Microsoft Authentication Library, for login and token acquisition |
| PKCE | Security mechanism protecting authorization-code exchange |
| Managed Identity | Azure-managed workload identity without user-managed credentials |
| OBO | On-Behalf-Of flow for obtaining downstream tokens in a user's context |
| Azure RBAC | Azure role-based access control for resource operations |

---

## 3. ID Token vs Access Token

When a user signs into a frontend application through Entra, two different types of tokens are relevant.

### ID Token

Purpose: Tell the frontend which user signed in.

Illustrative claims:

```json
{
  "aud": "frontend-client-id",
  "oid": "user-object-id",
  "name": "Example User",
  "preferred_username": "user@example.com"
}
```

Important observations:

- `aud` is the frontend application's **client ID**, not its URL.
- The ID token provides identity information.
- The frontend (typically MSAL) processes it.
- It should not be sent to your backend as its API bearer token.

### Access Token

Purpose: Authorize a request to a protected API.

Illustrative claims:

```json
{
  "aud": "backend-api-app-id",
  "oid": "user-object-id",
  "azp": "frontend-client-id",
  "scp": "access_as_user",
  "exp": 1790000000
}
```

Important observations:

- `aud` identifies the intended API.
- `scp` describes delegated API permissions.
- `azp` identifies the client application in relevant token versions.
- The backend must validate the token and enforce authorization.

**Remember:**

- ID token = Who signed in?
- Access token = What API can the client attempt to access?

An API access token must be intended for that API. A token with the wrong audience should be rejected.

---

## 4. Azure CLI Authentication Flow

Example:

```bash
az login
```

Conceptual flow:

```text
Azure CLI
    |
    | 1. Initiates login
    v
Microsoft Entra ID
    |
    | 2. User authenticates
    |    (password, MFA, Conditional Access)
    v
Azure CLI
    |
    | 3. Obtains access token for ARM
    v
Azure Resource Manager
    |
    | 4. Validates token
    | 5. Checks Azure RBAC
    v
Azure resources
```

You can explicitly request an ARM token:

```bash
az account get-access-token \
  --resource https://management.azure.com/
```

Then run:

```bash
az vm list
```

Azure CLI uses an ARM access token as a bearer token:

```http
Authorization: Bearer <access_token>
```

ARM checks:

1. Whether the token is valid.
2. Whether its audience is appropriate.
3. Whether the identity has sufficient Azure RBAC permissions.

**Important:** Successfully authenticating through `az login` does not automatically grant Reader or Contributor access.

---

## 5. Frontend + Backend Authentication

Consider this architecture:

```text
React Frontend
      |
      v
Microsoft Entra ID
      |
      v
React Frontend (MSAL)
      |
      | API Access Token
      v
Azure API Management
      |
      v
Node.js Backend
```

Assume two App Registrations:

| Application | Registration |
|---|---|
| React frontend | Frontend App Registration |
| Node.js backend | Backend API App Registration |

The backend exposes a delegated scope such as:

```text
api://backend-app-id/access_as_user
```

### Step 1 — User logs in

The frontend initiates a sign-in using MSAL.

The user is redirected to Entra, which authenticates the user.

### Step 2 — Entra issues tokens

The frontend can obtain:

- ID token, with frontend client ID as its audience.
- Access token, with backend API as its audience.

### Step 3 — Frontend calls backend

Example:

```javascript
const result = await msal.acquireTokenSilent({
  scopes: ["api://backend-app-id/access_as_user"],
  account: msal.getActiveAccount()
});

const response = await fetch(
  "https://api.example.com/orders",
  {
    headers: {
      Authorization: `Bearer ${result.accessToken}`
    }
  }
);
```

The backend receives an API access token, not the frontend's ID token.

**Important:** MSAL acquires tokens, but your application code or an HTTP interceptor is responsible for attaching them to your API requests.

---

## 6. Does MSAL Request a New Token Every Time?

Not necessarily.

When your application calls:

```javascript
await msal.acquireTokenSilent(...)
```

MSAL generally performs the following:

```text
Application requests access token
            |
            v
MSAL checks token cache
            |
       +----+----+
       |         |
    Valid      Missing /
    token      Expired
       |         |
       v         v
    Reuse      Attempt silent
    token      token acquisition
                 |
                 v
              Entra ID
```

If a valid token exists in its cache, MSAL can reuse it.

If not, MSAL can attempt to obtain a new token silently. Sometimes user interaction is required.

**Key learning:** Calling `acquireTokenSilent()` before every backend request does not necessarily cause a network request to Entra every time.

---

## 7. What Is PKCE?

PKCE = **Proof Key for Code Exchange**.

It protects the OAuth 2.0 Authorization Code Flow.

This is particularly important for browser and mobile applications because they cannot securely store permanent client secrets.

### Without PKCE

```text
Frontend -> Entra
           User logs in

Entra -> Frontend
         Authorization code

Frontend -> Entra
            Exchange code for tokens
```

Problem: What if an attacker intercepts the authorization code?

They might try to exchange it for access tokens.

### With PKCE

The frontend generates two values:

**Code Verifier**

A randomly generated secret kept by the frontend.

**Code Challenge**

A derived value, normally:

```text
code_challenge =
BASE64URL(SHA256(code_verifier))
```

The flow becomes:

```text
Frontend
   |
   | 1. Generates code_verifier
   | 2. Derives code_challenge
   |
   | 3. Sends code_challenge
   v
Microsoft Entra ID
   |
   | 4. Authenticates user
   | 5. Returns authorization code
   v
Frontend
   |
   | 6. Sends authorization code
   |    + original code_verifier
   v
Microsoft Entra ID
   |
   | 7. Recomputes challenge
   | 8. Verifies matching values
   v
Issues tokens
```

Even if an attacker steals the authorization code, they generally cannot redeem it without the original verifier.

**Key learning:** PKCE protects authorization-code redemption. It does not replace authentication, API permission checks or defenses against XSS.

MSAL handles PKCE automatically for supported SPA flows.

---

## 8. APIM and Entra Token Validation

Azure API Management can validate Microsoft Entra access tokens before forwarding API requests to your backend.

Architecture:

```text
React Frontend
       |
       | Bearer Access Token
       v
Azure API Management
       |
       | Validate JWT
       | - Signature
       | - Issuer
       | - Audience
       | - Expiration
       | - Required scopes/claims
       v
Node.js Backend
       |
       | Business authorization
       v
Application / Database
```

### Relevant APIM Policies

- `validate-azure-ad-token`
- `validate-jwt`

Illustrative configuration:

```xml
<validate-azure-ad-token
    tenant-id="YOUR_TENANT_ID"
    failed-validation-httpcode="401">

    <audiences>
        <audience>YOUR_BACKEND_API_AUDIENCE</audience>
    </audiences>

    <required-claims>
        <claim
            name="scp"
            match="any"
            separator=" ">
            <value>access_as_user</value>
        </claim>
    </required-claims>

</validate-azure-ad-token>
```

APIM can validate the incoming JWT using Entra issuer metadata and signing keys. It does not need to exchange the token for another token simply to validate it.

### Should the backend validate the token again?

Recommended for defense in depth when the user's token is forwarded to the backend.

APIM performs gateway-level validation.

The backend should still enforce:

- API permissions.
- User-level permissions.
- Resource ownership.
- Business authorization.

For example, a valid user token does not mean that user can read another customer's orders.

Also, restrict direct backend access so callers cannot bypass APIM's security policies.

### Two APIM Authentication Patterns

| Pattern | How it works |
|---|---|
| Forward user token | APIM validates and forwards the original API access token |
| APIM Managed Identity | APIM obtains its own access token to authenticate to backend |

In the second pattern, the backend sees APIM's workload identity for that authentication step. If the backend needs the original user identity, that requires a separate, trusted design.

---

## 9. Managed Identity

Managed Identity allows Azure-hosted applications to authenticate to supported resources without managing client secrets or certificates.

Two types:

| Type | Description |
|---|---|
| System-assigned | Identity tied to the lifecycle of one Azure resource |
| User-assigned | Standalone identity that can be associated with multiple supported resources |

### Example: Azure Container Apps

When you enable System-Assigned Managed Identity:

1. Azure creates a service principal in Entra.
2. Azure associates that identity with the Container App.
3. Azure manages the underlying authentication credentials.
4. Your code can use the identity to request access tokens.

You must still assign appropriate permissions, such as Azure RBAC Reader.

### How Managed Identity Obtains a Token

```text
MCP Server / Backend
        |
        | 1. Requests ARM token
        v
ManagedIdentityCredential
        |
        | 2. Calls managed identity endpoint
        v
Azure Managed Identity Infrastructure
        |
        | 3. Authenticates using
        |    Azure-managed credentials
        v
Microsoft Entra ID
        |
        | 4. Issues ARM access token
        v
Managed Identity Endpoint
        |
        | 5. Returns token to application
        v
MCP Server / Backend
        |
        | 6. Calls ARM with bearer token
        v
Azure Resource Manager
        |
        | 7. Checks Azure RBAC
        v
Azure resources
```

### Node.js Example

```javascript
import {
  ManagedIdentityCredential
} from "@azure/identity";

const credential =
  new ManagedIdentityCredential();

const token = await credential.getToken(
  "https://management.azure.com/.default"
);
```

Notice there is no:

- Username/password.
- Client secret.
- User-managed certificate.

Azure handles the underlying workload authentication credentials.

### What Is Hidden vs Exposed?

| Component | Visible to application? |
|---|---|
| Managed Identity Client ID | Yes |
| Managed Identity Principal ID | Yes |
| Managed Identity token endpoint | Yes |
| Access token | Yes |
| Azure-managed private credentials | No |
| Underlying credential rotation | Managed by Azure |

For Azure Container Apps, the environment makes managed identity endpoint information available to the container.

The application can request an access token, but does not directly receive the underlying certificate or private key.

**Key learning:** Managed Identity hides the underlying credentials, not the access token itself.

---

## 10. DefaultAzureCredential vs ManagedIdentityCredential

### ManagedIdentityCredential

```javascript
const credential =
  new ManagedIdentityCredential();
```

Explicitly selects Managed Identity authentication.

Useful when your production application should authenticate using its Azure-managed identity.

### DefaultAzureCredential

```javascript
const credential =
  new DefaultAzureCredential();
```

Uses a credential chain to try supported authentication mechanisms.

Depending on the environment and configuration, these can include:

- Environment credentials.
- Managed Identity.
- Developer credentials, such as Azure CLI.

Example behavior:

```text
Local development
    |
    v
Azure CLI login
    |
    v
Developer identity


Azure Container Apps
    |
    v
Managed Identity
    |
    v
Workload identity
```

The actual credential chosen depends on the available credentials and chain configuration.

For production, prefer deliberately choosing the intended credential mechanism so the application does not accidentally use another available identity.

---

## 11. MCP Server to Azure Resource Manager

Consider the architecture we've been discussing:

```text
Azure CLI / AI Agent
         |
         | Token A
         | aud = MCP Server API
         v
Azure MCP Server
(Hosted on Container Apps)
         |
         | Validates incoming token
         |
         | Requests ARM token
         v
Azure Managed Identity Infrastructure
         |
         v
Microsoft Entra ID
         |
         | Token B
         | aud = Azure Resource Manager
         v
Azure MCP Server
         |
         | Calls ARM with Token B
         v
Azure Resource Manager
         |
         | Azure RBAC check
         v
VM configurations / subscriptions
```

### Why Are There Two Tokens?

| | Token A | Token B |
|---|---|---|
| Caller | CLI / AI Agent | MCP Server |
| Target | MCP Server | ARM |
| Audience | MCP API | Azure Resource Manager |
| Identity | Caller identity | MCP Managed Identity |
| Authorization | MCP API permissions | Azure RBAC |

Token A cannot normally be reused for ARM because its intended audience is the MCP Server.

The MCP Server obtains Token B independently using Managed Identity.

### Important Security Implication

With this architecture, ARM sees the MCP Server's Managed Identity, not automatically the original user.

If the MCP Server has subscription Reader permissions, it may be able to read resources that the calling user cannot personally access.

Therefore, protect both:

1. **Incoming:** Who can call the MCP Server, and which tools are they allowed to invoke?
2. **Outgoing:** What Azure resources can the MCP Server access through Managed Identity?

These are separate authorization boundaries.

---

## 12. On-Behalf-Of (OBO) Flow

OBO is relevant when a backend needs to call another API **in the context of the signed-in user**.

Example:

```text
React Frontend
       |
       | Token A
       | aud = Backend API
       v
Node.js Backend
       |
       | OBO token request
       | using Token A as assertion
       v
Microsoft Entra ID
       |
       | Token B
       | aud = Microsoft Graph
       v
Node.js Backend
       |
       | Calls Microsoft Graph
       v
Microsoft Graph
```

The backend receives a delegated user access token intended for itself.

It exchanges that token through an OBO flow for a new access token intended for the downstream API.

The downstream API can then evaluate delegated permissions and the user's access.

### OBO vs Managed Identity

| | OBO | Managed Identity |
|---|---|---|
| Identity | Delegated user context | Workload identity |
| Input token needed | Yes | No |
| Downstream token | Represents delegated user context | Represents application identity |
| Typical use | User-specific API operations | Service-owned automation |
| Permissions | Delegated permissions and user access | Application permissions or Azure RBAC |

**Key distinction:** OBO exchanges an incoming user token for a downstream token. Managed Identity independently acquires a token using the application's own workload identity.

---

## 13. API Permissions vs Azure RBAC

These are different authorization mechanisms.

| Example | Permission mechanism |
|---|---|
| Read Microsoft Graph user information | Graph API permissions |
| Call custom backend API | Exposed API scopes / app roles |
| List Azure VMs | Azure RBAC |
| Read a resource group | Azure RBAC |
| Service-to-service application permissions | App roles or resource-specific authorization |

### Delegated Permissions

Used when an application is acting on behalf of a signed-in user.

Example:

```text
scp = User.Read
```

The API evaluates the delegated permission and applicable user access.

### Application Permissions

Used when an application operates as itself, without a signed-in user.

For Microsoft Graph, these are commonly expressed as application roles in the `roles` claim.

### Azure RBAC

Controls access to Azure resources.

Example:

```text
Managed Identity
      |
      | Assigned Reader role
      v
Azure Subscription
      |
      | Allowed operations
      v
Read VM configurations
```

Entra token issuance and Azure RBAC authorization are separate steps.

---

## 14. Best Practices

### Frontend Authentication

- Use Microsoft Entra with Authorization Code Flow + PKCE.
- Prefer MSAL rather than implementing OAuth yourself.
- Use ID tokens for client authentication context, not backend API authorization.
- Use API-specific access tokens for backend calls.
- Reuse MSAL's built-in token caching and renewal.
- Avoid storing sensitive tokens unnecessarily.
- Protect the application against XSS.

### Backend APIs

- Validate the access token's signature, issuer, audience, expiration and relevant permissions.
- Do not accept ID tokens as API bearer tokens.
- Enforce user-level and data-level authorization.
- Use HTTPS.
- Avoid logging access tokens.

### APIM

- Validate Entra tokens using APIM policies.
- Check required scopes or roles.
- Use rate limiting and other gateway controls.
- Prevent direct backend bypass.
- Consider defense-in-depth validation at the backend.

### Managed Identity

- Prefer Managed Identity for supported Azure-hosted workloads.
- Avoid long-lived client secrets where possible.
- Assign least-privilege Azure RBAC roles.
- Scope role assignments narrowly.
- Use deliberate credential selection in production.
- Protect the managed identity token endpoint from untrusted code.

### MCP Servers

- Independently secure incoming MCP requests.
- Independently secure outgoing Azure resource access.
- Understand whether downstream calls use user or workload identity.
- Avoid granting excessive subscription-wide permissions.
- Apply tool-level authorization and appropriate auditing.

---

## 15. Common Misconceptions

| Misconception | Correct Understanding |
|---|---|
| ID token audience is frontend URL | It normally identifies the frontend client ID |
| Every API call requires a new Entra token | MSAL can reuse cached access tokens |
| ID token can call backend APIs | Use an access token for the backend |
| Valid token means full authorization | API permissions and RBAC are separate checks |
| APIM must call Entra for every JWT validation | APIM can validate using issuer metadata and signing keys |
| Managed Identity hides access tokens | It hides underlying authentication credentials |
| MCP can reuse incoming API token for ARM | ARM generally requires an ARM-audience token |
| Managed Identity uses original user permissions | It operates with the workload's identity |
| PKCE replaces user authentication | It protects authorization-code exchange |
| OBO and Managed Identity are the same | OBO delegates user context; Managed Identity uses workload identity |

---

## 16. Troubleshooting Checklist

Whenever you're investigating an authentication or authorization issue, ask:

1. **Who is calling?** User, frontend client, service principal or managed identity?
2. **What token is involved?** ID token or access token?
3. **What is the audience (`aud`)?** Does it match the receiving API?
4. **Who issued it (`iss`)?** Is the issuer trusted?
5. **How was the token obtained?** PKCE, client credentials, OBO or Managed Identity?
6. **What permissions are required?** Scopes, app roles, RBAC or business permissions?
7. **Where is the token validated?** APIM, backend or ARM?
8. **Can a caller bypass the intended gateway?**
9. **What identity does the next downstream API see?** End user or workload?

---

## 17. Official Microsoft References

- [OAuth 2.0 Authorization Code Flow & PKCE](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow)
- [Microsoft Entra Access Tokens](https://learn.microsoft.com/en-us/entra/identity-platform/access-tokens)
- [Microsoft Entra ID Tokens](https://learn.microsoft.com/en-us/entra/identity-platform/id-tokens)
- [On-Behalf-Of Flow](https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-on-behalf-of-flow)
- [Managed Identities for Azure Resources](https://learn.microsoft.com/en-us/entra/identity/managed-identities-azure-resources/overview)
- [Azure Identity JavaScript SDK](https://learn.microsoft.com/en-us/javascript/api/overview/azure/identity-readme)
- [APIM Validate Microsoft Entra Token](https://learn.microsoft.com/en-us/azure/api-management/validate-azure-ad-token-policy)
- [APIM Validate JWT](https://learn.microsoft.com/en-us/azure/api-management/validate-jwt-policy)

---

## Final Mental Model

**Every time a system needs to call a protected API, ask four questions:**

**1. Who is calling?**

A user or an application?

**2. Which API is being called?**

That determines the required access token audience.

**3. How does the caller obtain its token?**

Interactive login, PKCE, client credentials, Managed Identity or OBO.

**4. What permissions are enforced?**

Scopes, application roles, Azure RBAC or application-level authorization.

Once these four questions are answered, most Entra authentication architectures become much easier to reason about.