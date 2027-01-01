FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout effdd440d7ee9186bf9f86e88c066491a0a4525b && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
