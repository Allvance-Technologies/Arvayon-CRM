FROM php:8.2-cli

WORKDIR /var/www/html

RUN apt-get update \
  && apt-get install -y --no-install-recommends git unzip libzip-dev libpng-dev libonig-dev libxml2-dev libpq-dev \
  && docker-php-ext-install pdo_pgsql pdo_mysql mbstring zip exif pcntl bcmath \
  && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

COPY composer.json composer.lock ./
RUN composer install --no-dev --no-interaction --no-progress --optimize-autoloader

COPY . .

EXPOSE 8000

# Cache config/routes and run migrations at container start so runtime env
# (APP_KEY, DB_PASSWORD, APP_URL) is honoured.
CMD php artisan config:cache; php artisan route:cache || true; php artisan migrate --force; php artisan serve --host=0.0.0.0 --port=${PORT:-8000}
