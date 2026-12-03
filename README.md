# Prod. Analyzer

App que pesquisa um produto na web e monta um "dossiê": preços em várias lojas, ficha técnica (priorizando o site oficial da marca), resumo de reviews e um parecer final com nota de 0 a 10.

## O que faz

- **Pesquisar**: você digita um produto e recebe preços por loja (com link), especificações, prós e contras, nota e parecer.
- **Comparar**: de 2 a 6 produtos pesquisados em paralelo, em uma tabela lado a lado (preço, nota, fonte oficial das specs, specs em comum, parecer).
- **Alertas**: define um preço-alvo para um produto e verifica o preço atual sob demanda ("verificar agora"). Os alertas ficam salvos entre sessões.

A pesquisa usa a API da OpenRouter (`/api/v1/chat/completions`) com modelos que têm busca na web: Perplexity Sonar, Perplexity Sonar Pro, GPT-4o `:online` e Claude 3.7 Sonnet `:online`.

## Arquivos

- `dossie.jsx`: o app inteiro, um componente React (`export default function App`).

## Como rodar

Você precisa de uma chave da OpenRouter (`sk-or-v1-...`), criada em https://openrouter.ai/keys. Ela é colada em **Configurações** dentro do app e fica só na memória da aba. Nunca é salva.

### Opção 1: como artifact do Claude

Cole o conteúdo de `dossie.jsx` em um artifact React. O app usa `window.storage` para salvar os alertas, que já existe nesse ambiente.

### Opção 2: projeto Vite local

1. Crie o projeto e instale a única dependência extra:

   ```bash
   npm create vite@latest prod-analyzer -- --template react
   cd prod-analyzer
   npm install
   npm install lucide-react
   ```

2. Copie `dossie.jsx` para `src/App.jsx`, substituindo o arquivo existente.

3. Fora do Claude não existe `window.storage`. Adicione este trecho no topo de `src/main.jsx`, antes do `createRoot`, para guardar os alertas no `localStorage`:

   ```js
   window.storage = {
     get: async (key) => {
       const value = localStorage.getItem(key);
       return value === null ? null : { key, value };
     },
     set: async (key, value) => {
       localStorage.setItem(key, value);
       return { key, value };
     },
   };
   ```

4. Rode com `npm run dev` e abra o endereço mostrado no terminal.

## Limites do MVP

- Os alertas não são verificados em segundo plano. É preciso clicar em "verificar agora".
- A qualidade das fontes depende do modelo e da busca escolhidos. O Sonar Pro costuma chegar mais fundo nas páginas oficiais dos fabricantes que o Sonar padrão.
- A chave da OpenRouter é usada direto do navegador. Serve para uso pessoal; para publicar o app, coloque as chamadas em um servidor.
