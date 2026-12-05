const bcrypt = require("bcryptjs");
module.exports = {
  uiPort: 1880,
  flowFile: "/opt/iiot/node-red/flows.json",
  flowFilePretty: true,
  credentialSecret: process.env.NODE_RED_CREDENTIAL_SECRET,
  adminAuth: {
    type: "credentials",
    users: [
      {
        username: "admin",
        password: bcrypt.hashSync(process.env.NODE_RED_ADMIN_PASSWORD, 12),
        permissions: "read",
      },
    ],
  },
  editorTheme: { projects: { enabled: false } },
  externalModules: {
    palette: { allowInstall: false, allowUpload: false },
    modules: { allowInstall: false },
  },
  logging: { console: { level: "warn", metrics: false, audit: false } },
  diagnostics: { enabled: false },
  runtimeState: { enabled: false },
};
