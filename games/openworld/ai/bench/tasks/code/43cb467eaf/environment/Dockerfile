FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout e21f2b879bb0e9c91895f480fd809e3684a2d4e5 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
