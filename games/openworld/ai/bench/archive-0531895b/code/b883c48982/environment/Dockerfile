FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 9515bc71b027e3482c82b2001e3fedcc267d840f && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
