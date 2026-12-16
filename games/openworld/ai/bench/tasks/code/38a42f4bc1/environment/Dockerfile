FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout fc7319194a5852d132ff5a34a57bc0a3981a5bae && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
