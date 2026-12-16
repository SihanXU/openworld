FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 6606007e70ccee475750c49b22225ae9213b049b && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
