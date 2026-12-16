FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout f5e2e646aca7fd687c41fe43a4cd620e8dd21d88 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
