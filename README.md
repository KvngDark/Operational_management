# Gestão Operacional 7.0.3

Aplicação web responsiva para gestão de clientes, atendimentos e ocorrências. A versão 7.0 prioriza a velocidade de login sobre a base 6.5 com identidade visual. Preserva os quatro perfis padrão, relatos opcionais, gráficos e fichas. Cada instalação tem um site e um projeto Supabase próprios, sem `company_id`.

## Funcionalidades

- Superadministrador: painel técnico com contagem de contas, lista, criação e edição de administradores e área inicial de configurações. Uma conta por instalação; não consulta dados de clientes pelo painel.
- Administrador: indicadores gerais de atendimentos, filtros de status, lista de funcionários, painel individual, detalhes e histórico dos atendimentos. Carteira de clientes com pesquisa, ficha, autor do cadastro, contatos e gráficos de atendimentos. Gráficos interativos por status; cadastro, edição de nome/função e desativação/reativação de contas operacionais, supervisores e outros administradores.

- Operacional: cadastro e edição de clientes, criação e distribuição de atendimentos, criação de ocorrências, arquivamento com justificativa e relatórios. Nos atendimentos, consulta o histórico sem publicar observações, alterar status ou dar baixa. Nas ocorrências, conserva as ações anteriores.
- Supervisor: consulta e executa somente os atendimentos atribuídos à sua conta. Pode iniciar, publicar observações, retornar para pendente com motivo obrigatório de até 2000 caracteres e concluir o atendimento com relato opcional de até 12000 caracteres. Relatos novos podem orientar próximas visitas ao mesmo cliente; a consulta não libera o histórico de outros supervisores. Pode abrir a ficha do cliente e consultar os contatos e seus próprios atendimentos relacionados. Não cadastra nem arquiva clientes ou atendimentos.
- Data e hora obrigatórias para novos atendimentos; reagendamento pelo operacional com histórico; consulta do horário pelos responsáveis autorizados.
- Pesquisa por cidade e bairro, filtros, paginação de 25 itens e atalho para chamados em aberto na mesma cidade.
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
js/branding/           # Configuração pública, validação e prévia da identidade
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

Os testes locais com API simulada verificam regressões e o fluxo de login dos quatro perfis. O SQL 30 ainda precisa ser homologado no Supabase; não há resultado de desempenho real nem certificação de produção. Consulte o roteiro de homologação antes de usar dados reais.

## Correção 6.3.1

Publique o index.html, a pasta js e os estilos juntos. As URLs de todos os módulos e CSS incluem `?v=6.3.1`; os imports dos testes usam a mesma versão para compartilhar o estado. Em futuras releases, atualize esse marcador de forma consistente em todos os imports e links (ou automatize o versionamento com uma ferramenta de build). Não é necessária migração do banco nem republicação da Edge Function se a versão 6.3 já foi instalada. O painel inicial do administrador possui o botão Novo usuário; o do superadministrador, Novo administrador.

## Atualização 6.3.3

Antes de publicar, aplique a migração privada 19_execucao_supervisor.sql após as migrações 18A–18D. Não é necessário republicar a Edge Function de contas. A operação continua em homologação com clientes identificados por `[TESTE GO]`. Os 24 testes de frontend utilizam API simulada; valide RLS e RPC no banco de testes.

## Atualização 6.3.4 (histórico)

Execute a migração privada 20_relato_atendimento_opcional.sql após a 19 e antes de publicar o site. Ela mantém as permissões e a justificativa das ocorrências; apenas a conclusão de atendimentos pelo supervisor passa a aceitar texto vazio. Os novos relatos preenchidos aparecem na linha do tempo e até 10 relatos de outras visitas ao mesmo cliente são disponibilizados ao supervisor responsável pelo chamado aberto na tela. Justificativas antigas não são compartilhadas automaticamente como relatos. Não é necessário republicar a Edge Function.

## Atualização 6.5

Execute a migração privada 23 e sua verificação 23B antes de publicar. O administrador acessa Configurações → Identidade visual. Nome, empresa, boas-vindas, três cores e logotipo são compartilhados por toda a instalação. O logotipo também é o favicon e aparece no relatório impresso/PDF; o CSV continua com o formato anterior. A prévia não grava nada; salvar aplica as alterações. Outras sessões recebem a identidade ao recarregar ou atualizar. Sem configurações disponíveis, o site usa a última marca em memória ou a padrão. Somente o administrador ativo pode salvar.

Nunca use dados privados na marca: ela é consultável antes do login. Não publique SQLs ou chaves secretas no repositório.

## Atualização 7.0

Instale o SQL privado 24_bootstrap_login.sql e execute 24B_verificar_bootstrap.sql antes de publicar. Não é necessário alterar usuários, Edge Function, marca ou políticas RLS. As versões 6.6 a 6.9 foram suspensas. O login normal usa duas chamadas de aplicação (token e go70_bootstrap), em vez de 3 a 6 ou mais; a identidade pública carregada antes do login não entra nessa contagem. O painel **Desempenho do login** mede autenticação, consulta inicial e total até dados prontos, não a pintura final nem as requisições OPTIONS do navegador. Compare os tempos de cinco a dez logins por perfil, mesma rede e mesma base. O número anterior “Última consulta da tela” media apenas o carregamento da tela, não o login inteiro. O SQL novo é aditivo: a versão 6.5 pode ser republicada para rollback sem apagar o RPC.

## Atualização 7.0.1 — Aparência individual

No menu lateral, todos os quatro perfis podem escolher Automático (dispositivo), Claro ou Escuro. A opção automática acompanha mudanças da preferência do sistema operacional em tempo real. Uma escolha explícita é lembrada somente no navegador e na instalação atual; voltar para Automático remove a preferência manual. Não há chamada à API para trocar o tema nem re-renderização do painel. A preferência também vale para a tela de login. Não é sincronizada entre dispositivos ou contas que compartilham o mesmo navegador. Se o armazenamento estiver bloqueado, a escolha funciona em memória até recarregar a página.

O administrador continua responsável pela identidade visual (cores, nome, logotipo e boas-vindas), não pelo tema. O menu recebe uma tonalidade escura derivada da cor da empresa quando necessário. A RPC antiga do SQL 23 ainda exige `theme`; o cliente envia um valor fixo de compatibilidade e ignora o valor recebido. Nenhuma migração adicional é necessária sobre a versão 7.0. Se a versão 7.0 ainda não estiver instalada, instale 24 e 24B primeiro.

## Atualização 7.0.2 — Localização, aparência e acesso

Antes de publicar, execute 26_cidade_bairro.sql e 26B_verificar_cidade_bairro.sql do pacote privado. A UF existente continua no banco por compatibilidade, sem aparecer na interface. Cadastros novos recebem o valor padrão interno; editar clientes não altera a UF antiga. Bairro passa a integrar somente as consultas de localização autorizadas; os demais campos de endereço permanecem protegidos.

O botão sol/lua troca a aparência sem consultar o banco. Cada abertura da página inicia conforme o dispositivo; a escolha manual dura até recarregar a página. O fluxo de login conserva as duas chamadas normais e exibe códigos de erro por etapa. Em caso de falha, envie o código e o perfil ao suporte, sem enviar senha ou token. Não é necessário recriar usuários nem republicar a Edge Function.


## Atualização 7.0.3 — Agendamentos

Antes de publicar, aplique o SQL privado 30_agendamentos_data_hora.sql e depois 30B_verificar_agendamentos.sql. A atualização mantém todos os clientes, usuários, ocorrências e atendimentos existentes. Não execute novamente a carga de clientes fictícios. A versão anterior do site não consegue criar novos atendimentos após a migração; atualize todos os arquivos do site logo em seguida.

O Operacional inclui data e hora ao criar um atendimento e pode definir ou reagendar o horário enquanto estiver pendente ou em andamento. A alteração fica na linha do tempo, com autor, data anterior e nova. O Supervisor e o Administrador consultam o horário sem modificá-lo; a execução dos atendimentos pelo Supervisor e das ocorrências pelo Operacional continua igual. Atendimentos antigos aparecem como Não agendado. O horário é convertido no banco para timestamptz e exibido no horário de Brasília.

A tela Atendimentos filtra e ordena por data agendada (crescente, sem data no final); os painéis de registros recentes e as métricas continuam usando as datas de criação e conclusão. O CSV traz tanto o agendamento quanto a criação. Não há bloqueio automático de horários coincidentes. Não é preciso republicar a Edge Function.
