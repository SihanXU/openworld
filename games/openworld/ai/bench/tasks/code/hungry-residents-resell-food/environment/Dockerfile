FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout e0bd9996500d47614f2efe903093d3872567d1a1 && rm -rf .git games/openworld/ai/tasks games/openworld/tools/tasks packages/tools/tasks games/openworld/ai/bench/tasks && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
