FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 51bfbf43263560f434db2b4a09587db384ca6f3f && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
