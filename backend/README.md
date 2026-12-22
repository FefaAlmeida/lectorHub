# API do LectorHub

API REST em Express e MySQL. A autenticação usa JWT em cookie HTTP-only. A rota `GET /` lista os grupos de endpoints disponíveis.

## Configuração local

Na pasta `backend`, use o modelo para criar o arquivo `.env` caso ele ainda não exista.

```powershell
if (-not (Test-Path .env)) { Copy-Item env.example .env }
```

No Bash, use `test -e .env || cp env.example .env`. Preencha a conexão do MySQL e gere um segredo para preencher `JWT_SECRET`.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

| Variáveis | Configuração |
| --- | --- |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` | Conexão da conta MySQL da aplicação |
| `DB_NAME` | `lector_hub`, nome usado pelas migrations |
| `PORT`, `FRONTEND_ORIGIN` | `3001` e `http://localhost:3000` |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Segredo exclusivo deste ambiente e duração das sessões |
| `ADMIN_NOME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Dados para criar ou atualizar a conta administrativa |
| `EMAIL_ENABLED`, `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM` | SMTP para notificações e recuperação de senha. Mantenha `EMAIL_ENABLED=false` no ambiente local sem SMTP. |

### Banco de dados

Aplique os arquivos SQL de [`migrations/`](migrations/) em ordem de nome em um banco novo, usando uma conta MySQL com permissão para criar o banco e alterar seu esquema. As migrations inserem um catálogo inicial de livros. O script de categorias acrescenta a lista inicial de categorias.

Na pasta `backend`, execute `npm ci` antes dos comandos abaixo.

```sh
npm run seed:categorias
npm run seed:admin
npm run dev
```

Para executar `seed:admin`, preencha `ADMIN_EMAIL` e `ADMIN_PASSWORD` com uma senha exclusiva de pelo menos oito caracteres. Se a conta já existir, o script atualiza a senha e garante o perfil administrativo. Os dois scripts de seed podem ser executados conforme a necessidade do ambiente.

Com a API em execução, consulte `http://localhost:3001/`. O [README principal](../README.md) mostra como iniciar a interface.
