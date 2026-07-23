FROM node:24-bookworm-slim AS client-build

WORKDIR /app/client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
ARG VITE_API_URL=
ENV VITE_API_URL=${VITE_API_URL}
RUN npm run build

FROM node:24-bookworm-slim AS server-build

WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev
COPY server/prisma ./prisma
COPY server/prisma.config.ts ./
COPY server/src ./src
COPY server/scripts ./scripts
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build npm run db:generate

FROM node:24-bookworm-slim AS runtime

ENV NODE_ENV=production
WORKDIR /app/server

COPY --from=server-build --chown=node:node /app/server ./
COPY --from=client-build --chown=node:node /app/client/dist /app/client/dist

USER node
EXPOSE 5001

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||5001)+'/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"

CMD ["npm", "run", "start:production"]
