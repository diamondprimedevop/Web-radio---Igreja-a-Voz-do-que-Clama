FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json ./
RUN npm install
COPY . .
ARG WHATSAPP
ENV NEXT_PUBLIC_WHATSAPP=$WHATSAPP
RUN npm run build
CMD ["npm", "start"]
