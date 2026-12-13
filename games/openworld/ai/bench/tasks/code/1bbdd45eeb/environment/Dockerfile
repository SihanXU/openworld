FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 894011a70db4ab2fabdef3c440fc989fbabf4c0a && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
