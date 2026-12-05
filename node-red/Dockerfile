FROM nodered/node-red:4.1.0-22@sha256:67379336a26c5da5662415816161c3fe3fb0e75259b8da08712caef2bbdb4645
USER root
COPY node-red/package*.json /opt/iiot/node-red/
WORKDIR /opt/iiot/node-red
RUN npm ci --omit=dev --ignore-scripts && ln -s /opt/iiot/node-red /usr/src/node-red/node_modules/node-red-contrib-industrial-portfolio
COPY contracts /opt/iiot/contracts
COPY config /opt/iiot/config
COPY node-red /opt/iiot/node-red
RUN chown -R node-red:node-red /opt/iiot
USER node-red
WORKDIR /usr/src/node-red
CMD ["--settings", "/opt/iiot/node-red/settings.cjs"]
