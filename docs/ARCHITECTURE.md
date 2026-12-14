# Arquitetura do front-end

A versão 5.1 utiliza JavaScript nativo com ES Modules. Não há React, TypeScript, bundler ou dependência externa necessária para executar o site. O backend permanece no Supabase. Todos os caminhos de importação são relativos para funcionar no GitHub Pages, inclusive em um subdiretório do domínio.

## Fluxo

1. `index.html` carrega os estilos e `js/app.js`.
2. `app.js` registra os eventos de interface e sessão e apresenta o login.
3. `core/actions.js` recebe os eventos e invoca os serviços ou a navegação.
4. `core/navigation.js` carrega o conjunto de dados necessário à tela, atualiza `core/state.js` e chama `views/layout.js`.
5. `views/` gera o HTML da tela; `services/` consulta o Supabase usando a sessão em memória.
6. As regras de autorização definitivas são aplicadas no servidor/banco, não no JavaScript.

## Responsabilidades

| Arquivo | Responsabilidade |
|---|---|
| `js/config.js` | URL pública, chave publicável, tamanho da página, cache, inatividade, timeout, prefixo de homologação. |
| `js/core/state.js` | Estado compartilhado, sessão, filtros, paginação, cache e dados temporários. |
| `js/core/permissions.js` | Identificação do perfil, seletores de dados e visibilidade da navegação. |
| `js/core/actions.js` | Manipuladores nomeados para cliques, formulários e filtros; controle de carregamento e erros. |
| `js/core/navigation.js` | Carregamento e atualização das telas, retorno à listagem e indicadores de latência. |
| `js/services/api.js` | Requisições HTTPS, headers, timeout, consultas e RPC. |
| `js/services/auth.js` | Sessão, renovação, MFA, limpeza e inatividade. |
| `js/services/addresses.js` | Solicitação autorizada e limpeza de endereço em memória. |
| `js/services/queries.js` | Campos selecionados, filtros PostgREST e períodos. |
| `js/services/data.js` | Mapeamento de respostas, leitura de dados, observações/baixas, relatórios e paginação. |
| `js/views/layout.js` | Layout principal e login. |
| `js/views/dashboard.js` | Indicadores e painéis dos perfis. |
| `js/views/clients.js` | Listagem e ficha de clientes. |
| `js/views/records.js` | Atendimentos, ocorrências e detalhes. |
| `js/views/reports.js` | Relatórios e listagem de usuários. |
| `js/views/dialogs.js` | Modais de cadastro, edição e baixa. |
| `js/views/components.js` | Tabelas, botões, filtros, paginação e elementos compartilhados. |
| `js/views/icons.js` | Ícones SVG locais. |
| `js/utils/formatters.js` | Escape HTML, datas, rótulos e utilitários. |

## CSS

A ordem `base.css` → `theme.css` → `components.css` preserva a cascata da versão anterior. `theme.css` inclui as regras de responsividade. Algumas propriedades se sobrepõem por razões históricas; removê-las exige regressão visual. Os templates HTML dentro das views mantêm parte da estrutura original para minimizar mudanças na renderização.

## Decisões e dívida técnica

- A migração foi conservadora: mesmos endpoints e parâmetros, mesmos campos e regras de negócio. Na refatoração 5.0, não exigia migração após a 4.3; as versões 5.1 e 6.2 possuem migrações próprias.
- Estado centralizado, mas ainda mutável. Existem dependências circulares entre navegação, serviços e apresentação, seguras para o fluxo atual porque o trabalho ocorre dentro de funções, após inicialização dos módulos. Uma etapa futura pode injetar dependências ou isolar controladores para eliminá-las.
- Algumas funções e templates HTML permanecem extensos e há nomes herdados da versão anterior. Divida-os gradualmente, com testes de regressão. Não há migração para TypeScript nesta entrega.
- Não há dados reais ou scripts SQL nesta distribuição. Mantenha o histórico das migrações e o contrato completo do banco em um repositório privado da empresa.

## Retorno para pendente (5.1)

`canReturnPending` controla a apresentação do botão. `returnPending` em `js/services/data.js` valida a entrada e chama a RPC dedicada `go51_return_pending`; o banco valida novamente e grava status e histórico atomicamente. O evento `status` guarda o motivo em `body`, sem modificar a publicação original.

## Administração (6.2)

`js/admin/service.js` mantém consultas separadas das telas operacionais; `js/admin/views.js` apresenta os dashboards e o histórico. `js/superadmin/views.js` apresenta dados técnicos. `css/admin.css` adiciona regras específicas. O estado administrativo fica somente em memória e é limpo ao sair. As RPCs `go62_*` revalidam o papel ativo no banco antes de ler dados. Não alteramos as RPCs operacionais. Cada empresa tem uma instalação independente; não existe `company_id`.

O painel individual conta atendimentos atribuídos ou criados pela pessoa, sem duplicidade; baixas e observações são eventos cujo autor é o funcionário, inclusive em registros que não criou. Registros ou clientes arquivados são excluídos dos indicadores.

## Administração (6.3)

`js/admin/accounts.js` centraliza os formulários e chamadas de contas. `js/admin/charts.js` renderiza gráficos usando CSS nativo; os dados agregados continuam vindo das RPCs 6.2, sem carregar todos os registros. `css/admin.css` controla a identidade dos gráficos. A Edge Function privada `go63-create-user` verifica o JWT com Supabase Auth, checa o papel no banco e só então cria a conta. O perfil e a auditoria são gravados atomicamente por RPC exclusiva de service_role. Auth e perfil são operações distintas; em caso de falha parcial a manutenção verifica o ID informado, não há exclusão automática. `go63_update_user` autoriza e audita as mudanças de perfil numa transação.

## 6.3.2 — Clientes administrativos
`js/admin/clients.js` renderiza a carteira e a ficha. `js/admin/service.js` usa `go632_clients` e `go632_client` (25 itens + 1 para paginação). Endereço/e-mail passam por `go4_address`. A ficha do supervisor reutiliza `js/views/clients.js`, com consulta filtrada pelo próprio supervisor e regras RLS existentes.

## 6.4 — Funções personalizadas

`js/core/access.js` contém o catálogo de ações por perfil base e a leitura de permissões efetivas. `js/admin/roles.js` concentra o painel de funções, formulários de vinculação e RPCs. `js/core/permissions.js` conserva as regras de escopo e aplica a permissão de cada ação. Não substitua essas regras por simples ocultação de botões. Os gatilhos privados das migrações 21A–21E são a barreira de escrita e complementam a RLS existente. Os papéis do enum permanecem iguais.
