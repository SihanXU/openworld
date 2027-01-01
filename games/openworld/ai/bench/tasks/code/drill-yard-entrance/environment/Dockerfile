FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout ca3a19a58e307a8093f23ffb6bcda19a137ecb8c && rm -rf .git games/openworld/ai/tasks games/openworld/tools/tasks packages/tools/tasks games/openworld/ai/bench/tasks && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
