# Cloudflare setup and deployment gates

## Preview storefront deployment

The repository includes a GitHub Actions workflow at `.github/workflows/deploy-preview.yml`. It builds and tests the storefront, creates the Cloudflare Pages project `glamy` if it is missing, and deploys the `develop` preview branch.

Before running it:

1. In Cloudflare, create an API token with the minimum required account permission **Cloudflare Pages: Edit**.
2. In GitHub, open **Settings → Secrets and variables → Actions → New repository secret**.
3. Save the token as `CLOUDFLARE_API_TOKEN`. Do not commit or paste the token into source files or chat.
4. Open **Actions → Deploy Cloudflare Preview → Run workflow**.

The account ID supplied for this project is already configured in the workflow.

## API and data resources

The Worker and database are not deployed by the Pages-only preview workflow yet. Before deploying the API, create separate preview and production resources:

- D1 databases: `glamy-preview` and `glamy-production`
- R2 buckets: `glamy-preview-media` and `glamy-production-media`

Replace the two D1 `database_id` placeholders in `wrangler.toml` with the actual IDs returned by Cloudflare. Then apply migrations to preview first and deploy the Worker. Keep production resource IDs and secrets separate.

For automated provisioning and Worker deployment, extend the token with **Workers Scripts: Edit**, **D1: Edit**, and **R2 Storage: Edit**. Add DNS permissions only when configuring the custom domain.

## Production launch gates

Do not enable live payments, vendor withdrawals or production order processing until the merchant-of-record, KYC, commission/settlement, payment-provider, courier/COD and returns policies in the implementation plan are approved. Provider credentials must be stored as Worker secrets.
