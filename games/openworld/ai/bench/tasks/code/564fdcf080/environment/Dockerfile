FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout fe1d7e832943e4d5831f98e9daa2cad288317fe8 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
