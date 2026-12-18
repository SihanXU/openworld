FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout f7cd7d3ef743c9f04bcb810218fd935a7cfc1809 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
