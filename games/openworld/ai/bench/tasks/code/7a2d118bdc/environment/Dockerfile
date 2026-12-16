FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 764897c66c82b3ec3178dec4fe3650c3fb7e7a53 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
