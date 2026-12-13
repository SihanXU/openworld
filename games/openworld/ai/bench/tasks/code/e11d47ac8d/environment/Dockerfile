FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout f0fbb8167cb084035237baae1974495c4adc1e57 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
