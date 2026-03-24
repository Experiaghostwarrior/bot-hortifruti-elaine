require('dotenv').config();
var express = require('express');
var cron = require('node-cron');
var envModule = require('./config/env');
var business = require('./config/business.json');
var groqService = require('./services/groq');
var evolution = require('./services/evolution');
var broadcastModule = require('./services/broadcast');
var telegramBot = require('./services/telegram');

var config = envModule.loadEnv();
var app = express();
app.use(express.json());

// ===== FILTRO A+C: WhatsApp Hibrido =====

/**
 * Filtro A: Ignora contatos pessoais (IGNORED_CONTACTS).
 */
function isIgnoredContact(remoteJid) {
    var number = remoteJid.split('@')[0];
    return config.ignoredContacts.some(function(ignored) {
        return number.includes(ignored);
    });
}

/**
 * Filtro C: So responde em horario comercial.
 */
function isBusinessHours() {
    var now = new Date();
    // Ajusta para fuso de Brasilia (UTC-3)
    var brasiliaOffset = -3;
    var utc = now.getTime() + now.getTimezoneOffset() * 60000;
    var brasilia = new Date(utc + brasiliaOffset * 3600000);

    var hour = brasilia.getHours();
    var day = brasilia.getDay(); // 0=Dom, 1=Seg, ..., 6=Sab

    var bh = business.businessHours || { start: 7, end: 19, days: [1,2,3,4,5,6] };
    return bh.days.indexOf(day) !== -1 && hour >= bh.start && hour < bh.end;
}

// ===== ROTAS =====

// Health check
app.get('/health', function(req, res) {
    res.json({
        status: 'ok',
        business: business.name,
        uptime: Math.floor(process.uptime()),
        telegram: !!telegramBot,
        broadcastContacts: config.broadcastContacts.length,
        isBusinessHours: isBusinessHours(),
    });
});

// API para disparo manual de broadcast
app.post('/api/broadcast', async function(req, res) {
    var period = req.body.period || 'morning';
    await broadcastModule.dispatchBroadcast(period);
    res.json({ status: 'ok', period: period });
});

// Webhook da Evolution API
app.post('/webhook', async function(req, res) {
    try {
        var body = req.body;

        // Seguranca opcional
        if (config.webhookSecret) {
            var incomingToken = req.headers['x-webhook-secret'] || req.query.secret;
            if (incomingToken !== config.webhookSecret) {
                return res.status(401).send('Nao autorizado');
            }
        }

        if (body.event === 'messages.upsert') {
            var msg = body.data;
            var remoteJid = msg.key.remoteJid;

            // Ignora mensagens enviadas por nos mesmos
            if (msg.key.fromMe) {
                return res.status(200).send('OK');
            }

            // Ignora grupos
            if (remoteJid.indexOf('@g.us') !== -1) {
                return res.status(200).send('OK');
            }

            // FILTRO A: Contato pessoal?
            if (isIgnoredContact(remoteJid)) {
                console.log('[Filtro A] Ignorando contato pessoal: ' + remoteJid);
                return res.status(200).send('OK');
            }

            // FILTRO C: Fora do horario comercial?
            var isDevAdmin = remoteJid.includes('11967239791');
            if (!isBusinessHours() && !isDevAdmin) {
                console.log('[Filtro C] Fora do horario comercial. Ignorando: ' + remoteJid);
                return res.status(200).send('OK');
            }

            // Extrai texto da mensagem
            var messageData = msg.message;
            var userText = '';

            if (messageData.conversation) {
                userText = messageData.conversation;
            } else if (messageData.extendedTextMessage) {
                userText = messageData.extendedTextMessage.text;
            } else if (messageData.audioMessage) {
                userText = '[Audio recebido - transcricao em desenvolvimento]';
            }

            if (userText) {
                console.log('[WhatsApp In] ' + remoteJid + ': ' + userText);
                var botResponse = await groqService.handleIncomingMessage(userText, remoteJid);
                await evolution.sendMessage(remoteJid, botResponse);
            }
        }
        res.status(200).send('OK');
    } catch (error) {
        console.error('[Webhook] Erro: ' + (error.message || error));
        res.status(500).send('Erro Interno');
    }
});

// Cron: notificacao de fechamento via Telegram
cron.schedule('45 19 * * 1-6', async function() {
    console.log('[CRON] Rotina de fechamento...');
    var ownerId = config.telegramOwnerId;
    if (ownerId && telegramBot) {
        telegramBot.sendMessage(ownerId, 'Elaine, fechamento! Como foi o movimento hoje? Faltou alguma coisa no estoque?').catch(function(err) {
            console.error('[CRON] Falha Telegram: ' + err.message);
        });
    }
}, { timezone: 'America/Sao_Paulo' });

// Inicializa broadcast automatico
broadcastModule.initBroadcastCrons();

app.listen(config.port, function() {
    console.log(business.name + ' Bot rodando na porta ' + config.port);
    console.log('   Atendente WhatsApp: ativo (Filtro A+C)');
    console.log('   Socio Digital Telegram: ' + (telegramBot ? 'ativo' : 'desativado'));
    console.log('   Broadcast: ' + config.broadcastContacts.length + ' contatos programados');
    console.log('   Contatos ignorados: ' + config.ignoredContacts.length);
    console.log('   Health: /health');
});
