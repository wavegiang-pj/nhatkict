FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY . .
ENV DATA_FILE=/data/data.json PORT=3000
VOLUME /data
EXPOSE 3000
CMD ["node", "server.js"]
