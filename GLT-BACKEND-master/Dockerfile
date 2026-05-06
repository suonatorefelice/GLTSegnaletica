FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install -g npm@latest && npm ci --omit=dev
COPY . .
EXPOSE 5001
CMD ["node", "server.js"]
