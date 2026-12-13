FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout ab25a8f0ce03c5b0d18a1ce09192c686d65665ba && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
