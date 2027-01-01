FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout a2147f45557d3ac36fd3d67187cc1c8ed9e22636 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
