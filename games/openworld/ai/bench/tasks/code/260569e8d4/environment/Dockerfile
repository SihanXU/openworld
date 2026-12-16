FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout e484319d047a47f63be8ae33cecf6584824c3c20 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
