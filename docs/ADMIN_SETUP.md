# GLAMY administrator access

The dedicated administrator application is available at `/admin`. It uses the same secure session cookie as customer authentication, but the Worker checks `platform_role = 'admin'` on every administrator API request. A customer account cannot open the administrator data API.

## First administrator provisioning

The repository deliberately does not contain an administrator password or a pre-hashed credential. Provision the first administrator only after the Cloudflare Worker and D1 database have been configured.

1. Confirm the preview `/api/health` response reports `"database":"ready"`. The preview workflow applies all migrations, including `0006_admin_username.sql`, before deployment.
2. Generate a new unique, high-entropy bootstrap token (at least 32 characters) and store it only as a preview Worker secret. Do not use a token or password shared in a previous conversation:

   ```sh
   npx wrangler secret put ADMIN_BOOTSTRAP_TOKEN --name glamy-marketplace-preview
   ```

3. Call the one-time endpoint over HTTPS. Supply the username, display name, and a new password of at least 16 characters. Keep the token and password out of shell history, source control, screenshots and chat transcripts.

   ```sh
   curl -X POST "https://glamy-marketplace-preview.egx-intelligence.workers.dev/api/admin/bootstrap" \
     -H "Authorization: Bearer $ADMIN_BOOTSTRAP_TOKEN" \
     -H "Content-Type: application/json" \
     --data-binary @admin-account.json
   ```

   The local `admin-account.json` file should contain `username`, `fullName`, and `password`, with optional `email`. Protect the file and delete it securely after provisioning.

4. The endpoint creates the first administrator only, hashes the password with PBKDF2-HMAC-SHA-256, and returns a secure session. It refuses to create another administrator once one exists.
5. Remove the `ADMIN_BOOTSTRAP_TOKEN` Worker secret after successful provisioning with `npx wrangler secret delete ADMIN_BOOTSTRAP_TOKEN --name glamy-marketplace-preview`. Then open `https://glamy-marketplace-preview.egx-intelligence.workers.dev/admin` and sign in with the administrator username and newly set password.

## Dashboard data integrity

The dashboard intentionally separates fictional presentation metrics from database-backed operational counts. The fictional scenario is labelled **DEMO MODE / NOT LIVE**. Customer, vendor, product, order and appointment counts are returned only by the role-protected Worker endpoint. No demo sales, orders, customers or partner accounts are inserted into the production database.

## Current deployment boundary

Production D1 and Worker resources remain outside this preview workflow. The preview workflow provisions and migrates only its dedicated D1 database. No administrator account is created automatically; it stays unavailable until an operator supplies a fresh bootstrap token and chooses a new password through the HTTPS endpoint above.
