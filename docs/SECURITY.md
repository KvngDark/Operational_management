# Segurança e homologação

- O navegador usa apenas a URL e a chave **publicável** do Supabase. Nenhuma chave secreta ou senha é incluída.
- O site deve ser publicado em HTTPS, com certificado válido. As consultas ao Supabase continuam em HTTPS.
- A Content Security Policy restringe scripts à mesma origem (`script-src 'self'`) e conexões à URL do Supabase. A permissão de scripts inline foi removida. `style-src` ainda permite estilos inline existentes, necessários ao layout; isso não autoriza scripts inline.
- A sessão e os endereços consultados permanecem no estado em memória. O logout e a navegação aplicam a limpeza existente; o encerramento por inatividade continua configurado em 15 minutos.
- As verificações do front-end não substituem o RLS, os privilégios de coluna, RPCs e auditoria no PostgreSQL. As migrações 13A–13D e 14 precisam estar instaladas e validadas antes da utilização. A nova RPC `go51_return_pending` verifica perfil ativo, atribuição, tipo, status e motivo; bloqueia a linha antes da atualização e registra o evento na mesma transação. A RPC genérica `add_record_event` permanece exclusiva do operacional.
- A aplicação mantém restrições de homologação com prefixo `[TESTE GO]`. Use somente dados fictícios. As proteções de front-end não constituem, sozinhas, uma barreira para impedir gravações reais feitas diretamente na API.
- Antes de utilizar dados reais, revogue quaisquer chaves secretas anteriormente expostas, desabilite cadastro público quando não necessário, teste RLS e funções com usuários distintos, habilite backup/recuperação e valide o tratamento de dados conforme as regras aplicáveis.
- O acesso à ficha por usuário autorizado deve continuar automático; não é necessário botão para revelar o endereço.

## Homologação mínima

Teste as duas contas, inclusive a tentativa de leitura de um chamado atribuído a outro supervisor e operações não autorizadas diretamente pela API. Teste a RPC de pendência com duas contas de supervisor distintas, status pendente/concluído, ocorrência, justificativa vazia e duas solicitações simultâneas para o mesmo atendimento. Apenas uma transição válida deve ser gravada. Confirme o arquivamento e a preservação do histórico. Teste a sessão, renovação e logout, e verifique o console do navegador para bloqueios CSP. Teste a carga com usuários concorrentes em ambiente exclusivo, sem dados reais.

## Limitações desta entrega

Os testes automatizados verificam o front-end usando uma API simulada. Não comprovam a segurança do banco remoto, as regras RLS, a concorrência, o desempenho real ou a renderização responsiva completa. A refatoração não implementa criptografia em nível de coluna, não altera o Supabase e não elimina todos os riscos de XSS. Revise os pontos que usam `innerHTML` e o escape de valores dinâmicos antes da produção.

## Perfis administrativos (6.2)

O administrador recebe acesso de leitura por RPCs com verificação explícita de perfil ativo e `search_path` fixo. A conta de superadministrador acessa contadores técnicos e a lista de administradores, não os endereços nem os atendimentos por essas RPCs. Nenhuma chave secreta é necessária no front-end. A conta técnica deve usar MFA; não é obrigatório nesta entrega. O índice único impede dois perfis de superadministrador no mesmo banco. Na versão 6.2, a criação e desativação pelo site ainda não estavam implementadas. Não confunda a conta técnica da aplicação com o proprietário do projeto Supabase, que tem poderes adicionais.

## Gerenciamento de contas (6.3)

A Edge Function valida o token com Auth mesmo com a verificação legada do gateway desativada; a origem CORS é configurável e não substitui autorização. As RPCs de provisionamento só são acessíveis por service_role. A RPC de edição valida o papel ativo, bloqueia alteração do superadmin e do próprio perfil, preserva um administrador ativo e grava auditoria sem senhas. A desativação bloqueia permissões no aplicativo pelo perfil ativo; não revoga automaticamente tokens de Auth. O cadastro usa senha inicial definida pelo administrador e e-mail confirmado sob sua responsabilidade. Oriente troca imediata pelo botão Alterar minha senha. Não há imposição automática da troca nem envio de e-mail. MFA administrativo recomendado, não imposto. O código servidor e SQL não integram este pacote público.

## 6.3.2 — Ficha de clientes
As RPCs de leitura administrativa revalidam o papel administrador ativo. Não há novos grants de leitura direta de endereços. `go4_address` preserva MFA conforme configuração e grava auditoria; supervisor continua restrito por `can_client` e RLS. Acesso administrativo é de leitura; cliente arquivado fica fora das novas consultas. Valide o acesso cruzado com contas distintas e dados sintéticos antes da produção.

## 6.3.3 — Execução de atendimentos

A migração 19 verifica no banco o perfil ativo, o responsável pelo atendimento, o escopo RLS equivalente, o arquivamento e as transições permitidas. Usa bloqueio de linha e grava o evento na mesma transação. Operacional não pode executar eventos de atendimentos; conserva as ações nas ocorrências. Teste também chamadas diretas a add_record_event e go51_return_pending por perfis incorretos, duas baixas simultâneas, tentativas sem justificativa e acesso a registros de outro supervisor. A migração não é distribuída no site público.

## 6.3.4 — Relatos de atendimento

A migração 20 mantém as verificações e bloqueios da 19. Marca somente novos relatos preenchidos de conclusão e fornece uma RPC de leitura limitada a 10 relatos de outros atendimentos do mesmo cliente, não arquivados, quando o usuário é o supervisor ativo responsável pelo chamado consultado. Não libera o restante do histórico de outros supervisores. Conclusões sem relato mantêm evento de auditoria; ocorrências continuam exigindo justificativa. Homologue a negativa de acesso usando um chamado de outro supervisor e uma conta desativada, e valide o acesso a visitas anteriores em um cliente de teste.

## 6.5 — Identidade visual

A função go65_branding publica somente os oito campos da marca; a tabela privada não tem privilégios diretos de anon/authenticated. A função go65_save_branding requer administrador ativo, valida JSON, cores, tamanhos, cabeçalho e dimensões PNG. Imagens aceitas na interface são reencodificadas para PNG até 192 px; não há SVG, URL de terceiros ou HTML fornecido pelo usuário. Identidade não é informação confidencial. A verificação 23B é estrutural; teste autorização no banco real.

## 7.0 — Inicialização

`go70_bootstrap()` é SECURITY INVOKER, não aceita parâmetros de identidade, exige o perfil ativo de auth.uid() e preserva RLS e grants das tabelas. O administrador e superadministrador utilizam as RPCs administrativas anteriores, que revalidam o papel. Nenhum endereço privado, e-mail de cliente ou token é acrescentado ao payload inicial. As métricas ficam apenas em memória. Verifique autorização de cada papel e rejeição de contas inativas e anon no banco de homologação; 24B verifica apenas metadados de segurança.

## 7.0.1 — Preferência de aparência

A única informação adicionada ao localStorage é a escolha local de tema (`light` ou `dark`), com chave por caminho da instalação. O modo automático remove a chave. Nenhum token, identificação de usuário, dado de cliente ou endereço é persistido. O campo legado `theme` da RPC de marca é ignorado para a aparência. As permissões do banco não foram modificadas.

## 7.0.2 — Localização e acesso

A alteração exige SELECT apenas de district para authenticated, sob a RLS já existente; demais campos privados continuam protegidos pela consulta autorizada. As RPCs administrativas preservam a validação de papel. O tema é inicializado pelo dispositivo e a escolha manual não é armazenada. Falhas de login apresentam códigos de suporte e encerram a sessão em memória; não há fallback que contorne a autorização.


## 7.0.3 — Agendamentos

O horário só pode ser criado/reagendado pelo Operacional ativo usando RPCs com validações de papel, registro e cliente. O Supervisor consulta seus atendimentos via RLS; o Administrador consulta por RPCs já restritas. A RPC antiga não permite criação de atendimentos sem horário. Não são concedidos privilégios de escrita direta ou acesso anônimo.
