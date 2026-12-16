FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 9718051719d6686deae74586c4f8490d1eeb95d0 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
