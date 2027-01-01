FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 6338bdca6e2d45c99e22d2df740ab78ff4127b73 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
