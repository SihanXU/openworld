FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout e989871dde30711fb4f1a4a55b66042f6e59c337 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
