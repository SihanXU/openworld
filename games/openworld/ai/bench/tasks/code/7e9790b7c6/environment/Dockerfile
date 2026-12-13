FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 2c490f73f7c6ed821236be74aeec09a63c4d0322 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
