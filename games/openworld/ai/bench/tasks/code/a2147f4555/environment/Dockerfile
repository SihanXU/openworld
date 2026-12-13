FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout b883c4898206464f10585a35d62d0aab8058eee8 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
