var Groq = require('groq-sdk');
var attendantModule = require('../prompts/attendant');
var envModule = require('../config/env');
var memory = require('../utils/memory');

var config = envModule.loadEnv();
var groq = new Groq({ apiKey: config.groqApiKey });
var attendantPrompt = attendantModule.generateAttendantPrompt();

async function handleIncomingMessage(userMessage, userId) {
    memory.getOrCreate(userId, attendantPrompt);
    memory.addMessage(userId, 'user', userMessage);

    try {
        var chatCompletion = await groq.chat.completions.create({
            messages: memory.getMessages(userId),
            model: config.llm.model,
            temperature: config.llm.attendant.temperature,
            max_tokens: config.llm.attendant.maxTokens,
        });

        var resposta = chatCompletion.choices[0].message.content;
        memory.addMessage(userId, 'assistant', resposta);
        return resposta;
    } catch (error) {
        console.error('[Groq Attendant] Erro: ' + (error.message || error));
        return 'Desculpe, estou com uma instabilidade momentanea. Pode repetir?';
    }
}

module.exports = { handleIncomingMessage: handleIncomingMessage };
