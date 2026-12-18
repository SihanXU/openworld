FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 071bd3f6bcdf160818d3ada0b0497dbb4a0312b2 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
