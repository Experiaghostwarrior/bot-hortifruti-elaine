/**
 * Sistema de Broadcast de Promocoes - Hortifruti da Elaine
 * Envia promocoes automaticamente 3x ao dia via WhatsApp (Evolution API).
 *
 * Horarios:
 *   - 08:00 - Manha
 *   - 12:00 - Almoco
 *   - 17:00 - Tarde
 */
var cron = require('node-cron');
var evolution = require('./evolution');
var envModule = require('../config/env');
var business = require('../config/business.json');

var PROMO_TEMPLATES = {
    morning: {
        greeting: 'Bom dia! Ofertas fresquinhas do Hortifruti da Elaine:',
        emoji: '🍎🥬🍊',
        closing: 'Venha garantir o seu! Estamos abertos ate as 19h',
    },
    lunch: {
        greeting: 'Hora do almoco! Que tal passar no Hortifruti?',
        emoji: '🥑🍌🍅',
        closing: 'Precos que cabem no bolso! Te esperamos',
    },
    afternoon: {
        greeting: 'Boa tarde! Ultimas ofertas do dia no Hortifruti:',
        emoji: '🍇🥕🍋',
        closing: 'Corre que ta acabando! Abertos ate as 19h',
    },
};

/**
 * Gera uma mensagem de promocao selecionando 4 produtos destaque.
 */
function generatePromoMessage(period) {
    var template = PROMO_TEMPLATES[period];
    var allProducts = [];
    var entries = Object.entries(business.products);
    for (var i = 0; i < entries.length; i++) {
        var cat = entries[i][0];
        var items = entries[i][1];
        for (var j = 0; j < items.length; j++) {
            allProducts.push({ name: items[j].name, price: items[j].price, unit: items[j].unit, category: cat });
        }
    }

    // Seleciona 4 produtos aleatorios
    var shuffled = allProducts.sort(function() { return Math.random() - 0.5; });
    var selected = shuffled.slice(0, 4);

    var productLines = selected
        .map(function(p) { return '- ' + p.name + ' R$' + p.price.toFixed(2) + '/' + p.unit; })
        .join('\n');

    return template.greeting + '\n\n' + productLines + '\n\n' + template.closing + ' ' + template.emoji;
}

/**
 * Dispara broadcast para todos os contatos configurados.
 */
async function dispatchBroadcast(period) {
    var config = envModule.loadEnv();
    var contacts = config.broadcastContacts;

    if (contacts.length === 0) {
        console.log('[Broadcast] Nenhum contato configurado. Pulando ' + period + '.');
        return;
    }

    var message = generatePromoMessage(period);
    console.log('[Broadcast ' + period + '] Disparando para ' + contacts.length + ' contatos...');

    for (var i = 0; i < contacts.length; i++) {
        try {
            await evolution.sendMessage(contacts[i], message);
            // Rate limit: 1.5 seg entre mensagens
            await new Promise(function(resolve) { setTimeout(resolve, 1500); });
        } catch (err) {
            console.error('[Broadcast] Falha para ' + contacts[i] + ': ' + err.message);
        }
    }

    console.log('[Broadcast ' + period + '] Concluido!');
}

/**
 * Inicializa os cron jobs de broadcast.
 */
function initBroadcastCrons() {
    // 08:00 - Manha (Seg-Sab)
    cron.schedule('0 8 * * 1-6', function() {
        console.log('[CRON] Broadcast Manha');
        dispatchBroadcast('morning');
    }, { timezone: 'America/Sao_Paulo' });

    // 12:00 - Almoco (Seg-Sab)
    cron.schedule('0 12 * * 1-6', function() {
        console.log('[CRON] Broadcast Almoco');
        dispatchBroadcast('lunch');
    }, { timezone: 'America/Sao_Paulo' });

    // 17:00 - Tarde (Seg-Sab)
    cron.schedule('0 17 * * 1-6', function() {
        console.log('[CRON] Broadcast Tarde');
        dispatchBroadcast('afternoon');
    }, { timezone: 'America/Sao_Paulo' });

    console.log('Broadcast programado: 08h, 12h, 17h (Seg-Sab)');
}

module.exports = { initBroadcastCrons: initBroadcastCrons, dispatchBroadcast: dispatchBroadcast, generatePromoMessage: generatePromoMessage };
