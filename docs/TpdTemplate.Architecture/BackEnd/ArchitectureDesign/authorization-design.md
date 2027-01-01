# Authorization Design

**Scope:** who the caller is (JWT checking, sign-in providers) and what they may do (policies, row-level visibility).

**Open this document when you add an endpoint, when behaviour depends on who asks, or to enable a sign-in provider.**

---

## 1. Responsibility

| Question | Answered by | Refusal |
|---|---|---|
| Is this token genuine, and ours? | `IJwtTokenValidator` | 401 |
| May this kind of user call this endpoint? | a policy on the action | 403 |
| May this user see or change **this row**? | the handler, in its query | 404 |
| May this user do this, given the content of the request? | the handler | 403 |

The API issues no token, except in development. It has no login page, no session and no refresh: the client signs in with a
provider, and sends the token it got in `Authorization: Bearer <token>`.

---

## 2. Authentication

### 2.1 Our own check

[`JwtTokenValidator`](../../../../src/TpdTemplate.Infrastructure/Identity/JwtTokenValidator.cs) owns the **rules**; the cryptography is
`Microsoft.IdentityModel`'s. The issuer of the token selects the provider, then everything is verified against that provider:

```csharp
s_handler.ValidateTokenAsync(token, new TokenValidationParameters
{
    ValidIssuers = provider.Settings.Issuers,
    ValidAudiences = provider.Settings.Audiences,
    IssuerSigningKeys = keys,
    // Pinned per provider: prevents "none" and passing a public key off as an HMAC secret.
    ValidAlgorithms = provider.OidcKeys is null
        ? [SecurityAlgorithms.HmacSha256]
        : [SecurityAlgorithms.RsaSha256, SecurityAlgorithms.EcdsaSha256],
    ValidateIssuerSigningKey = true,
    RequireSignedTokens = true,
    RequireExpirationTime = true,
    ClockSkew = TimeSpan.FromMinutes(1)
});
```

Reading the issuer before the signature is verified is safe: it only selects which keys must have signed the token. Public keys
come from the provider's discovery document ([`OidcSigningKeys`](../../../../src/TpdTemplate.Infrastructure/Identity/OidcSigningKeys.cs)) and are cached for 12 hours. A
token that names an unknown key makes the request wait for fresh keys, so a key rotation goes unnoticed; this happens at most once a minute, so that garbage tokens
cannot flood the provider. While the provider is unreachable, the known keys stay in use.

[`JwtAuthenticationHandler`](../../../../src/TpdTemplate.Infrastructure/Identity/JwtAuthenticationHandler.cs) plugs the validator into ASP.NET
Core as the scheme `Bearer`, so `[Authorize]` and policies work as usual.

### 2.2 The principal

Only the claims the application uses are copied, under one vocabulary whatever the provider:

| Claim | Value |
|---|---|
| id | `<provider>\|<sub>`: a subject is only unique within its provider |
| name | `name` |
| e-mail | `email`, **only if `email_verified` is true**. An unverified address is whatever its owner typed |
| role `Admin` | the verified e-mail is in `Authentication:AdminEmails`, or the token has a `role` claim and the provider has `TrustRoleClaims` |

A use case reads it through [`ICurrentUser`](../../../../src/TpdTemplate.Application/Abstractions/Identity/ICurrentUser.cs): `Id`, `Email`, `Name`,
`IsAuthenticated`, `IsAdmin`. Outside a request `Id` is `"system"`.

---

## 3. Endpoint access — policies

### 3.1 The default is closed

From [`IdentityDependencyInjection.cs`](../../../../src/TpdTemplate.Infrastructure/Identity/IdentityDependencyInjection.cs):

```csharp
services.AddAuthorizationBuilder()
    // An endpoint that says nothing requires a signed-in user. Opening one takes an explicit [AllowAnonymous].
    .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build())
    .AddPolicy(Policies.Admin, policy => policy.RequireRole(Roles.Admin));
```

### 3.2 The three levels

| Level | How | Today |
|---|---|---|
| public | `[AllowAnonymous]` / `.AllowAnonymous()` | the list of products and of categories; reading `site-settings`; `/health`; `/dev/token` in development |
| signed in | nothing | the detail of a product, `customers/me`, orders |
| administrator | `[Authorize(Policy = Policies.Admin)]` | changing the catalogue, changing `site-settings`, `orders/export` |

### 3.3 Adding a policy

A constant in `Policies`, one `AddPolicy` line, the attribute on the action. Never write a role name in a controller.

### 3.4 Adding an endpoint — the checklist

1. **State its policy**, in the spec and in the pull request, even when it is the default.
2. Does it return or change rows that belong to someone? Then filter by owner (§6).
3. Does the answer depend on the content of the request? Then check it in the handler (§7).
4. Take identity from `ICurrentUser`, never from the route or the body.
5. Test the refusals: another user, and a non-administrator.

---

## 4. Configuration

Section `Authentication` ([`AuthenticationSettings`](../../../../src/TpdTemplate.Infrastructure/Identity/AuthenticationSettings.cs)). Providers are
keyed by name, so an environment variable can target one of them.

| Setting | Meaning |
|---|---|
| `Providers:<Name>:Enabled` | a disabled provider's tokens are refused |
| `Authority` | OpenID Connect provider (https). Its public keys are downloaded |
| `SigningKey` | instead of `Authority`: a shared HS256 key of at least 32 bytes. A secret |
| `Issuers`, `Audiences` | accepted `iss` and `aud`. An issuer belongs to one provider only |
| `TrustRoleClaims` | accept the token's `role` claims |
| `AdminEmails` | accounts that get the Admin role |

A wrong setup stops the application **at startup**, rather than answering 401 at runtime.

**`Local`** is the development provider: `appsettings.Development.json` holds its key, and `POST /dev/token` with
`{ "email", "name", "isAdmin" }` returns a token. The endpoint exists in the Development environment only.

---

## 5. Sign-in providers

### 5.1 Enabling Google

1. In the Google Cloud console, create an **OAuth client id** for the front end.
2. The front end signs the user in (Google Identity Services) and receives an **ID token**.
3. It sends that ID token as the bearer. Not the access token: Google's is opaque, not a JWT, and is not meant for us.
4. Configure the API. `appsettings.json` already has the authority and the issuers:
   ```bash
   Authentication__Providers__Google__Enabled=true
   Authentication__Providers__Google__Audiences__0=<client id>.apps.googleusercontent.com
   Authentication__AdminEmails__0=admin@example.com
   ```

The audience check is what makes this safe: without it, a token that Google issued for any other application would be accepted here.
Google knows nothing of our roles, hence `AdminEmails`. Google's ID tokens live about an hour; the front end gets a new one.

Any Google account can then sign in. If only some should, that is a rule to add. A signed-in user is not yet a customer: they register with
`POST /api/v1/customers/me`, which links `Customer.ExternalId` to their id.

### 5.2 Adding another OpenID Connect provider

Configuration only, under a new name:

```json
"Contoso": {
  "Enabled": true,
  "Authority": "https://login.contoso.example",
  "Issuers": [ "https://login.contoso.example" ],
  "Audiences": [ "<client id or API identifier>" ]
}
```

Check before you rely on it:

- `Issuers` must equal the token's `iss` exactly, trailing slash included.
- The provider must send `email_verified`. Some do not (Entra ID, for example): the user then has no e-mail, cannot be in `AdminEmails` and cannot
  register as a customer. Trusting that provider's addresses is a decision to make in `CreatePrincipal`.
- Set `TrustRoleClaims` **only for an issuer you control**. It gives whoever issues the token the power to name administrators. The claim must be called `role`.
- The same person signing in with two providers is two users: ids are prefixed with the provider's name. Renaming a provider orphans its users.

Providers that are not OpenID Connect and only issue opaque tokens cannot be used directly; put an identity broker in front.

---

## 6. Row-level visibility

Visibility is part of the **query**, not a check after it. From
[`OrdersChangeStatus.cs`](../../../../src/TpdTemplate.Application/Features/Orders/Commands/OrdersChangeStatus.cs):

```csharp
/// <summary>Someone else's order is "not found", so that its existence does not leak.</summary>
private IQueryable<Order> VisibleOrders()
{
    if (currentUser.IsAdmin) return unitOfWork.Order.Entities;

    string externalId = currentUser.Id;
    return unitOfWork.Order.Entities.Where(o =>
        unitOfWork.Customer.Entities.Any(c => c.Id == o.CustomerId && c.ExternalId == externalId));
}
```

The same condition is in `GetOrderById` and `GetMyOrdersPaged`. It is written per slice, so a new use case on orders must add it: nothing does it for you.

---

## 7. Refusing

- Not their row: 404, through the filter.
- Their row, but not their right: `ForbiddenException`, first in the handler, before loading anything:
  ```csharp
  if (request.Status == OrderStatus.Confirmed && !currentUser.IsAdmin)
      throw OrderErrors.ConfirmForbidden.ForbiddenException();
  ```
- A refusal by the scheme or by a policy has a status and no body. The reason is not told to the caller.

---

## 8. Anti-patterns

| Don't | Do |
|---|---|
| accept a user or customer id in the body for "my" data | `ICurrentUser.Id` |
| load the row, then compare its owner | filter in the query |
| `IHttpContextAccessor` or `ClaimsPrincipal` in Application | `ICurrentUser` |
| match users by e-mail | the id: an address can change hands |
| log a token, or keep it for later | nothing outside the handler of the scheme sees it |
| turn off a check "to make it work" | fix `Issuers` or `Audiences` |

---

## 9. Registration

`AddIdentity`, called by `AddInfrastructure`. In [`Program.cs`](../../../../src/TpdTemplate.Api/Program.cs), `UseCors`, then `UseAuthentication`, then
`UseAuthorization`. Browsers need the origin of the front end in `Cors:AllowedOrigins`.

## 10. Testing

- **Token checks**, over HTTP and against a stub provider:
  [`AuthenticationTests`](../../../../tests/TpdTemplate.Api.Tests/AuthenticationTests.cs),
  [`OidcProviderTests`](../../../../tests/TpdTemplate.Api.Tests/OidcProviderTests.cs) (key rotation, algorithm confusion, unverified e-mail),
  [`AuthenticationSettingsTests`](../../../../tests/TpdTemplate.Api.Tests/AuthenticationSettingsTests.cs).
- **Row-level rules**, in scenarios: `Given Bob is a registered customer`, `When order 1 is requested`, `Then the resource is not found`.
- A scenario goes through the mediator, not HTTP: it does **not** prove an endpoint's policy. That takes an API test.
