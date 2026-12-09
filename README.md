# Gestão Operacional 4.2 — filtro por cidade

## Atualização da 4.1
1. Se a versão 4.1 já funciona, substitua apenas o HTML pelo arquivo `gestao-operacional-v4.2.html` e faça login normalmente. Não é necessário recriar tabelas ou contas.
2. Opcional: execute todo o arquivo `12_indice_cidade.sql` no SQL Editor do Supabase. O índice GIN pg_trgm pode acelerar a pesquisa parcial em bases maiores. Faça backup e execute fora do horário de pico, pois a criação do índice pode bloquear escritas temporariamente. Nenhuma alteração de RLS ou dados.
3. Se a instalação da 4.1 ainda estiver incompleta, conclua primeiro o pacote 08A–08D corrigido e a verificação 09 da versão anterior. Este pacote incremental não instala o banco do zero.

## Usar o filtro
- Em Atendimentos ou Ocorrências, digite parte do nome da cidade e, opcionalmente, a UF. Pressione Enter ou Buscar. A busca diferencia acentos, mas não maiúsculas/minúsculas. O filtro usa a cidade atual do cadastro do cliente, não uma localização GPS ou um endereço independente do chamado.
- Combine com status Em aberto (pendentes e em andamento), Pendente, Em andamento ou Concluído, supervisor, período e pesquisa por cliente. Limpar remove todos os filtros.
- As listagens exibem cidade/UF. Na publicação original de um chamado, o atalho Chamados em aberto nesta cidade busca a mesma cidade e UF, por nome exato (sem distinguir maiúsculas/minúsculas), e somente registros do mesmo tipo, sem restringir a um supervisor adicional. RLS continua valendo. Voltar aos registros restaura os filtros e a página da listagem de origem quando o chamado foi aberto a partir dela.
- A pesquisa acontece antes da paginação na API: 25 itens por página (+1 para detectar a próxima página), não apenas nos itens já carregados. Relatórios não receberam filtro de cidade nesta atualização.
- Não há cálculo de distância, roteirização ou autorização adicional para assumir trabalho de outro funcionário. Trabalhos da mesma cidade podem estar longe entre si. O filtro não transfere responsabilidade.

## Dados de teste
A carga padrão anterior cadastrou todos os clientes em Cidade Fictícia / MG. Para validar o filtro com resultados distintos, edite a cidade/UF de alguns clientes fictícios pela ficha (por exemplo, Itaguaí/RJ, Seropédica/RJ, Nova Iguaçu/RJ). Faça isso somente em homologação. O sistema continua limitado a alterações de clientes de teste pela interface.

## Segurança e validação
Mantidos HTTPS, autenticação, RLS, sessão em memória, acesso automático ao endereço pela RPC auditada, e CSP da versão anterior. O filtro solicita apenas cidade/UF além das colunas públicas autorizadas na listagem. Nenhuma chave secreta foi incluída. As permissões reais permanecem dependentes das migrações anteriores. Não use dados pessoais reais antes da homologação.

Verificada sintaxe JavaScript (Node.js) e testada a lógica de composição dos parâmetros da API, combinação dos filtros, busca exata/parcial, validação de UF, coluna de cidade e isolamento dos filtros dos relatórios em ambiente de teste com DOM simulado. O navegador automatizado bloqueou a abertura de arquivos locais; o fluxo visual completo, a execução SQL e as consultas ao Supabase remoto não foram validados. Teste com as duas contas de homologação, com mais de 25 registros de uma cidade, verificando paginação, voltar aos registros, atalho e escopo de supervisores.
