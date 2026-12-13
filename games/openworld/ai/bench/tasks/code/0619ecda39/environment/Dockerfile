FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout cf46e55571a2dfae8bfac34f71e25b8eaca9d1e1 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
