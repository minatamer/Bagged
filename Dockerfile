FROM node:24.22.3-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8080 BAGGED_CONTAINER=1
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY --chown=node:node tools/serve.mjs tools/runtime-config.mjs tools/
COPY --chown=node:node tools/assistant.mjs tools/assistant-provider.mjs tools/release-inputs.mjs tools/
COPY --chown=node:node tools/public-capture.mjs tools/migration-capture.mjs tools/
COPY --chown=node:node tools/reference-import-discovery.mjs tools/reference-import-renderer.mjs tools/reference-import-vision.mjs tools/reference-inspiration.mjs tools/reference-rebuild.mjs tools/reference-review-sessions.mjs tools/reference-source-snapshot.mjs tools/
COPY --chown=node:node dist/ dist/
USER node
EXPOSE 8080
CMD ["node", "tools/serve.mjs"]
