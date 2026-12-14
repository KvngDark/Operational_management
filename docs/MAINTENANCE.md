# Manual de manutenção

## Onde alterar

| Tarefa | Arquivos |
|---|---|
| Mudar cores ou espaçamento | `css/theme.css`, `css/components.css` |
| Mudar responsividade | `css/theme.css` (media queries) |
| Mudar texto do login | `js/views/layout.js` |
| Adicionar um filtro de atendimento | `js/views/components.js`, `js/core/state.js`, `js/core/actions.js`, `js/services/queries.js` |
| Alterar a ficha do cliente | `js/views/clients.js`, `js/views/components.js` |
| Alterar telas de chamados | `js/views/records.js` e `js/views/dialogs.js` |
| Alterar chamadas à API | `js/services/api.js`, `js/services/data.js`, `js/services/queries.js` |
| Alterar permissões | Migração privada do Supabase e, em seguida, `js/core/permissions.js` e telas/controladores relevantes |
| Alterar limites de tempo ou paginação | `js/config.js` |

## Fluxo recomendado

1. Crie uma branch de desenvolvimento: `git switch -c feature/nome-da-alteracao`.
2. Use um banco de homologação com dados fictícios e usuários distintos.
3. Execute `npm test` e adicione novos testes para cada alteração funcional.
4. Teste em navegador desktop e mobile: login, navegação, filtros, paginação, cadastro, edição, observações, retorno de supervisor para pendente com motivo, baixa, arquivamento e logout. Verifique as restrições também por acesso direto à API com uma conta supervisor.
5. Revise as mudanças com `git diff`, certifique-se de que não existem segredos ou dados de clientes no commit e atualize `CHANGELOG.md`.
6. Faça revisão e merge na `main` somente após aprovação. GitHub Pages publica a `main`.

## Atualização a partir da 4.3

Antes de sobrescrever os arquivos locais, sincronize a branch `main` e salve mudanças em andamento. Extraia o ZIP desta versão na raiz do repositório (onde existe `.git`), preservando os diretórios `css`, `js`, `docs` e `tests`.

```cmd
git status
git pull --rebase origin main
```

Após extrair e validar:

```cmd
git add index.html README.md CHANGELOG.md .gitignore package.json css js docs tests
git diff --cached --stat
git commit -m "Release 5.1 - Motivo da pendencia"
git push origin main
```

Não use `git add .` sem verificar o conteúdo, e não force o push. Em caso de conflito, revise os arquivos antes de prosseguir. Após o deploy, atualize o navegador sem cache.

## Transferência para outro mantenedor

Entregue acesso administrativo autorizado ao repositório e ambiente de homologação; documentação privada de dados, migrações, RLS, RPCs e backups; histórico de alterações; credenciais por canal seguro e de forma individual; processo de suporte, publicação e recuperação. Não compartilhe a chave secreta pelo Git ou por mensagens. As condições de licença, propriedade intelectual e prestação de serviços devem ser definidas pelo titular do projeto; esta entrega não escolhe uma licença em seu nome.

## Versão 6.2

Para modificar dashboards administrativos, use `js/admin/views.js`, `js/admin/service.js` e `js/superadmin/views.js`. Qualquer mudança de autorização deve ser feita também nas RPCs SQL privadas. Para replicar o produto, configure a URL e a chave publicável em `js/config.js` e a mesma origem em `connect-src` do `index.html`; use um Supabase independente por cliente. Ainda não existe instalador de implantação do zero.

## Versão 6.3

Para mudar o cadastro, use `js/admin/accounts.js` e o formulário em `js/admin/views.js`, além da Edge Function e RPCs privadas. Para ajustar gráficos, use `js/admin/charts.js` e `css/admin.css`. Em uma nova implantação, configure também `GO_ALLOWED_ORIGINS` na Edge Function. Desativar ou mudar a função de um supervisor não redistribui os chamados; faça o acompanhamento pelo operacional.

## 6.3.3

Regras visuais de execução ficam em js/core/permissions.js; formulários e eventos em js/views/records.js, js/views/dialogs.js e js/core/actions.js; persistência em js/services/data.js. Ao mudar permissões, atualize também a função SQL add_record_event e seus testes.

## Manutenção de funções personalizadas

Ao adicionar uma ação ao catálogo, altere tanto `js/core/access.js` quanto o catálogo e a validação correspondente no SQL privado. Escreva teste de acesso permitido e negado, incluindo chamadas diretas à API. Não confie na ocultação de botões. Não use novamente migrações antigas para reverter mudanças de permissões; elas podem substituir regras de negócio atuais.
