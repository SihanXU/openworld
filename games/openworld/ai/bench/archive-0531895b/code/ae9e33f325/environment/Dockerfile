FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 70acf48adceb4de63a10a3713b52ad6b95e569f4 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
