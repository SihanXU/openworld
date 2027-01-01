FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 517e457174029e8c33ed68b94915501cddce6dcd && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
