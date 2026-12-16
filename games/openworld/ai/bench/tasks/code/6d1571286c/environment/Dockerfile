FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout ddb021d71a7c9817b3d6376a252f54ae93780dfc && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app
