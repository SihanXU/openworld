FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 82896239bc9aa7bbdcffe9ea7a504665f1595283 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
