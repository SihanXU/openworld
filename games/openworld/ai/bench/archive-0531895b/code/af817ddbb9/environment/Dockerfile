FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 94d990e1a2db30bd5e2550173dbab20cd76045d0 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
