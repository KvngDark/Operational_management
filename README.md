# Gestão Operacional 4.3

Interface HTML/CSS/JS responsiva conectada ao Supabase. O perfil operacional administra os clientes, atendimentos e ocorrências; o supervisor consulta somente atendimentos atribuídos ao seu próprio usuário, com endereço e histórico. A busca por cidade e UF continua disponível. O login mantém a mensagem de encerramento após 15 minutos de inatividade.

## Publicação
O repositório do site precisa somente de `index.html` e `README.md`. GitHub Pages: branch main, raiz, Enforce HTTPS. O Supabase deve ser previamente atualizado pelo administrador. Não inclua migrações SQL, credenciais secretas ou dados pessoais no repositório público.

## Homologação
Versão de testes: preserva as restrições de cadastro/edição de dados fictícios com prefixo [TESTE GO] existentes no front-end. Use somente dados fictícios. A sessão continua em memória. Não foi validada em banco remoto.
