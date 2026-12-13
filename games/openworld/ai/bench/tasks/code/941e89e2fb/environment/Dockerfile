FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 43cb467eafaa350917fa077098ac6201281087c2 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
