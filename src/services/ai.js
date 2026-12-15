import { createOpenAI } from '@ai-sdk/openai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createOpenRouter } from '@openrouter/ai-sdk-provider';
import { settings } from '@/services/settings';

// Same bring-your-own-key pattern as stuffbox: provider + token + model live only in this
// browser's localStorage (settings key `ai`, edited in Ajustes) and every call goes straight
// from the browser to the provider. Never the DB, never a server env var.
const DEFAULT_MODELS = {
    openrouter: 'openai/gpt-4o-mini',
    openai: 'gpt-4o-mini',
    anthropic: 'claude-haiku-4-5-20251001',
    google: 'gemini-2.5-flash',
};

// Anthropic rejects direct browser requests unless this header opts in.
const PROVIDER_FACTORIES = {
    openrouter: apiKey => createOpenRouter({ apiKey }),
    openai: apiKey => createOpenAI({ apiKey }),
    anthropic: apiKey => createAnthropic({ apiKey, headers: { 'anthropic-dangerous-direct-browser-access': 'true' } }),
    google: apiKey => createGoogleGenerativeAI({ apiKey }),
};

export const getAIConfig = () => {
    const config = settings.get('ai', {});
    const provider = config.provider || 'openrouter';
    return { provider, apiKey: config.keys?.[provider], model: config.model?.trim() || DEFAULT_MODELS[provider] };
};

// Cheap check to gate UI ("configura tu proveedor de IA primero").
export const isAIConfigured = () => Boolean(getAIConfig().apiKey);

// Web search is only offered through OpenRouter, whose `:online` model suffix adds web results.
export const canSearchWeb = () => getAIConfig().provider === 'openrouter';

export const getAIModel = ({ web = false } = {}) => {
    const { provider, apiKey, model } = getAIConfig();
    if (!apiKey) throw new Error('Configura tu proveedor de IA en Ajustes antes de usar esta función.');
    const factory = PROVIDER_FACTORIES[provider];
    if (!factory) throw new Error(`Proveedor de IA desconocido: ${provider}`);
    const id = web && provider === 'openrouter' && !model.endsWith(':online') ? `${model}:online` : model;
    return factory(apiKey)(id);
};

export const describeAIModel = ({ web = false } = {}) => {
    const { provider, model } = getAIConfig();
    return `${provider}/${model}${web && provider === 'openrouter' ? ' (web)' : ''}`;
};
