FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 2800a857e17df71cb3c3161d8db6e6afaff5faee && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
