FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 0ce7ff2e1e8b5ebcd9cbf49a1d888e7e96cde9d7 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
