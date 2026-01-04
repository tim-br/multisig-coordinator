#!/bin/bash
set -e

# Run database migrations
echo "Running database migrations..."
bundle exec rake db:migrate

# Seed database if empty
echo "Seeding database..."
bundle exec rake db:seed

# Start the server
echo "Starting server..."
exec bundle exec puma -C config/puma.rb
