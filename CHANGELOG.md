# Histórico de versões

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
