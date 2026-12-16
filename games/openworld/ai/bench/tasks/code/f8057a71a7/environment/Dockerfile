FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 9697540dcf2358ab852bce34d8a149eedae90ed6 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
