FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 0e5d616faf9b8efbdefd202b9085557308a05fd0 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
