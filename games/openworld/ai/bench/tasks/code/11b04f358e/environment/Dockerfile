FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 1a1e5406591683e42b9d3d69742258e4bd921f5f && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
