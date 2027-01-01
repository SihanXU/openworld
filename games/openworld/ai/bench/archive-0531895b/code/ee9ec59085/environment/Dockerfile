FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 564fdcf0806887586ffac8aee16f9f8fd3e3c084 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
