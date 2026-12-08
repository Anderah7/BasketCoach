// JSON is valid YAML. Sensitive options live only in this short-lived container.
const fs = require('node:fs');
const options = process.env.MONGO_TOOL_LOCAL === '1'
    ? { uri: process.env.LOCAL_MONGO_URI }
    : { password: process.env.MONGO_PASSWORD };
fs.writeFileSync(process.env.MONGO_TOOL_CONFIG, JSON.stringify(options), { mode: 0o600 });
