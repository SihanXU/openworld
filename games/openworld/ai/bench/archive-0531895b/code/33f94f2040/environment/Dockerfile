FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 7927c670afbf9239adc9003ac8fd67dadbc3eba1 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
