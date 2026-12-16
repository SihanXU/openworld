FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout c727678f159d912e7e17045f72c6b2895a2166b4 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
