# Uplook

**Pesquise antes de comprar.** O Uplook procura um produto na web e monta um dossiê: preços em várias lojas, ficha técnica tirada do site oficial da marca, o que as avaliações dizem e uma nota de 0 a 10 com parecer. Antes se chamava Prod. Analyzer.

## O que faz

- **Pesquisar**: digite um produto e receba as lojas ordenadas por preço (com a mais barata destacada e uma faixa visual de preços), a ficha técnica com a fonte oficial, prós e contras, nota, perfil de comprador e parecer. A pesquisa pode ser interrompida no meio.
- **Pesquisas recentes**: os últimos 12 dossiês ficam salvos no navegador e abrem de novo sem gastar créditos.
- **Comparar**: de 2 a 6 produtos numa tabela só, com o melhor preço e a melhor nota marcados e as especificações que diferem destacadas. Produtos pesquisados nas últimas 6 horas são reaproveitados.
- **Alertas**: preço-alvo por produto, com sugestão de 10% abaixo do menor preço quando criado a partir de um dossiê, verificação de um ou de todos e quanto falta para o alvo.
- **Exemplo**: sem chave, dá para ver um dossiê e uma comparação de exemplo, com produtos e lojas fictícios.
- Tema claro e escuro, layout para celular, navegação por teclado e leitores de tela.

## Chave da OpenRouter

A pesquisa usa modelos com busca na web pela [OpenRouter](https://openrouter.ai). Cada pessoa usa a **própria chave** (`sk-or-v1-...`, criada em https://openrouter.ai/keys), colada em Configurações:

- A chave vai direto do navegador para a OpenRouter. Não existe servidor do Uplook no meio.
- Por padrão ela fica só na memória da aba. Marcando "Lembrar a chave neste navegador", fica no `localStorage`.
- O botão "Testar e usar" confere a chave sem gastar créditos.
- Modelos prontos: Perplexity Sonar (padrão), Sonar Pro, GPT-4o online e Claude Sonnet 4.5 online. "Outro modelo" aceita qualquer id da OpenRouter.

Como a chave é de quem usa, a demo pública não gasta créditos de ninguém além do próprio visitante.

## Rodar

```bash
npm install
npm run dev
```

Build de produção: `npm run build` (saída em `dist/`).

## Publicar na Vercel

1. Importe o repositório na Vercel. O `vercel.json` já define Vite, o comando de build e a pasta `dist`.
2. O `vercel.json` também manda um Content-Security-Policy que só deixa o app conversar com a OpenRouter e só deixa ser embutido no próprio site e em `https://leobotelho.vercel.app`. Para embutir em outro site, adicione o endereço em `frame-ancestors`.

## Estrutura

- `src/App.jsx`: casca, abas e estado compartilhado.
- `src/api.js`: chamadas à OpenRouter, leitura do JSON e limpeza dos dados (preços viram número, links só `http`/`https`).
- `src/components/`: dossiê, pesquisa, comparação, alertas e configurações.
- `src/sample.js`: dados fictícios do modo exemplo.
- `src/styles.css`: tema e layout.

## Limites

- Os alertas não rodam em segundo plano: é preciso clicar em verificar.
- Preços e especificações vêm do modelo e da busca. Confira na loja antes de comprar.
