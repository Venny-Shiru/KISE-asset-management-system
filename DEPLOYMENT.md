# Render preview deployment

This Blueprint deploys the Next.js app, PHP API, and a private MySQL 8.4 service in Frankfurt. The web and API services use Render's free plan; they can sleep while idle. MySQL uses a paid Starter service and a 10 GB persistent disk. Check [Render pricing](https://render.com/pricing) before deploying.

The database is initialized from `backend-php/database/schema.sql` only when its data directory is empty. This is a new preview database; do not import local or production KISE records.

## Deploy

1. Push the branch containing `render.yaml` to GitHub.
2. In Render, choose **New > Blueprint**, connect `Venny-Shiru/KISE-asset-management-system`, and select the branch to deploy.
3. When prompted for `KISE_PHP_AUTH_API_URL`, enter `https://kise-assets-api.onrender.com/auth`. After deployment, verify the API service's actual public URL and update this variable if Render assigned a different domain.
4. Review the three services and the persistent disk before confirming. The MySQL service is private and is not exposed to the public internet.
5. The Blueprint generates one shared `KISE_AUTH_SERVICE_SECRET` for both app services and generates the MySQL credentials. Do not copy secrets into source files or chat.
6. Open the API service's Shell and run `php /var/www/bin/create-user.php` to create a preview-only account. Use a unique password and share it only with invited reviewers.

The free web services may take time to wake after inactivity, and PHP sessions may be cleared on restarts, requiring users to sign in again. Because MySQL is self-hosted, arrange regular database-aware backups such as `mysqldump`; do not rely on disk snapshots alone for database recovery.

## Local checks

The Next.js container build runs TypeScript validation and a production build. Docker is not installed in the current development environment, so container images cannot be built locally here.
