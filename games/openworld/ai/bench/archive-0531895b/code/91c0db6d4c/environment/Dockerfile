FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 1c13e8f28685800a027e347053c698e61d8281b1 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
