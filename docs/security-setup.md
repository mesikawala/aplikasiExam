# Security configuration

## Local-only student test token

The student login token `111111` is a development convenience only. It is accepted only when all of these are true:

- `NODE_ENV=development`;
- `ALLOW_TEST_CLASS_TOKEN=true` is explicitly set;
- `DATABASE_URL` points to `localhost`, `127.0.0.1`, or `::1`.

The bypass is disabled on Vercel and against remote databases, even if the opt-in flag is accidentally enabled. Production and Preview must use the regular unexpired class token.

## Require the Android app for exams

The request header `x-edutest-client` is not trusted as proof of an app. When the app gate is enabled, the first request to open an exam must include a Google Play Integrity Standard token. The backend asks Google to decode it and checks the request hash, package name, timestamp, recognized app, and device integrity. After that first check, a short-lived, HttpOnly, exam-scoped cookie authorizes that attempt's answer and heartbeat requests. This avoids calling Google's decode API for every answer.

Keep the gate disabled until the Android app and Google Play project are configured. Set these server variables in Vercel only when ready:

```text
EDUTEST_REQUIRE_ANDROID_EXAM_APP=true
PLAY_INTEGRITY_CLOUD_PROJECT_NUMBER=<Google Cloud project number linked to Play Console>
PLAY_INTEGRITY_SERVICE_ACCOUNT_EMAIL=<service account email>
PLAY_INTEGRITY_SERVICE_ACCOUNT_PRIVATE_KEY=<private key; preserve newlines or use literal \n>
```

Also set this **build-time** variable so the Android client requests a token:

```text
NEXT_PUBLIC_EDUTEST_REQUIRE_ANDROID_EXAM_APP=true
```

Setup steps:

1. Link the Android app in Play Console to a Google Cloud project and enable the Play Integrity API for that project.
2. Create a service account in that linked project and grant the account the Play Integrity permission in Play Console. Store its private key only as a Vercel environment secret; never commit it or put it in the APK.
3. Add `PLAY_INTEGRITY_CLOUD_PROJECT_NUMBER=<number>` to the Gradle user properties (`%USERPROFILE%\.gradle\gradle.properties`) or set it in the shell that runs Gradle. The number is public configuration; the service account key is not.
4. Install the updated Play Integrity dependency with Gradle sync, then build and sign the APK with the same application ID and signing key registered in Play Console.
5. Upload the signed APK/AAB to an internal Play testing track and install it through Google Play before testing the enforced gate. The server requires `PLAY_RECOGNIZED`; a locally sideloaded/debug APK may fail that verdict.
6. Set both Vercel gate flags and the credentials above for the same deployment, redeploy, and test with a Play-installed build. The server flag controls enforcement: while it is `false` or unset, web and APK access keep the current behavior. Do not turn the server flag on until the matching Android build flag is also enabled and credentials are configured, or legitimate APK students will be blocked.

The app requests one Standard Integrity token when opening/reopening the exam room. Answers and timer heartbeats use the exam proof cookie, so they do not generate repeated Play Integrity decodes.

## Shared login rate limit

Login attempts are counted atomically in the `LoginRateLimit` PostgreSQL table, so Vercel instances share the same five-minute window. The key is HMAC-hashed before storage; usernames and IP addresses are not stored in that table. Successful login clears the matching key. Expired counters are periodically removed.

On Vercel, the app uses Vercel's `x-vercel-forwarded-for` system header. Vercel documents that its forwarded IP header is overwritten to prevent client IP spoofing ([request headers](https://vercel.com/docs/headers/request-headers)). On another host, set `TRUSTED_CLIENT_IP_HEADER` only if your reverse proxy overwrites that header with the actual client IP. Without a trusted proxy header, production uses a shared `unknown-ip` bucket per account key; do not trust arbitrary client-supplied forwarding headers.

Apply the additive Prisma schema change (`LoginRateLimit`) to PostgreSQL with `npx prisma db push` before deploying the new login handler. If production cannot reach the shared rate-limit storage, login fails closed with a temporary-unavailable response instead of silently dropping back to per-instance memory. The local development server alone can fall back to its in-memory counter while this table is not yet available.
