FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 60caa6c7bf6f1bbad90b61754df34288ae9966f7 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
