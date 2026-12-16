FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 4d916378c378654a67bbca58f2270510b800e0e5 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
