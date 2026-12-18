FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout a8477f10d6b73c015f20e60df89bece1bae7e8e2 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
