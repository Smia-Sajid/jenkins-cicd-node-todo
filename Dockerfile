# Node 20 LTS. The notes in the PDF used node:12.2.0-alpine, but Node 12
# reached end of life in April 2022 and has known security issues, so this
# project uses the current LTS instead. The app has no npm dependencies, so
# `npm install` here only creates package-lock.json.
FROM node:20-alpine

WORKDIR /app

COPY package.json ./
RUN npm install

COPY . .

EXPOSE 8000

CMD ["node", "app.js"]
