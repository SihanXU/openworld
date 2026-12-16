FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout f295aa1bb60f02dd8a2a3f329ff93fd094aa0af0 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
