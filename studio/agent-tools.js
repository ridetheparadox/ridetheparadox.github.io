/* PARADOX: read-only WebMCP tools, for browsers whose assistant supports them. Everywhere else this file does nothing.
   It sends nothing, stores nothing and loads only this site's own collection.json, when a tool is called. */
(() => {
  'use strict';
  const context = document.modelContext || navigator.modelContext;
  if (!context || typeof context.registerTool !== 'function') return;
  const graph = () => JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)['@graph'];
  const tools = [
    {
      name: 'get_studio_info',
      description: 'Get what the PARADOX studio does, its services, contact details and official profiles.',
      inputSchema: { type: 'object', properties: {} },
      execute: async () => JSON.stringify(graph().find(item => item['@type'] === 'ProfessionalService'))
    },
    {
      name: 'list_products',
      description: 'List the digital products PARADOX sells on this page, with price and link. Client services are quoted individually and are not listed.',
      inputSchema: { type: 'object', properties: {} },
      execute: async () => JSON.stringify(graph().filter(item => item['@type'] === 'Product')
        .map(item => ({ name: item.name, description: item.description, price: item.offers.price, currency: item.offers.priceCurrency, url: item.offers.url })))
    },
    {
      name: 'search_films',
      description: 'Search the PARADOX film archive by title. Leave the query empty to list the first films.',
      inputSchema: { type: 'object', properties: { query: { type: 'string', description: 'Words in the title, for example "Subject 8"' } } },
      execute: async ({ query = '' } = {}) => {
        const response = await fetch('/collection.json');
        if (!response.ok) throw new Error('The film list could not be loaded.');
        const words = String(query).toLowerCase().split(/\s+/).filter(Boolean);
        const matches = (title, word) => title.toLowerCase().split(/[^a-z0-9-]+/).some(part => /^-?\d+$/.test(word) ? part === word : part.startsWith(word));
        const films = (await response.json()).filter(film => words.every(word => matches(film.title, word)));
        return JSON.stringify({ total: films.length, films: films.slice(0, 20).map(film => ({ title: film.title, video: new URL(film.src, location.origin + '/').href })) });
      }
    }
  ];
  for (const tool of tools) {
    try { Promise.resolve(context.registerTool({ ...tool, annotations: { readOnlyHint: true } })).catch(() => {}); } catch { /* the page works without it */ }
  }
})();
