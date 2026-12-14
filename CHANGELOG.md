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
