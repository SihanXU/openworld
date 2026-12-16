FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 990d0ef556659460cd7a88b0e248a083a7b46ede && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
