FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout d3c98ce8701846864f2b8ddb19292ad480346e28 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
