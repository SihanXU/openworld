FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 52d4d05752a7bea990fa56f8d7709408e0b6326e && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
