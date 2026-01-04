# syntax = docker/dockerfile:1

# Base image
ARG RUBY_VERSION=3.0.2
FROM ruby:$RUBY_VERSION-slim as base

WORKDIR /app

# Install base packages
RUN apt-get update -qq && \
    apt-get install --no-install-recommends -y \
    curl \
    libjemalloc2 \
    libsqlite3-0 \
    && rm -rf /var/lib/apt/lists /var/cache/apt/archives

# Set environment
ENV RAILS_ENV="production" \
    BUNDLE_DEPLOYMENT="1" \
    BUNDLE_PATH="/usr/local/bundle" \
    BUNDLE_WITHOUT="development:test"

# Build stage for gems
FROM base as build

RUN apt-get update -qq && \
    apt-get install --no-install-recommends -y \
    build-essential \
    git \
    libsqlite3-dev \
    pkg-config \
    && rm -rf /var/lib/apt/lists /var/cache/apt/archives

# Install gems
COPY Gemfile Gemfile.lock ./
RUN bundle install && \
    rm -rf ~/.bundle/ "${BUNDLE_PATH}"/ruby/*/cache "${BUNDLE_PATH}"/ruby/*/bundler/gems/*/.git

# Build frontend
FROM node:18-slim as frontend

WORKDIR /app/client

COPY client/package*.json ./
RUN npm ci

COPY client/ ./
RUN npm run build

# Final stage
FROM base

# Copy built gems
COPY --from=build /usr/local/bundle /usr/local/bundle

# Copy application code
COPY . .

# Copy built frontend from frontend stage
COPY --from=frontend /app/public /app/public

# Create necessary directories
RUN mkdir -p db log tmp/pids tmp/cache tmp/sockets /data && \
    chmod -R 777 db log tmp /data

# Precompile assets (if any Rails assets exist)
RUN bundle exec rake assets:precompile || true

# Copy entrypoint script
COPY docker-entrypoint.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# Expose port
EXPOSE 3000

# Start server with entrypoint script
CMD ["/usr/local/bin/docker-entrypoint.sh"]
