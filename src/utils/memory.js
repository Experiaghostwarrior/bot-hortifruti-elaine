/**
 * Memoria de conversa centralizada com sliding window.
 */

var stores = {};

function getOrCreate(userId, systemPrompt) {
    if (!stores[userId]) {
        stores[userId] = [{ role: 'system', content: systemPrompt }];
    }
    return stores[userId];
}

function addMessage(userId, role, content) {
    if (!stores[userId]) return;
    stores[userId].push({ role: role, content: content });

    // Sliding window: mantem system prompt + ultimas 10 mensagens
    if (stores[userId].length > 11) {
        var sys = stores[userId][0];
        stores[userId] = [sys].concat(stores[userId].slice(-10));
    }
}

function reset(userId, systemPrompt) {
    stores[userId] = [{ role: 'system', content: systemPrompt }];
}

function getMessages(userId) {
    return stores[userId] || [];
}

module.exports = { getOrCreate: getOrCreate, addMessage: addMessage, reset: reset, getMessages: getMessages };
