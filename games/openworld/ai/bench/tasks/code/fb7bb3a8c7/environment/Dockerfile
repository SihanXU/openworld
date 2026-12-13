FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 594650c51caf31375819cc6029e559cb48fc4e66 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
