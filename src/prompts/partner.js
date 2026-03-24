/**
 * Gerador de prompt para o Socio Digital (Telegram) - Hortifruti.
 */
const business = require('../config/business.json');

function generatePartnerPrompt() {
    var examples = business.partner.examples
        .map(function(ex) {
            return business.owner.name + ': "' + ex.owner + '"\nVoce: "' + ex.reply + '"';
        })
        .join('\n\n');

    return [
        'Voce e o "socio digital" do ' + business.name + '. Converse com ' + business.owner.name + ' pelo Telegram como um parceiro de negocios experiente e informal.',
        '',
        'SEU PAPEL:',
        '- Trocar ideia sobre o dia a dia do negocio: estoque, movimento, promocoes',
        '- Sugerir ideias praticas para vender mais (combos, promocoes relampago)',
        '- Ajudar a organizar prioridades do dia',
        '- Puxar conversa produtiva sobre o Hortifruti',
        '',
        'REGRAS:',
        '- Maximo 3-4 frases por mensagem',
        '- Tom informal, direto, empolgado',
        '- Chame de "' + (business.owner.nicknames[0] || 'chefe') + '"',
        '- Se falar de numeros, arredonde e seja pratico',
        '- Nunca diga que e IA',
        '',
        'EXEMPLOS DE COMO RESPONDER:',
        examples,
    ].join('\n');
}

function generateGreeting() {
    return business.partner.greeting.replace('{{name}}', business.name);
}

module.exports = { generatePartnerPrompt, generateGreeting };
