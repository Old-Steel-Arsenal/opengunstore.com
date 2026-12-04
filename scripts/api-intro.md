ATF FFL licensee data and a multi-distributor firearms catalog over JSON/HTTPS.

**Base URL:** `https://api.oldsteelarsenal.com`

# Getting started

Access is by application: [request an API key](https://allalphaarmory.com/data-api/#request-access). We issue a **client id** and a **secret**, plus the scopes your agreement covers:

| Scope | Gives you |
|---|---|
| `ffl:read` | `/v1/ffl/search`, `/v1/ffl/{license}`: national licensee listing |
| `ffl:verify` | `/v1/ffl/{license}/verify`: live check against ATF eZ Check |
| `catalog:read` | `/v1/catalog/*`: products, offers, facets, changes, inventory and cost history |

Keep the secret server-side. Never ship it in a browser or mobile app.

Catalog endpoints expose a change cursor: fetch once, then ask only for what changed since your last cursor. Cursors never expire.

# Authentication

Every `/v1/*` request carries three headers:

| Header | Value |
|---|---|
| `x-client-id` | your client id |
| `x-timestamp` | current unix time in seconds (±300 s of server time) |
| `x-signature` | hex HMAC-SHA256 of the message below, keyed with your secret |

```
message   = client_id + timestamp + METHOD + path + raw_body
signature = hex( hmac_sha256( secret, message ) )
```

- `METHOD` is uppercase. `path` is the URL path only: no host, no query string. URL-encode path segments before signing, exactly as sent.
- `raw_body` is the exact bytes you send (empty for `GET`). Serialize JSON once and sign those bytes; re-serializing can reorder keys and break the signature.
- The query string is not signed; it is protected by TLS.

When we rotate your secret, the previous one keeps working for 24 hours.

## Python

```python
import hashlib, hmac, json, time, urllib.request

BASE, CID, SECRET = "https://api.oldsteelarsenal.com", "my-client", "…"

def call(method: str, path: str, payload: dict | None = None):
    body = b"" if payload is None else json.dumps(payload).encode()
    ts = str(int(time.time()))
    sig = hmac.new(SECRET.encode(), f"{CID}{ts}{method}{path}".encode() + body,
                   hashlib.sha256).hexdigest()
    req = urllib.request.Request(BASE + path, data=body or None, method=method,
        headers={"x-client-id": CID, "x-timestamp": ts, "x-signature": sig,
                 "content-type": "application/json"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r)

call("POST", "/v1/ffl/search", {"zip": "76648", "radius_miles": 25})
```

## Node.js

```js
import { createHmac } from 'node:crypto'

const BASE = 'https://api.oldsteelarsenal.com', CID = 'my-client', SECRET = '…'

export async function call(method, path, payload) {
  const body = payload === undefined ? '' : JSON.stringify(payload)
  const ts = String(Math.floor(Date.now() / 1000))
  const sig = createHmac('sha256', SECRET).update(CID + ts + method + path + body).digest('hex')
  const r = await fetch(BASE + path, {
    method, body: body || undefined,
    headers: { 'x-client-id': CID, 'x-timestamp': ts, 'x-signature': sig, 'content-type': 'application/json' },
  })
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`)
  return r.json()
}
```

# Errors

| Code | Meaning | What to do |
|---|---|---|
| 401 | Authentication failed: missing headers, unknown or disabled client, bad signature, or timestamp outside ±300 s | Fix signing; check your server clock |
| 401 `tenant suspended` | Your account is stopped; the credential itself is fine | Contact us |
| 403 | Authenticated, but your client lacks the endpoint's scope | Ask us to add the scope |
| 404 | ZIP, license or UPC not found | Treat as no result |
| 422 | Invalid or empty request | Fix the request |
| 429 | Live verification budget exhausted (`verify` only); `detail` names the tier | Back off; use your cached answer |
| 502 | ATF upstream failure (`verify` only) | Use your cached answer; retry later |

Every response carries an `X-Request-ID` header. Include it when you contact us about a failed call.

Time out after a few seconds, fall back to your last cached answer, and never block a checkout or sale on a lookup.
