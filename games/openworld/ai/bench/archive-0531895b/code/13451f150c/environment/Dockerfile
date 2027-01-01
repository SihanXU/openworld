FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 1346bfdcd0c512a0606fa23aeef13239892bb894 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
