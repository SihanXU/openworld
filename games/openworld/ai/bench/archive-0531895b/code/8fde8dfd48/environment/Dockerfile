FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 94ec1d46351322e66f58aebe28f9764b42ca3764 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
