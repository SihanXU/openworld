FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout e3cadf35e655f370963181b387fba60e139b692a && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
