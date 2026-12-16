FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 7be89613aad9d904b0ade1cc1f10266f1d85b082 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
