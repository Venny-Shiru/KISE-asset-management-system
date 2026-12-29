# Temporary Railway preview

This project needs three services: the Next.js web app, the PHP API, and MySQL. Use a separate preview database; do not import the local or production KISE records into a public hosting account.

The app is pinned to Next.js 16.5.3, which includes the December 2026 security fixes. Keep that patched dependency in the branch you deploy.

## Deploy the services

1. Commit and push the changes you want people to see to a GitHub branch. Never commit `.env.local`, passwords, or service secrets.
2. Create a Railway project from that repository.
3. Configure the web service to build with the repository-root `Dockerfile`.
4. Add a second service from the same repository with its root directory set to `backend-php` and its Dockerfile set to `Dockerfile`.
5. Add Railway's MySQL service template. Keep its persistent volume enabled.
6. Generate an HTTPS domain for the PHP service and the web service. The PHP domain is needed by the web app's server-side API client.

Railway's free plan currently includes $5 of monthly usage credits; idle services can sleep and take longer to respond on the next request. Check the [current pricing](https://railway.com/pricing) before deploying.

## Configure service variables

Set these variables on the **PHP service**:

| Variable | Value |
| --- | --- |
| `KISE_DB_HOST` | MySQL service's private host |
| `KISE_DB_PORT` | MySQL service's private port |
| `KISE_DB_NAME` | Preview database name |
| `KISE_DB_USER` | Preview database user |
| `KISE_DB_PASSWORD` | Preview database password |
| `KISE_AUTH_SERVICE_SECRET` | A randomly generated secret of at least 32 characters |

Set these variables on the **Next.js service**:

| Variable | Value |
| --- | --- |
| `KISE_PHP_AUTH_API_URL` | `https://<php-service-domain>/auth` |
| `KISE_AUTH_SERVICE_SECRET` | The same secret configured on the PHP service |

Use Railway's service-variable references for the MySQL values rather than copying credentials into source files. Enter secrets only in Railway's variable dashboard, never in chat or committed files. The PHP API URL must use HTTPS; the app rejects non-HTTPS remote API URLs.

## Initialize the preview database

1. Create a new, empty MySQL database for this preview.
2. Apply `backend-php/database/schema.sql` to that database. This creates the tables but does not copy the existing asset records.
3. Create a preview-only account with `php /var/www/bin/create-user.php` in an interactive shell for the PHP service. Use a unique password and share it only with invited reviewers.
4. Deploy the services again after setting the variables.

The preview database is separate and disposable. Do not expose real client, staff, serial-number, or asset-location data. A preview admin can change preview records, so do not reuse production credentials.

## Local checks

The Next.js container build runs TypeScript validation and a production build. Docker is not installed in the current development environment, so the container images cannot be built locally here.
