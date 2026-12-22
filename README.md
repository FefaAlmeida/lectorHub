<img src="frontend/public/logoLectorHubTransparente.png" alt="LectorHub" width="200">

# LectorHub

Sistema de biblioteca desenvolvido como projeto integrador do curso técnico em Desenvolvimento de Sistemas. O LectorHub reúne o catálogo, as solicitações de empréstimo e o atendimento aos leitores.

| Área | Recursos |
| --- | --- |
| Leitor | Busca no catálogo, detalhes e avaliações de livros, solicitação e acompanhamento de empréstimos |
| Administração | Gestão de livros, categorias, usuários, aprovações, prazos e devoluções |

## Como rodar localmente

Você precisa de Node.js 22 ou 24, npm e um servidor MySQL.

1. Na raiz do repositório, instale as dependências.

   ```sh
   npm ci --prefix backend
   npm install --prefix frontend
   ```

2. [Configure as variáveis da API e aplique as migrations](backend/README.md#configuração-local).
3. Abra dois terminais na raiz do repositório e execute um comando em cada um.

   | Serviço | Comando | Endereço |
   | --- | --- | --- |
   | API | `npm run dev --prefix backend` | `http://localhost:3001` |
   | Interface | `npm run dev --prefix frontend -- --port 3000` | `http://localhost:3000` |

Use `localhost` nos dois endereços para manter a configuração local de autenticação por cookie.

## Estrutura

- [`frontend/`](frontend/README.md) contém a interface em Next.js, React e Chakra UI.
- [`backend/`](backend/README.md) contém a API REST em Express, a autenticação e o esquema MySQL.
