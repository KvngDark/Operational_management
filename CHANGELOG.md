# 7.0.3 — Data e hora dos agendamentos

- Data e hora obrigatórias para novos atendimentos, independentes da criação do registro. Ocorrências não exigem agendamento.
- Reagendamento de atendimentos abertos pelo Operacional, com evento de histórico e validação no banco.
- Horário de Brasília na listagem, painel, ficha de cliente, painel administrativo, detalhe e CSV; filtros por data agendada em Atendimentos.
- Registros antigos sem horário permanecem intactos. Login conserva duas chamadas e os perfis conservam suas permissões.
- 51 testes automatizados aprovados com API/DOM simulados (inclusive com fuso do dispositivo diferente). SQL não executado no Supabase real; sem teste visual em navegador.

# 7.0.2 — Cidade e bairro, tema e diagnóstico de login

- Cadastro, fichas, listagens e filtros exibem cidade/bairro; UF permanece somente no banco, sem apagar dados antigos.
- Tema inicial conforme o dispositivo, botão único sol/lua, sem persistência da escolha manual.
- Mensagens de acesso por etapa da autenticação/inicialização; não altera permissões dos perfis.
- Migração privada e diagnóstico de acesso somente leitura.
- 46 testes automatizados aprovados com API/DOM simulados. Não houve validação do SQL no Supabase real nem teste visual em navegador (Chromium indisponível no ambiente).

# 7.0.1 — Tema individual

- Tema automático acompanha a preferência do dispositivo; seleção Claro/Escuro/Automático no menu lateral de todos os perfis.
- Preferência local sem credenciais, sem RPC adicional e sem re-renderização do formulário.
- Identidade visual não controla o tema; campo SQL legado enviado com valor fixo apenas para compatibilidade.
- Menu adapta a tonalidade ao tema; prévia acompanha a escolha individual.
- 41 testes locais aprovados (API e DOM simulados); Chromium bloqueado pela política de navegação do ambiente.

# 7.0 — Desempenho do login (homologação)

- Base 6.5; módulos, campos personalizados, fluxos configuráveis e instalador foram suspensos.
- Login com duas chamadas de aplicação em condições normais: autenticação e uma RPC de inicialização por perfil, com projeções limitadas e RLS existente.
- Medição separada de autenticação e consulta inicial, em memória, e preconnect ao Supabase.
- Timeout HTTP inclui recebimento do corpo da resposta; URLs dos módulos/CSS atualizadas para 7.0.
- 36 testes locais com API simulada aprovados; SQL não executado no Supabase remoto, desempenho e concorrência ainda não medidos.

# 6.5 — Identidade visual

- Base restaurada 6.3.4, sem funções personalizadas.
- Configuração de nome, empresa, logotipo/favicon, cores de botões, menu, tema e boas-vindas. Prévia isolada e restauração do padrão.
- Leitura pública exclusivamente da marca; gravação restrita ao administrador ativo via RPC. Validação de texto, cores e PNG; nenhum recurso externo adicionado à CSP.
- 30 testes automatizados aprovados (API simulada). Chromium bloqueado por política do ambiente; SQL não executado no Supabase remoto.

# 6.3.4 — Relato opcional de atendimento

- Conclusão de atendimento com ou sem relato; motivo de pendência continua obrigatório.
- Relatos preenchidos ficam no histórico, com autor e data, e são consultáveis em visitas futuras por supervisores autorizados.
- Mantidas as permissões das ocorrências e a auditoria de conclusão.
- Migração privada 20 necessária antes de publicar.

# 6.3.3 — Execução de atendimentos pelo supervisor

- Supervisor responsável inicia, registra observações, informa pendência com motivo obrigatório e dá baixa com justificativa. Operacional mantém cadastro, distribuição, arquivamento e consulta de atendimentos; ocorrências mantêm as permissões anteriores.
- A migração privada 19 centraliza autorização, bloqueio de linha e histórico em add_record_event. A RPC go51_return_pending delega à mesma função.
- Status concluído não pode ser reaberto; observações adicionais são permitidas, como antes. Preservados os contatos, gráficos e painéis administrativos.
- 24 testes de frontend com API simulada aprovados. Sem execução no banco remoto.

# 6.3.2 — Carteira e ficha administrativa de clientes

- Administrador consulta clientes ativos (não arquivados), pesquisa por nome, telefone ou cidade, identifica o responsável pelo cadastro e abre ficha com contatos, endereço, gráficos e atendimentos paginados.
- Contadores por cliente calculados no banco; gráfico filtra a lista por status. O detalhe de atendimento tem atalho para a ficha.
- Supervisor abre ficha somente de cliente de atendimento próprio; consulta apenas seus atendimentos, sem novos direitos de escrita. Operacional mantém seus acessos. Superadmin não ganha acesso aos clientes.
- Migrações privadas 18A–18D. Mantida auditoria de acesso ao endereço, RLS, MFA configurado, sessão em memória e versionamento de assets. Nenhuma alteração de Edge Function.
- 22 testes frontend com API simulada; banco remoto não homologado.

# 6.3.1 — Atualização de interface administrativa

- Versionamento das URLs dos módulos e estilos para evitar mistura com arquivos em cache de versões anteriores.
- Atalho direto de cadastro de usuários no painel inicial do administrador e de administradores no painel técnico.
- Indicador 6.3.1 no login e no painel. Nenhuma alteração de SQL ou Edge Function.

# 6.3 — Gerenciamento de contas e dashboard visual

- Superadministrador cadastra, edita e desativa administradores; administrador cria e gerencia administradores, operacionais e supervisores.
- Cadastro Auth exclusivamente por Edge Function, com JWT validado e papel ativo revalidado no banco.
- Edição auditada de nome, função e situação; sem exclusão definitiva, sem alteração do superadmin, sem autoedição de privilégios e com proteção do último administrador ativo.
- Gráficos de rosca e barras de status, filtros interativos, atividades e painéis individuais. Sem dependências externas.
- Alteração da própria senha no site; senha inicial exige 12 caracteres e confirmação de e-mail pelo responsável. Não há troca obrigatória automática nem convite por e-mail.
- Migrações privadas 17A–17G e Edge Function; não publicar backend no GitHub Pages.
- 18 testes frontend + 5 testes do handler com API simulada. Banco real e navegador não homologados.

# 6.2 — Fase 2, etapas 6.0 a 6.2

- Perfis administrador e superadministrador, com RPCs administrativas separadas.
- Painel técnico e lista de administradores.
- Dashboard geral de atendimentos e dashboard individual por funcionário, com contadores de criação, atribuição e ações.
- Pesquisa de funcionários, paginação, filtro de status e detalhes com histórico.
- Área inicial de configurações (sem edição nesta etapa).
- Migrações 16A–16H, distribuídas separadamente; criação de contas ainda via Supabase.
- Instalação por empresa, sem banco compartilhado.
- 13 testes com API simulada; homologação remota pendente.

# Histórico de versões

## 5.1.0 — Motivo da pendência

- Supervisor pode retornar somente seus próprios atendimentos em andamento para pendente.
- Motivo obrigatório, até 2000 caracteres; o evento de status conserva autor, motivo, data e estados anterior e novo.
- RPC específica com autorização no banco, bloqueio de linha e atualização atômica do histórico.
- As demais permissões permanecem inalteradas. Requer a migração privada 14, após 13A–13D.

## 5.0.0 — Refatoração modular

- Separação do HTML, CSS e JavaScript em módulos com importações explícitas.
- Estado compartilhado centralizado e manipuladores de eventos nomeados.
- Configuração pública centralizada, incluindo limites e prefixo de homologação.
- CSP sem permissão de scripts inline.
- Documentação de arquitetura, manutenção e segurança.
- Testes automatizados com Node.js e respostas simuladas, sem dependências.
- Preservadas as funcionalidades e restrições de homologação da versão 4.3. Não foram aplicadas mudanças ao Supabase remoto.

## 4.3 — Controle de permissões

Operacional administra os cadastros e registros; supervisor consulta somente atendimentos atribuídos. Remoção lógica com justificativa e auditoria.

## 4.2 — Busca por cidade

Filtros de cidade e UF, serviços em aberto e atalho de chamados na mesma cidade.
