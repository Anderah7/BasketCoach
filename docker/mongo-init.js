// Runs only when the MongoDB data volume is empty. No application documents.
const target = db.getSiblingDB(process.env.MONGODB_DB_NAME);
target.createUser({
    user: process.env.MONGO_APP_USER,
    pwd: process.env.MONGO_APP_PASSWORD,
    roles: [{ role: 'readWrite', db: process.env.MONGODB_DB_NAME }]
});
