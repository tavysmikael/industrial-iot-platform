FROM nodered/node-red:5.0.12-24@sha256:00fffe22270e5d7428240f1ba249dcb5ef7559e2744ffe0878d6d5eb94d032c8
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
