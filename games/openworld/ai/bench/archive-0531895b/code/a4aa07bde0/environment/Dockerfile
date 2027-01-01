FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 940519405df8d9ebfc8dd4fc6c970eaa86fb2a50 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
