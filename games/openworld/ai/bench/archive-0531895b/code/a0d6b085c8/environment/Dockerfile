FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 132a0a150aee6b1f2e20c078c3936273000486f3 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
