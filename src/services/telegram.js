var TelegramBot = require('node-telegram-bot-api');
var Groq = require('groq-sdk');
var fs = require('fs');
var os = require('os');
var partnerModule = require('../prompts/partner');
var envModule = require('../config/env');
var memory = require('../utils/memory');
var broadcastModule = require('./broadcast');

var config = envModule.loadEnv();

// Guard: se o token nao existir, nao crashar o servidor
if (!config.telegramToken) {
    console.warn('TELEGRAM_BOT_TOKEN nao definido. Socio Digital (Telegram) DESATIVADO.');
    module.exports = null;
    return;
}

var groq = new Groq({ apiKey: config.groqApiKey });
var bot = new TelegramBot(config.telegramToken, { polling: true });

var partnerPrompt = partnerModule.generatePartnerPrompt();
var greeting = partnerModule.generateGreeting();

async function processMessage(chatId, text, isAudio) {
    memory.getOrCreate(chatId, partnerPrompt);

    if (isAudio) {
        text = '(Transcricao de audio): ' + text;
    }

    memory.addMessage(chatId, 'user', text);

    try {
        var chatCompletion = await groq.chat.completions.create({
            messages: memory.getMessages(chatId),
            model: config.llm.model,
            temperature: config.llm.partner.temperature,
            max_tokens: config.llm.partner.maxTokens,
        });

        var resposta = chatCompletion.choices[0].message.content;
        memory.addMessage(chatId, 'assistant', resposta);
        bot.sendMessage(chatId, resposta);
    } catch (error) {
        console.error('[Groq Partner] Erro: ' + (error.message || error));
        bot.sendMessage(chatId, 'Elaine, meu raciocinio caiu. Pode mandar de novo?');
    }
}

// Comando /start
bot.on('message', async function(msg) {
    if (msg.voice || msg.audio) return;

    var chatId = msg.chat.id;
    var text = msg.text || '';

    if (text === '/start') {
        memory.reset(chatId, partnerPrompt);
        return bot.sendMessage(chatId, greeting);
    }

    // Comando /promo - dispara broadcast manual
    if (text === '/promo') {
        bot.sendMessage(chatId, 'Disparando broadcast de promocoes agora...');
        await broadcastModule.dispatchBroadcast('morning');
        return bot.sendMessage(chatId, 'Broadcast enviado!');
    }

    if (!text) return;
    console.log('[Telegram IN] ' + (msg.chat.first_name || 'User') + ': ' + text);
    await processMessage(chatId, text, false);
});

// Tratamento de Audio (Whisper)
bot.on('voice', async function(msg) {
    var chatId = msg.chat.id;
    console.log('[Telegram AUDIO] Processando audio...');

    var loadingMsg = await bot.sendMessage(chatId, 'Ouvindo seu audio...', { parse_mode: 'Markdown' });

    try {
        var filePath = await bot.downloadFile(msg.voice.file_id, os.tmpdir());
        var newFilePath = filePath + '.ogg';
        fs.renameSync(filePath, newFilePath);

        var transcription = await groq.audio.transcriptions.create({
            file: fs.createReadStream(newFilePath),
            model: 'whisper-large-v3-turbo',
            language: 'pt',
            response_format: 'json',
        });

        if (fs.existsSync(newFilePath)) fs.unlinkSync(newFilePath);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

        var textoTranscrito = transcription.text;
        console.log('[Transcreveu]: ' + textoTranscrito);

        bot.deleteMessage(chatId, loadingMsg.message_id).catch(function() {});
        bot.sendMessage(chatId, 'Entendi: "' + textoTranscrito + '"');

        await processMessage(chatId, textoTranscrito, true);
    } catch (err) {
        console.error('[Whisper] Erro: ' + (err.message || err));
        bot.deleteMessage(chatId, loadingMsg.message_id).catch(function() {});
        bot.sendMessage(chatId, 'Elaine, nao consegui ouvir o audio. Tenta escrever!');
    }
});

// Tratamento de erros de polling
bot.on('polling_error', function(error) {
    if (error.code === 'ETELEGRAM' && error.message.includes('409')) {
        console.warn('[Telegram] Conflito de polling (redeploy). Ignorando...');
    } else {
        console.error('[Telegram] Erro de polling: ' + error.message);
    }
});

process.on('SIGTERM', function() {
    console.log('[Telegram] SIGTERM. Parando polling...');
    bot.stopPolling();
});

console.log('Socio Digital (Telegram) inicializado!');

module.exports = bot;
