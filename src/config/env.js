/**
 * Validacao e carregamento de variaveis de ambiente - Hortifruti Bot.
 */

const required = [
    'GROQ_API_KEY',
    'EVOLUTION_API_URL',
    'EVOLUTION_GLOBAL_APIKEY',
];

const optional = {
    PORT: '3000',
    INSTANCE_NAME: 'hortifruti-elaine',
    WEBHOOK_SECRET: '',
    TELEGRAM_BOT_TOKEN: '',
    TELEGRAM_OWNER_ID: '',
    LLM_MODEL: 'llama-3.1-8b-instant',
    LLM_TEMPERATURE_ATTENDANT: '0.8',
    LLM_TEMPERATURE_PARTNER: '0.85',
    LLM_MAX_TOKENS_ATTENDANT: '150',
    LLM_MAX_TOKENS_PARTNER: '200',
    BROADCAST_CONTACTS: '',
    IGNORED_CONTACTS: '',
};

function loadEnv() {
    const missing = required.filter(key => !process.env[key]);
    if (missing.length > 0) {
        console.error('Variaveis obrigatorias ausentes: ' + missing.join(', '));
        console.error('Configure-as no painel do Railway ou no .env local.');
        process.exit(1);
    }

    for (const [key, defaultValue] of Object.entries(optional)) {
        if (!process.env[key]) {
            process.env[key] = defaultValue;
        }
    }

    return {
        port: parseInt(process.env.PORT),
        groqApiKey: process.env.GROQ_API_KEY,
        evolutionUrl: process.env.EVOLUTION_API_URL,
        evolutionApiKey: process.env.EVOLUTION_GLOBAL_APIKEY,
        instanceName: process.env.INSTANCE_NAME,
        webhookSecret: process.env.WEBHOOK_SECRET,
        telegramToken: process.env.TELEGRAM_BOT_TOKEN,
        telegramOwnerId: process.env.TELEGRAM_OWNER_ID,
        broadcastContacts: process.env.BROADCAST_CONTACTS
            ? process.env.BROADCAST_CONTACTS.split(',').map(n => n.trim()).filter(Boolean)
            : [],
        ignoredContacts: process.env.IGNORED_CONTACTS
            ? process.env.IGNORED_CONTACTS.split(',').map(n => n.trim()).filter(Boolean)
            : [],
        llm: {
            model: process.env.LLM_MODEL,
            attendant: {
                temperature: parseFloat(process.env.LLM_TEMPERATURE_ATTENDANT),
                maxTokens: parseInt(process.env.LLM_MAX_TOKENS_ATTENDANT),
            },
            partner: {
                temperature: parseFloat(process.env.LLM_TEMPERATURE_PARTNER),
                maxTokens: parseInt(process.env.LLM_MAX_TOKENS_PARTNER),
            },
        },
    };
}

module.exports = { loadEnv };
