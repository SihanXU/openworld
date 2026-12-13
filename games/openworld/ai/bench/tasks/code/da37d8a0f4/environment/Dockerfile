FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout accb588eb19e4e8eb18ae7bc6b16d86248dcf879 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
