FROM node:26.13.1-bookworm-slim

ENV NODE_ENV=production
WORKDIR /app

COPY package.json ./
RUN npm install --omit=dev

COPY src ./src
COPY public ./public
COPY views ./views

RUN mkdir -p /data/renders && chown -R node:node /app /data/renders
USER node

EXPOSE 3000
CMD ["npm", "start"]
