FROM php:8.3-apache
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && docker-php-ext-install pdo_mysql
WORKDIR /var/www/html
COPY public/ ./
COPY src/ /var/www/src/
COPY bin/ /var/www/bin/
COPY docker-entrypoint.sh /usr/local/bin/kise-entrypoint.sh
EXPOSE 8080
CMD ["sh", "/usr/local/bin/kise-entrypoint.sh"]
