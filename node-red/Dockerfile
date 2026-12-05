FROM nodered/node-red:5.0.10-24@sha256:3622786c15b6f57f61bf1d0ece59d06a18b742c5c8955f588d189b6bee8dc97d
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
