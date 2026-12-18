FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout e85e4fcdaffa7991efa39b2ae25568160846d078 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
