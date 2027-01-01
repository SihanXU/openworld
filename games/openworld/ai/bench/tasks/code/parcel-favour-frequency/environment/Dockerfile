FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 7efe556fdae0c24b692d296992560f248eb45e2f && rm -rf .git games/openworld/ai/tasks games/openworld/tools/tasks packages/tools/tasks games/openworld/ai/bench/tasks && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
