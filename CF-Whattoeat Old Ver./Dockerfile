FROM node:20-alpine
RUN apk add --no-cache python3 py3-setuptools make g++

WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .

RUN mkdir -p /app/data

ENV PORT=3000

EXPOSE 3000
CMD ["npm", "start"]