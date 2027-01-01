FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 85becc044316c619cc17589126a1d0c1c700ecbf && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
