// Operational tools only: never loaded by the application server.
const { MongoClient } = require('@fastify/mongodb').mongodb;
const { createHash } = require('node:crypto');
const fs = require('node:fs/promises');
const { createReadStream } = require('node:fs');
const { join } = require('node:path');
const { loadConfig } = require('./config');

const KNOWN = ['conversations', 'messages', 'notifications'];
const pick = (row, fields) => Object.fromEntries(fields.filter(key => row[key] !== undefined).map(key => [key, row[key]]));

function sanitizeMessage(row, keepMedia) {
    const result = pick(row, ['_id','conversationId','senderId','clientMessageId','type','text','media','createdAt','notificationPending']);
    result.notificationPending = false;
    result.text = row.type === 'TEXT' ? 'Demo message' : 'Demo attachment';
    if (!keepMedia || row.type === 'TEXT') {
        result.type = 'TEXT'; result.media = null;
    } else result.media = pick(row.media, ['storageKey','contentType','sizeBytes','sha256']);
    return result;
}

function sanitizeConversation(row) {
    return pick(row, ['_id','pairKey','participantIds','createdAt','activityAt','notificationSeenAt','messageReadCursor']);
}

function sanitizeNotification(row) {
    const result = pick(row, ['_id','eventId','recipientId','actorId','type','resource','createdAt','readAt']);
    result.resource = pick(row.resource, ['friend_request_id','conversation_id','message_id']);
    return result;
}

function assertCopy() {
    if (process.env.INSTALLATION_KIND !== 'sanitization' || !process.env.COMPOSE_PROJECT_NAME?.startsWith('basketcoach-sanitize-')) {
        throw new Error('Anonymization is restricted to an isolated basketcoach-sanitize-* Compose copy');
    }
}

async function reviewExtraCollections(db, collections, omitEmpty = false) {
    const extra = collections.filter(name => !KNOWN.includes(name));
    if (!extra.length) return;
    if (!omitEmpty) throw new Error('Unexpected MongoDB collections require manual review before demo preparation');
    // Validate every extra collection before removing any; only the isolated copy is modified.
    for (const name of extra) {
        if (await db.collection(name).findOne({}, { projection: { _id: 1 } })) {
            throw new Error('Nonempty unknown MongoDB collection requires manual review before public export');
        }
    }
    for (const name of extra) await db.collection(name).drop();
}

async function validateMedia(db, root) {
    const keys = new Set();
    for await (const row of db.collection('messages').find({ type: { $in: ['IMAGE','VIDEO'] } })) {
        const media = row.media;
        if (!/^[a-f0-9]{32}$/.test(media?.storageKey ?? '')) throw new Error('Invalid internal chat media key');
        const path = join(root, media.storageKey), info = await fs.lstat(path);
        if (!info.isFile() || info.isSymbolicLink() || info.size !== media.sizeBytes) throw new Error('Missing/invalid chat media');
        const hash = createHash('sha256');
        for await (const chunk of createReadStream(path)) hash.update(chunk);
        if (media.sha256 && hash.digest('hex') !== media.sha256) throw new Error('Chat media hash mismatch');
        keys.add(media.storageKey);
    }
    return keys;
}

async function main() {
    const config = loadConfig();
    const client = new MongoClient(config.mongoUri, { serverSelectionTimeoutMS: 5000 });
    try {
        await client.connect();
        const db = client.db(config.mongoDbName);
        const collections = (await db.listCollections({}, { nameOnly: true }).toArray()).map(c => c.name).filter(n => !n.startsWith('system.'));
        const action = process.argv[2];
        if (action === 'empty') {
            if (collections.length) throw new Error('MongoDB is not empty. Refusing to restore over existing collections.');
        } else if (action === 'inspect') {
            const counts = {};
            for (const name of collections) counts[name] = await db.collection(name).countDocuments();
            console.log(JSON.stringify({ database: config.mongoDbName, collections: counts }));
        } else if (action === 'validate-media') {
            await validateMedia(db, config.mediaRoot);
        } else if (action === 'sanitize') {
            assertCopy();
            await reviewExtraCollections(db, collections, process.argv.includes('--omit-empty-extra-collections'));
            const keepMedia = process.argv.includes('--keep-media');
            const excluded = process.argv.filter(arg => arg.startsWith('--exclude=')).map(arg => arg.slice(10));
            if (excluded.some(id => !/^[a-f0-9]{24}$/.test(id))) throw new Error('Invalid excluded conversation ID');
            const { ObjectId } = require('@fastify/mongodb');
            const ids = excluded.map(id => new ObjectId(id));
            const omitChat = process.argv.includes('--omit-chat');
            if (omitChat || ids.length) {
                await db.collection('messages').deleteMany(omitChat ? {} : { conversationId: { $in: ids } });
                await db.collection('conversations').deleteMany(omitChat ? {} : { _id: { $in: ids } });
                await db.collection('notifications').deleteMany(omitChat ? { type: 'NEW_MESSAGE' } : { 'resource.conversation_id': { $in: excluded } });
            }
            for (const [name, transform] of [['conversations',sanitizeConversation],['messages',r => sanitizeMessage(r,keepMedia)],['notifications',sanitizeNotification]]) {
                for await (const row of db.collection(name).find()) await db.collection(name).replaceOne({ _id: row._id }, transform(row));
            }
            const allowed = await validateMedia(db, config.mediaRoot);
            await fs.mkdir(config.mediaRoot, { recursive: true });
            for (const entry of await fs.readdir(config.mediaRoot, { withFileTypes: true })) {
                if (entry.isFile() && !allowed.has(entry.name)) await fs.unlink(join(config.mediaRoot, entry.name));
            }
            const pending = join(config.mediaRoot,'.pending');
            try {
                for (const entry of await fs.readdir(pending, { withFileTypes: true })) {
                    if (entry.isFile()) await fs.unlink(join(pending, entry.name));
                }
            } catch (error) { if (error.code !== 'ENOENT') throw error; }
        } else throw new Error('Unknown operational command');
    } finally { await client.close(); }
}

module.exports = { sanitizeMessage, sanitizeConversation, sanitizeNotification, assertCopy, reviewExtraCollections };
if (require.main === module) main().catch(error => {
    // Never print a MongoDB URI or credentials on connection errors.
    console.error(error.name === 'Error' ? error.message : `Database operation failed (${error.name})`);
    process.exitCode = 1;
});
