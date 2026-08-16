# Production OTP SMS — MeliPayamak

## Scope and supplied contract

MeliPayamak is the approved production OTP generation/delivery adapter for Lingowhiiz. It is not an identity provider and does not own application sessions, users, roles, or authorization.

The owner-supplied contract defines one server-side request:

```text
POST <SMS_OTP_ENDPOINT>
Content-Type: application/json
Accept: application/json

{"to":"09123456789"}
```

The response is a JSON object with a generated numeric `code` string and an informally documented `status` field. No message, template, sender, or application-generated code field is sent because the supplied contract defines none. A successful 2xx response plus a valid code is the success boundary; no undocumented status value or Persian status text is interpreted. The raw body and status text are never exposed or logged.

## Architecture adaptation

The local provider continues generating an application OTP using `OTP_LENGTH`, whose default is six. Production instead lets MeliPayamak generate and send the OTP. The request flow is:

1. Normalize and validate the Iranian mobile number to canonical `+98...` form.
2. Apply existing phone, network, and global rate limits.
3. Under the existing phone advisory lock and serializable transaction, enforce resend cooldown, invalidate an older challenge, and reserve a new challenge with an expired, nonnumeric placeholder hash plus a pending delivery row.
4. Commit before network I/O. The reserved challenge's cooldown prevents a concurrent request from sending a second provider OTP, while its expired state makes verification impossible.
5. Convert only the provider payload number from `+989123456789` to `09123456789` and call MeliPayamak once with the configured abortable timeout.
6. Validate the bounded provider response, immediately derive the existing challenge-bound HMAC from the returned code, and stop retaining the plaintext value.
7. Under the same phone advisory lock in a second short serializable transaction, persist only the HMAC, activate challenge expiry, mark delivery sent, and write bounded audit metadata.
8. On provider, response-validation, or finalization failure, invalidate the challenge and mark the delivery failed. There is no production fallback and no automatic retry.

Existing expiry, resend cooldown, maximum attempts, timing-safe comparison, single-use consumption, session rotation, account-status enforcement, role assignment, RBAC, and anti-enumeration behavior remain unchanged. No Prisma schema or migration is required.

## OTP length compatibility

The supplied example contains a ten-digit code, while development defaults to six digits and permits configured generation from six through eight. Lingowhiiz therefore accepts provider/user verification codes only when they contain 6–12 ASCII digits. Six is the narrowest safe lower bound because it preserves the existing application minimum; 12 is a conservative upper bound that admits the documented ten-digit behavior without truncating or transforming it. Development generation still follows `OTP_LENGTH` and is not silently changed to ten digits.

The login UI uses numeric input mode, one-time-code autocomplete, a provider-neutral Persian label, and a 12-character ceiling. The server remains authoritative and applies the same 6–12 digit policy.

## Endpoint, SSRF, and TLS security

`SMS_OTP_ENDPOINT` is a server-only secret because its URL path contains the provider credential. It is validated only when the production SMS domain is exercised. Validation requires:

- an absolute `https:` URL;
- exact hostname `console.melipayamak.com`;
- no URL username or password;
- no query, fragment, or nonstandard port;
- no redirect following.

The endpoint comes only from trusted server environment configuration. Browser, request, query, header, cookie, or database values cannot select it. Native `fetch` is used with normal certificate validation; no custom HTTPS agent, TLS bypass, or `NODE_TLS_REJECT_UNAUTHORIZED` change exists. DNS, connection, TLS, timeout, redirect, and HTTP failures fail closed.

## Request, response, and timeout behavior

The adapter uses native `fetch` and `AbortController`, with `SMS_TIMEOUT_MS` defaulting to 5000 milliseconds and constrained by the existing 500–15000 range. There is no automatic retry because the provider contract does not define idempotency.

Responses must be 2xx, no larger than 4 KiB, valid JSON, and a top-level non-array object containing a 6–12 digit string `code`. Missing, empty, whitespace, alphabetic, malformed, short, or excessive codes fail closed. HTML and malformed JSON fail closed. The loosely documented `status` does not override a valid code and is neither shown nor logged.

## Persistence, logging, and public errors

Only the challenge-bound HMAC, hashed recipient, provider identifier, attempt count, delivery state/timestamps, and bounded audit identifiers are persisted. The plaintext OTP, request body, raw response, response status text, full phone, endpoint, and credential are prohibited from database records, audit metadata, logs, and browser responses.

Structured provider logs use the stable event `sms_provider_request` and contain only provider `melipayamak`, operation `otp.send`, outcome, safe failure category, HTTP status where available, duration, and request ID. Public errors retain the existing non-exposing authentication contract and never reveal provider name, credential state, status body, or account existence.

## Production configuration

Conceptual Runflare configuration:

```text
SMS_PROVIDER=production
SMS_OTP_ENDPOINT=<secret value from MeliPayamak>
SMS_TIMEOUT_MS=5000
```

In the Runflare editor, the endpoint entry must be entered as separate name and value fields:

```text
Name:
SMS_OTP_ENDPOINT

Value:
<the newly rotated full MeliPayamak OTP API URL>
```

The value field contains only the URL, not `SMS_OTP_ENDPOINT=https://...`. `SMS_API_KEY`, `SMS_TEMPLATE_ID`, and `SMS_SENDER` remain legacy reserved variables and are unused by this adapter. Do not add the endpoint to Git, `.env.example`, build arguments, screenshots, tickets, or logs.

The endpoint originally shared during development communication must be rotated/regenerated before public launch. Revoke the old endpoint if supported. Only the new endpoint belongs in Runflare, and it must never be committed.

## Build and test strategy

Production SMS configuration is runtime-only. `npm run build` and a production-only install/build require neither the endpoint nor OTP/database/storage secrets. Unit tests inject a fake transport and use only a placeholder endpoint under the exact allowed hostname. Integration tests inject an in-process provider-generated ten-digit code. E2E uses development/test behavior. Automated validation must never call MeliPayamak or send real SMS.

Focused automated coverage includes phone conversion, HTTP method/headers/body, endpoint validation, redirect/TLS posture, abort timeout, HTTP/network/JSON/shape/size failures, 6–12 digit compatibility, logging secrecy, HMAC-only persistence, wrong/expired/exhausted/replayed challenges, invalid-provider invalidation, and normal session creation.

## Owner-only production smoke procedure

Do not automate this procedure. After the owner configures a newly rotated endpoint in Runflare:

1. Confirm deployment liveness and readiness are healthy.
2. Open `/login`.
3. Enter an owner-controlled test Iranian mobile number.
4. Request OTP once.
5. Confirm exactly one SMS is received.
6. Enter the received code.
7. Confirm authentication succeeds.
8. Confirm the same code cannot be reused.
9. Log out.
10. Review logs for a safe provider operation and verify that no code, phone, endpoint, token, raw body, or provider status text appears.

Until this procedure succeeds with the rotated credential, the adapter is implemented and automatically verified but real production SMS must not be described as operational.
