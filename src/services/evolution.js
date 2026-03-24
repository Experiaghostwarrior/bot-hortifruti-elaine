var axios = require('axios');

function getHeaders() {
    return {
        'apikey': process.env.EVOLUTION_GLOBAL_APIKEY,
        'Content-Type': 'application/json'
    };
}

function getBaseUrl() {
    var baseUrl = process.env.EVOLUTION_API_URL ? process.env.EVOLUTION_API_URL.trim() : '';
    if (baseUrl && !baseUrl.startsWith('http')) {
        baseUrl = 'https://' + baseUrl;
    }
    return baseUrl.replace(/\/+$/, '');
}

function getInstanceName() {
    return process.env.INSTANCE_NAME ? process.env.INSTANCE_NAME.trim() : 'hortifruti-elaine';
}

/**
 * Envia mensagem de texto via Evolution API
 */
async function sendMessage(to, text) {
    var url = getBaseUrl() + '/message/sendText/' + getInstanceName();
    var cleanNumber = to.split('@')[0];

    try {
        await axios.post(url, {
            number: cleanNumber,
            text: text,
            options: {
                delay: 1000,
                presence: "composing"
            }
        }, { headers: getHeaders() });
        console.log('[WhatsApp Out] Texto enviado para ' + cleanNumber);
    } catch (error) {
        console.error('[Evolution] Erro texto para ' + to + ': ' + error.message);
    }
}

/**
 * Envia imagem com legenda via Evolution API
 */
async function sendImage(to, imageUrl, caption) {
    caption = caption || '';
    var url = getBaseUrl() + '/message/sendMedia/' + getInstanceName();
    var cleanNumber = to.split('@')[0];

    try {
        await axios.post(url, {
            number: cleanNumber,
            mediatype: 'image',
            media: imageUrl,
            caption: caption,
            options: {
                delay: 1000,
                presence: "composing"
            }
        }, { headers: getHeaders() });
        console.log('[WhatsApp Out] Imagem enviada para ' + cleanNumber);
    } catch (error) {
        console.error('[Evolution] Erro imagem para ' + to + ': ' + error.message);
    }
}

module.exports = { sendMessage: sendMessage, sendImage: sendImage };
