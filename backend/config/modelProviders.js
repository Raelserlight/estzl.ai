const getProviderConfig = (provider, env = process.env) => {
  if (provider === 'gemini') {
    return {
      model: env.GEMINI_MODEL || 'gemini-2.0-flash',
      displayName: 'Gemini 2.0 Flash',
      provider: 'gemini'
    };
  }

  return {
    model: 'llama-3.1-8b-instant',
    displayName: 'Groq (Llama 3.1)',
    provider: 'groq'
  };
};

module.exports = {
  getProviderConfig,
  resolveProviderConfig: getProviderConfig
};
