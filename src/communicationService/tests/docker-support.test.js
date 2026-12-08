const { test } = require('node:test');
const assert = require('node:assert/strict');
const { sanitizeMessage, sanitizeConversation, sanitizeNotification, assertCopy, reviewExtraCollections } = require('../docker_support');

test('demo copy retains message identity/relationships, removes private text and optional media', () => {
    const row = { _id:'message', conversationId:'conversation', senderId:7, clientMessageId:'retry-id', type:'IMAGE',
        text:'private caption', media:{storageKey:'key',contentType:'image/png',sizeBytes:12,sha256:'hash',originalName:'private.png'},
        createdAt:new Date(), notificationPending:true, email:'private@example.com' };
    const clean = sanitizeMessage(row,false);
    assert.equal(clean._id,row._id); assert.equal(clean.senderId,7); assert.equal(clean.conversationId,row.conversationId);
    assert.equal(clean.type,'TEXT'); assert.equal(clean.media,null); assert.equal(clean.notificationPending,false);
    assert.equal(clean.email,undefined); assert.notEqual(clean.text,row.text);
    assert.equal(sanitizeMessage(row,true).media.storageKey,'key');
    assert.equal(sanitizeMessage(row,true).media.originalName,undefined);
    assert.equal(row.text,'private caption'); assert.equal(row.type,'IMAGE');
});

test('cached personal data is removed without changing pair IDs or notification resources', () => {
    const conversation = sanitizeConversation({_id:'c',pairKey:'1:2',participantIds:[1,2],createdAt:new Date(),lastMessage:{text:'private'},otherParticipant:{name:'Real name'}});
    assert.deepEqual(conversation.participantIds,[1,2]); assert.equal(conversation.lastMessage,undefined);
    const notification = sanitizeNotification({_id:'n',actorId:1,recipientId:2,type:'NEW_MESSAGE',resource:{message_id:'m',conversation_id:'c',preview:'private'},actor:{name:'Real name'}});
    assert.equal(notification.actorId,1); assert.equal(notification.resource.message_id,'m');
    assert.equal(notification.actor,undefined); assert.equal(notification.resource.preview,undefined);
});

test('regular deployments cannot invoke destructive copy sanitization', () => {
    assert.throws(assertCopy,/isolated/);
});

test('public demo may omit only empty extra copied collections and never discards unknown data', async () => {
    const dropped = [];
    const db = { collection: name => ({ findOne: async () => name === 'private_records' ? { _id: 1 } : null,
        drop: async () => dropped.push(name) }) };
    await assert.rejects(reviewExtraCollections(db,['conversations','typo']),/review/);
    await assert.rejects(reviewExtraCollections(db,['typo','private_records'],true),/Nonempty/);
    assert.deepEqual(dropped,[]);
    await reviewExtraCollections(db,['conversations','typo'],true);
    assert.deepEqual(dropped,['typo']);
});
