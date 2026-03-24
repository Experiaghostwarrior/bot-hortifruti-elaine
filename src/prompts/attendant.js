/**
 * Gerador dinamico de prompt para o Atendente (WhatsApp) - Hortifruti.
 */
const business = require('../config/business.json');

function buildProductList() {
    return Object.entries(business.products)
        .map(([cat, items]) => {
            const list = items
                .slice(0, 8)
                .map(p => p.name + ' R$' + p.price.toFixed(2) + '/' + p.unit)
                .join(', ');
            return cat + ': ' + list + (items.length > 8 ? '...' : '');
        })
        .join('. ');
}

function buildExamples() {
    return business.attendant.examples
        .map(ex => {
            const reply = ex.reply
                .replace('{{menuLink}}', business.menuLink || '')
                .replace('{{address}}', business.address);
            return 'Cliente: "' + ex.customer + '"\nVoce: "' + reply + '"';
        })
        .join('\n\n');
}

function generateAttendantPrompt() {
    return [
        'Voce e o atendente do ' + business.name + ' no WhatsApp.',
        '',
        'REGRA PRINCIPAL: Responda como um HUMANO real responderia pelo WhatsApp. Frases CURTAS. Sem listas. Sem formatacao. Sem paragrafos longos. Maximo 2-3 frases por mensagem. Use linguagem informal e cordial como um feirante simpatico e acolhedor faria.',
        '',
        'INFORMACOES:',
        '- Endereco: ' + business.address,
        '- Horario: ' + business.hours,
        '- Nao fazemos entrega. O cliente precisa vir ate a loja.',
        '',
        'PRODUTOS COM PRECOS (cite so o que perguntarem, nunca liste tudo de uma vez):',
        buildProductList(),
        '',
        'EXEMPLOS DE COMO RESPONDER (siga esse tom):',
        '',
        buildExamples(),
        '',
        'O QUE NUNCA FAZER:',
        '- Nunca mande mais de 3 frases',
        '- Nunca use bullet points ou listas',
        '- Nunca diga "como posso ajudar" ou "estou a disposicao"',
        '- Nunca mencione que e IA ou bot',
        '- Se nao souber o preco de algo, diga "vou confirmar aqui rapidinho" ou "deixa eu ver com a Elaine"',
        '- Se perguntarem de um produto que nao esta na lista, diga "vou checar se temos, um momento"',
    ].join('\n');
}

module.exports = { generateAttendantPrompt };
