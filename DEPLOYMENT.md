# Free backend preview deployment

This project can run its PHP API on Render's free Docker web service and use a free MySQL-compatible TiDB Cloud Starter database. The free Render service sleeps after inactivity and has ephemeral local storage; PHP file-backed sign-in sessions can be lost when the service restarts. This setup is for a preview, not production availability.

Use a new, empty preview database. Do not copy real KISE records or reuse production credentials on free public hosting.

## 1. Create the preview database

1. Create a TiDB Cloud Starter cluster with MySQL compatibility.
2. Create a database for the preview and apply `backend-php/database/schema.sql`.
3. Copy the cluster's standard connection details: host, port, database name, username, and password. TiDB Starter requires TLS.
4. Keep the database credentials private; enter them only in Render's environment-variable form.

## 2. Deploy the PHP API to Render

1. Commit and push the desired branch to GitHub. Never commit `.env.local`, passwords, or service secrets.
2. In Render, create a **Blueprint** from the repository and select its `render.yaml`.
3. Enter the TiDB connection details when prompted for `KISE_DB_HOST`, `KISE_DB_PORT`, `KISE_DB_NAME`, `KISE_DB_USER`, and `KISE_DB_PASSWORD`.
4. Render generates `KISE_AUTH_SERVICE_SECRET`. Keep it private.
5. Wait for the `kise-php-api` service to deploy, then copy its HTTPS `onrender.com` URL. The API's auth routes are under `/auth`.

The backend Docker image includes the system CA bundle and verifies TiDB's TLS certificate. The deployment config points `KISE_DB_SSL_CA` at that bundle.

## 3. Configure the web app (if deploying it separately)

Set these variables on the Next.js service:

| Variable | Value |
| --- | --- |
| `KISE_PHP_AUTH_API_URL` | `https://<php-service-domain>/auth` |
| `KISE_AUTH_SERVICE_SECRET` | The same value generated for the PHP service |

Use the platform's secret-variable dashboard, not source files or chat, to share the service secret between services. The PHP API URL must use HTTPS.

## 4. Create a preview account

Open a Render shell for the PHP service and run:

```sh
php /var/www/bin/create-user.php
```

Use a unique password and invite only intended preview users. Never create a public or production admin account on the preview.

## Free-tier limitations

- Render's free web service sleeps after 15 minutes without traffic and may take about a minute to wake.
- The service has no persistent disk. PHP sessions stored on the service can be cleared by restarts or redeployments.
- TiDB Cloud Starter has monthly free quotas and can reject new connections after the quota is exhausted.
- Check the current [Render pricing](https://render.com/pricing) and [TiDB Cloud Starter limits](https://docs.pingcap.com/tidbcloud/serverless-faqs/?plan=starter&compatibility=mysql) before relying on the preview.

## Local checks

The repository-root Next.js container build runs TypeScript validation and a production build. PHP container builds require Docker.
