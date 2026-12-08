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


## GLAMY custom domain: glamy.makeup

The intended production hostname is `https://glamy.makeup` (apex domain). The `www.glamy.makeup` hostname should be added separately and redirected to the apex after the apex is active.

### Cloudflare zone and Pages binding

1. In the Cloudflare account that owns Pages project `glamy`, onboard `glamy.makeup` as a zone using the full DNS setup.
2. Cloudflare will assign two authoritative nameservers. Copy the exact nameserver hostnames from the zone's Overview page; do not guess them.
3. In **Workers & Pages → glamy → Custom domains**, choose **Set up a custom domain**, enter `glamy.makeup`, and activate it. Cloudflare Pages requires the apex domain to be a zone on the same account as the Pages project.
4. Confirm Cloudflare creates the Pages DNS record and that the custom-domain status becomes Active.

### Namecheap registrar update

1. Sign in to Namecheap and open **Domain List → Manage** next to `glamy.makeup`.
2. Under **Nameservers**, choose **Custom DNS**.
3. Paste the two exact Cloudflare nameservers from the Cloudflare zone Overview and save with the checkmark.
4. Return to Cloudflare and wait for nameserver verification and certificate issuance.

Changing nameservers changes the authoritative DNS provider. Before switching, preserve any existing MX, SPF, DKIM, DMARC, verification and other required records by recreating them in Cloudflare DNS. Do not replace nameservers if the domain is not in your Namecheap account or if you have not confirmed the current mail/DNS records.

Namecheap documents the registrar-side procedure here: https://www.namecheap.com/support/knowledgebase/article.aspx/9607/2210/how-to-set-up-dns-records-for-your-domain-in-a-cloudflare-account/

Cloudflare's apex Pages domain requirements are documented here: https://developers.cloudflare.com/pages/configuration/custom-domains/

### Current external prerequisites

This repository change sets the canonical site URL only. It does not prove that the domain is registered, that the Cloudflare zone exists, that Namecheap nameservers have been changed, or that Pages has activated the custom domain. Those steps require the account owners' dashboards and the actual Cloudflare-assigned nameservers.
