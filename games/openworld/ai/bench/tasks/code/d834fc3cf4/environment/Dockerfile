FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 8a24f8aa3f3d627a5a92712cf331c57fbc0c2283 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
