FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout fda5d35b8fbc1da678cee8db17c324dca28ba3da && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
