# Interface do LectorHub

Interface do catálogo e dos painéis de leitores e administradores em Next.js, React e Chakra UI. As páginas ficam em [`src/app/`](src/app/).

Na pasta `frontend`, instale as dependências e inicie o servidor de desenvolvimento.

```sh
npm install
npm run dev -- --port 3000
```

Acesse `http://localhost:3000`. A interface se conecta à API em `http://localhost:3001` por padrão. Se a API usar outro endereço, configure `NEXT_PUBLIC_API_URL` no arquivo `.env.local` com o endereço base, incluindo o protocolo. Configure também `FRONTEND_ORIGIN` no [backend](../backend/README.md#configuração-local) com o endereço da interface.

Execute `npm run lint` para verificar o código e `npm run build` para gerar a versão de produção.
