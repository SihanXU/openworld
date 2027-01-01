FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 4db61d308574cc2f5cbbe4f8783b4013ef3bf873 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
