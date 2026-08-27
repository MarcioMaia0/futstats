---
title: Supabase MCP Recovery
status: Approved
version: 1.1.0
owner: Product Architecture
last_update: 2026-08-03
related_documents:
  - ../Release_1_0/Handoff_Guide.md
  - ../Release_1_0/Current_Project_Status.md
  - Operations_Guide.md
---

# Supabase MCP Recovery

## Objetivo

Restabelecer a conexao do Supabase MCP no Codex quando as ferramentas `execute_sql`, `apply_migration`, `get_advisors` e `list_migrations` nao aparecem na task.

Projeto local:

```text
D:\xampp\htdocs\futstats-app
```

Projeto Supabase:

```text
futstats-app
project_ref: vjivzajsnbhunnbacrgh
```

URL MCP esperada:

```text
https://mcp.supabase.com/mcp?project_ref=vjivzajsnbhunnbacrgh&features=docs%2Caccount%2Cdatabase%2Cdebugging%2Cdevelopment%2Cfunctions%2Cbranching
```

## Quando usar

Use este procedimento quando ocorrer um destes sintomas:

- `Auth Unsupported` em `codex mcp list`;
- `No authorization support detected` em `codex mcp login supabase`;
- ferramentas Supabase nao aparecem como chamaveis na task;
- `execute_sql` ou `apply_migration` nao estao disponiveis depois de reiniciar o Codex;
- a task abre, mas o MCP do Supabase nao inicializa.

## Regras importantes no Windows

1. Preferir CMD para registrar o MCP.
2. Se usar PowerShell, usar `codex.cmd`, porque `codex.ps1` pode ser bloqueado por Execution Policy.
3. A URL precisa ficar entre aspas.
4. O `&features=...` precisa estar dentro das aspas. Sem aspas, o Windows interpreta `&` como separador de comando.
5. Depois de autorizar, reiniciar o Codex Desktop ou abrir uma nova task para o MCP ser carregado.
6. Nao configurar `oauth_resource` para este MCP. Em 2026-08-03, isso gerou erro OAuth `resource: Invalid input: expected string, received array`.

## Procedimento recomendado pelo CMD

Abrir o CMD e entrar no projeto:

```cmd
cd /d D:\xampp\htdocs\futstats-app
```

Remover qualquer entrada antiga:

```cmd
codex mcp remove supabase
```

Adicionar a entrada correta:

```cmd
codex mcp add supabase --url "https://mcp.supabase.com/mcp?project_ref=vjivzajsnbhunnbacrgh&features=docs%2Caccount%2Cdatabase%2Cdebugging%2Cdevelopment%2Cfunctions%2Cbranching"
```

Autorizar via OAuth:

```cmd
codex mcp login supabase
```

O navegador deve abrir uma pagina do Supabase. Autorize o acesso e volte ao terminal.

Validar:

```cmd
codex mcp list
```

Resultado esperado:

```text
supabase ... enabled OAuth
```

Validar detalhes:

```cmd
codex mcp get supabase --json
```

Resultado esperado:

```json
{
  "name": "supabase",
  "enabled": true,
  "transport": {
    "type": "streamable_http",
    "url": "https://mcp.supabase.com/mcp?project_ref=vjivzajsnbhunnbacrgh&features=docs%2Caccount%2Cdatabase%2Cdebugging%2Cdevelopment%2Cfunctions%2Cbranching"
  },
  "startup_timeout_sec": 20.0,
  "tool_timeout_sec": 120.0
}
```

## Procedimento alternativo pelo PowerShell

Se estiver no PowerShell, usar `codex.cmd`:

```powershell
cd D:\xampp\htdocs\futstats-app
```

```powershell
codex.cmd mcp remove supabase
```

```powershell
codex.cmd mcp add supabase --url "https://mcp.supabase.com/mcp?project_ref=vjivzajsnbhunnbacrgh&features=docs%2Caccount%2Cdatabase%2Cdebugging%2Cdevelopment%2Cfunctions%2Cbranching"
```

```powershell
codex.cmd mcp login supabase
```

```powershell
codex.cmd mcp list
```

```powershell
codex.cmd mcp get supabase --json
```

## Procedimento robusto pelo PowerShell com Node

Se `codex.cmd` quebrar a URL no `&features` ou o terminal mostrar algo como `features nao e reconhecido`, chamar o binario Node do Codex diretamente:

```powershell
cd D:\xampp\htdocs\futstats-app
```

```powershell
$env:CODEX_HOME='C:\Users\Marcio\.codex'
```

```powershell
node "$env:APPDATA\npm\node_modules\@openai\codex\bin\codex.js" mcp remove supabase
```

```powershell
node "$env:APPDATA\npm\node_modules\@openai\codex\bin\codex.js" mcp add supabase --url "https://mcp.supabase.com/mcp?project_ref=vjivzajsnbhunnbacrgh&features=docs%2Caccount%2Cdatabase%2Cdebugging%2Cdevelopment%2Cfunctions%2Cbranching"
```

```powershell
node "$env:APPDATA\npm\node_modules\@openai\codex\bin\codex.js" mcp login supabase
```

```powershell
node "$env:APPDATA\npm\node_modules\@openai\codex\bin\codex.js" mcp list
```

Resultado esperado:

```text
supabase ... enabled OAuth
```

## Config local esperada

Arquivo:

```text
D:\xampp\htdocs\futstats-app\.codex\config.toml
```

Conteudo esperado:

```toml
mcp_oauth_callback_port = 5555

[mcp_servers.supabase]
url = "https://mcp.supabase.com/mcp?project_ref=vjivzajsnbhunnbacrgh&features=docs%2Caccount%2Cdatabase%2Cdebugging%2Cdevelopment%2Cfunctions%2Cbranching"
auth = "oauth"
required = false
enabled = true
startup_timeout_sec = 20
tool_timeout_sec = 120
default_tools_approval_mode = "approve"
```

Nao incluir `oauth_resource` nesta entrada.

## Config global esperada

Se existir uma entrada global, ela nao pode sobrescrever a local sem OAuth.

Arquivo:

```text
C:\Users\Marcio\.codex\config.toml
```

Entrada esperada:

```toml
[mcp_servers.supabase]
url = "https://mcp.supabase.com/mcp?project_ref=vjivzajsnbhunnbacrgh&features=docs%2Caccount%2Cdatabase%2Cdebugging%2Cdevelopment%2Cfunctions%2Cbranching"
auth = "oauth"
required = false
enabled = true
startup_timeout_sec = 20
tool_timeout_sec = 120
default_tools_approval_mode = "approve"
```

Tambem validar que `service_tier` nao esteja como `default`. Usar `fast` ou `flex`:

```toml
service_tier = "fast"
```

Nao incluir `oauth_resource` nesta entrada.

## Validacao dentro da task Codex

Depois de reiniciar o Codex Desktop ou abrir uma nova task, pedir para validar as ferramentas MCP.

Ferramentas esperadas:

- `mcp__supabase.execute_sql`
- `mcp__supabase.apply_migration`
- `mcp__supabase.get_advisors`
- `mcp__supabase.list_migrations`

Consulta SQL nao destrutiva para confirmar acesso real:

```sql
select current_database() as database_name, current_user as current_user;
```

Resultado esperado:

```text
database_name: postgres
current_user: postgres
```

Tambem pode validar migrations:

```text
mcp__supabase.list_migrations
```

## Importante antes de migrations

Nao aplicar migrations nem alterar dados apenas porque a conexao voltou.

Antes de qualquer `apply_migration`:

1. confirmar que a migration local correta foi lida;
2. revisar o SQL;
3. confirmar que a migration ainda nao foi aplicada;
4. pedir confirmacao explicita para aplicar no banco remoto.

## Erros conhecidos

### `Auth Unsupported`

Indica que o Codex nao esta reconhecendo OAuth para aquela entrada MCP.

Acoes:

1. remover a entrada;
2. adicionar novamente com a URL completa e aspas;
3. rodar `codex mcp login supabase`;
4. reiniciar o Codex Desktop.

### `No authorization support detected`

Indica que a entrada carregada pelo CLI nao tem suporte OAuth ativo.

Acoes:

1. validar se a URL tem `features=...`;
2. validar se nao existe uma entrada global antiga sobrescrevendo a local;
3. remover e adicionar novamente pelo CMD;
4. autorizar de novo.

### `resource: Invalid input: expected string, received array`

Indica que a autorizacao recebeu o parametro `resource` em formato invalido. No estado observado em 2026-08-03, isso ocorreu quando a configuracao usava `oauth_resource`.

Acoes:

1. remover `oauth_resource` de `D:\xampp\htdocs\futstats-app\.codex\config.toml`, se existir;
2. remover `oauth_resource` de `C:\Users\Marcio\.codex\config.toml`, se existir;
3. remover e adicionar novamente o MCP sem `--oauth-resource`;
4. executar `codex.cmd mcp login supabase` ou o procedimento robusto com Node;
5. abrir nova task depois de `supabase ... enabled OAuth`.

### Porta 5555 ocupada

Durante o OAuth, o Codex usa a porta local `5555`.

Validar:

```powershell
netstat -ano | Select-String ":5555"
```

Se aparecer `TIME_WAIT` com PID `0`, nao ha processo ativo a matar; aguardar alguns segundos ou tentar novamente.

Se aparecer `LISTENING` com PID real e o processo for uma instancia antiga do Codex, fechar a janela antiga ou encerrar apenas esse processo.

### Estado validado em 2026-08-03

O CLI local retornou:

```text
supabase ... enabled OAuth
```

Isso confirma a configuracao do CLI, mas nao garante que uma task ja aberta tenha carregado as ferramentas. A validacao final deve ocorrer em uma task nova, verificando se aparecem:

- `mcp__supabase.execute_sql`
- `mcp__supabase.apply_migration`
- `mcp__supabase.get_advisors`
- `mcp__supabase.list_migrations`

Depois disso, rodar apenas:

```sql
select current_database() as database_name, current_user as current_user;
```

### `features nao e reconhecido como comando`

Indica que o `&features=...` escapou das aspas e foi interpretado pelo shell.

Correto:

```cmd
codex mcp add supabase --url "https://mcp.supabase.com/mcp?project_ref=vjivzajsnbhunnbacrgh&features=docs%2Caccount%2Cdatabase%2Cdebugging%2Cdevelopment%2Cfunctions%2Cbranching"
```

Errado:

```cmd
codex mcp add supabase --url https://mcp.supabase.com/mcp?project_ref=vjivzajsnbhunnbacrgh&features=docs%2Caccount%2Cdatabase%2Cdebugging%2Cdevelopment%2Cfunctions%2Cbranching
```

## Prompt util para nova task

```text
Valide a conexao com o Supabase MCP neste projeto.

Projeto local: D:\xampp\htdocs\futstats-app
Projeto Supabase: futstats-app
project_ref: vjivzajsnbhunnbacrgh

Confirme se as ferramentas mcp__supabase.execute_sql, mcp__supabase.apply_migration, mcp__supabase.get_advisors e mcp__supabase.list_migrations estao disponiveis.

Depois execute apenas esta consulta SQL nao destrutiva:
select current_database() as database_name, current_user as current_user;

Nao aplique migrations nem altere dados sem confirmacao explicita.
```
