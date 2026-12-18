FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 92945e8dbec89fc749329191d1c4bb3b51a2380a && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
