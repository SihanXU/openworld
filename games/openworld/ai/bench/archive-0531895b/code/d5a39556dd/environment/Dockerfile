FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 166b89981f6cde86342f0cb79d9f6ad7415f1c11 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
