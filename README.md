# Gestão Operacional 6.4.0

Aplicação web responsiva para gestão de clientes, atendimentos e ocorrências. A versão 6.4 permite ao administrador definir funções personalizadas para a equipe, selecionando as ações permitidas dentro dos perfis base. Mantém o relato opcional e os recursos administrativos da 6.3.4. Cada instalação tem um site e um projeto Supabase próprios, sem `company_id`.

## Funcionalidades

- Funções personalizadas: o administrador cria, edita, exclui funções sem vínculos e vincula funcionários com perfil base compatível. As 14 permissões configuráveis são de escrita/execução, distribuídas em 10 para operacional e 4 para supervisor; leitura e perfis administrativos permanecem fixos.

- Superadministrador: painel técnico com contagem de contas, lista, criação e edição de administradores e área inicial de configurações. Uma conta por instalação; não consulta dados de clientes pelo painel.
- Administrador: indicadores gerais de atendimentos, filtros de status, lista de funcionários, painel individual, detalhes e histórico dos atendimentos. Carteira de clientes com pesquisa, ficha, autor do cadastro, contatos e gráficos de atendimentos. Gráficos interativos por status; cadastro, edição de nome/função e desativação/reativação de contas operacionais, supervisores e outros administradores.

- Operacional: cadastro e edição de clientes, criação e distribuição de atendimentos, criação de ocorrências, arquivamento com justificativa e relatórios. Nos atendimentos, consulta o histórico sem publicar observações, alterar status ou dar baixa. Nas ocorrências, conserva as ações anteriores.
- Supervisor: consulta e executa somente os atendimentos atribuídos à sua conta. Pode iniciar, publicar observações, retornar para pendente com motivo obrigatório de até 2000 caracteres e concluir o atendimento com relato opcional de até 12000 caracteres. Relatos novos podem orientar próximas visitas ao mesmo cliente; a consulta não libera o histórico de outros supervisores. Pode abrir a ficha do cliente e consultar os contatos e seus próprios atendimentos relacionados. Não cadastra nem arquiva clientes ou atendimentos.
- Pesquisa por cidade e UF, filtros, paginação de 25 itens e atalho para chamados em aberto na mesma cidade.
- Sessão em memória, encerramento após 15 minutos de inatividade e consulta autorizada de endereços.

## Estrutura

```text
index.html             # Documento inicial e política CSP
css/                   # Estilos base, tema responsivo e componentes
js/app.js              # Inicialização da aplicação
js/config.js           # Configuração pública e constantes
js/core/               # Estado, permissões, navegação e ações
js/services/           # API, autenticação, consultas e dados
js/views/              # Telas e componentes HTML
js/admin/              # Painel da empresa e indicadores de funcionários
js/superadmin/         # Painel técnico da instalação
js/utils/              # Formatação e escape de HTML
tests/                 # Testes automatizados sem rede
docs/                  # Arquitetura, manutenção e segurança
CHANGELOG.md           # Histórico da refatoração
```

## Executar localmente

Não há build nem dependências de runtime. Como o JavaScript utiliza ES Modules, abra o site através de um servidor HTTP, não por duplo clique no HTML (`file://`).

No Windows, dentro da pasta do projeto, com Python instalado:

```cmd
py -m http.server 8000 --bind 127.0.0.1
```

Acesse `http://localhost:8000`. Se o comando `py` não existir, use `python` no lugar. O login depende de conexão com o Supabase e de uma conta de homologação válida.

## Testes

Com Node.js 22 ou superior:

```cmd
npm test
```

Não é necessário `npm install`. Os testes usam a biblioteca nativa do Node e respostas simuladas da API; não consultam nem modificam o Supabase.

## Publicação

O GitHub Pages deve apontar para a branch `main`, pasta `/ (root)`, com HTTPS obrigatório. Envie todos os arquivos do front-end e documentação; `index.html` não funciona isoladamente. Não há SQL nesta distribuição. O projeto pressupõe que o banco já recebeu as migrações 13A–13D e 14 (versão 5.1). Requer a versão 6.2 já instalada. Se ainda não instalou a 6.3, execute as migrações privadas 17A–17G e implante a Edge Function `go63-create-user` conforme o manual do pacote de banco. Antes de publicar a 6.3.2, execute também 18A–18D (pacote privado). Não é necessário republicar a Edge Function se a 6.3 já está instalada. Não recrie as contas existentes. Não execute os SQLs 15 da arquitetura multiempresa descartada. Faça backup e valide com contas de teste.

## Documentação

- [Arquitetura](docs/ARCHITECTURE.md)
- [Manual de manutenção](docs/MAINTENANCE.md)
- [Segurança e homologação](docs/SECURITY.md)
- [Histórico de versões](CHANGELOG.md)

## Situação

Versão de homologação. Foram preservadas as restrições de dados fictícios com prefixo `[TESTE GO]`, inclusive nas operações de cadastro e alteração. A atualização não habilita uso de dados reais. Não publique chaves secretas, senhas, exportações do banco, migrações SQL privadas ou dados de clientes.

Os 30 testes automatizados locais do front-end com API simulada verificam os fluxos anteriores e as novas funções personalizadas. A navegação no navegador automatizado foi bloqueada pela política do ambiente. As migrações 21A–21F precisam ser homologadas no banco remoto. Consulte o roteiro de homologação antes de usar dados reais.

## Correção 6.3.1

Publique o index.html, a pasta js e os estilos juntos. As URLs de todos os módulos e CSS incluem `?v=6.3.1`; os imports dos testes usam a mesma versão para compartilhar o estado. Em futuras releases, atualize esse marcador de forma consistente em todos os imports e links (ou automatize o versionamento com uma ferramenta de build). Não é necessária migração do banco nem republicação da Edge Function se a versão 6.3 já foi instalada. O painel inicial do administrador possui o botão Novo usuário; o do superadministrador, Novo administrador.

## Atualização 6.3.3

Antes de publicar, aplique a migração privada 19_execucao_supervisor.sql após as migrações 18A–18D. Não é necessário republicar a Edge Function de contas. A operação continua em homologação com clientes identificados por `[TESTE GO]`. Os 24 testes de frontend utilizam API simulada; valide RLS e RPC no banco de testes.

## Atualização 6.3.4

Execute a migração privada 20_relato_atendimento_opcional.sql após a 19 e antes de publicar o site. Ela mantém as permissões e a justificativa das ocorrências; apenas a conclusão de atendimentos pelo supervisor passa a aceitar texto vazio. Os novos relatos preenchidos aparecem na linha do tempo e até 10 relatos de outras visitas ao mesmo cliente são disponibilizados ao supervisor responsável pelo chamado aberto na tela. Justificativas antigas não são compartilhadas automaticamente como relatos. Não é necessário republicar a Edge Function.

## Atualização 6.4 — funções e permissões

Execute os scripts privados 21A–21E (nessa ordem) após a migração 20 e confira 21F. Publique todos os arquivos deste pacote, com o marcador de cache 6.4.0. Não é necessário atualizar a Edge Function.

1. Admin → Funções → Nova função. Escolha Operacional ou Supervisor, nome e ações permitidas.
2. Admin → Funcionários → Permissões. Selecione a função compatível e salve. A opção padrão restaura todas as ações do perfil base.
3. O funcionário já existente recebe a função; a interface atualiza as permissões ao navegar ou atualizar os dados. O banco verifica as ações de escrita por triggers nas tabelas, inclusive chamadas RPC e REST existentes. A função não muda o escopo de leitura nem concede acesso administrativo.
4. Para novas contas, crie pelo fluxo existente, vincule a função e só então entregue as credenciais. A criação e vinculação ainda não são uma única operação.
5. Para mudar o perfil base, desvincule primeiro a função; para excluir uma função, desvincule todos os usuários. As alterações de funções são auditadas em tabela privada.

A instalação é incremental. Faça backup e use contas de homologação; não aplique scripts antigos que substituam as funções de segurança. Não execute os SQLs da arquitetura multiempresa descartada.
