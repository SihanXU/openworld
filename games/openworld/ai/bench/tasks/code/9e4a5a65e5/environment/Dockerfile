FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 0e39e639429ae3c39986f229ff71f82e3c3abe28 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
