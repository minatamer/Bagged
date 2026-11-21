FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8080 BAGGED_CONTAINER=1
COPY --chown=node:node tools/serve.mjs tools/serve.mjs
COPY --chown=node:node dist/ dist/
USER node
EXPOSE 8080
CMD ["node", "tools/serve.mjs"]
