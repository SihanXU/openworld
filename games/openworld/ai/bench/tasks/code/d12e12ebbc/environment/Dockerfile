FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout cb76b4b4c2e42f6bec6cfdec0046eec19a3d00ca && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
