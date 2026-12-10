# Segurança e homologação

- O navegador usa apenas a URL e a chave **publicável** do Supabase. Nenhuma chave secreta ou senha é incluída.
- O site deve ser publicado em HTTPS, com certificado válido. As consultas ao Supabase continuam em HTTPS.
- A Content Security Policy restringe scripts à mesma origem (`script-src 'self'`) e conexões à URL do Supabase. A permissão de scripts inline foi removida. `style-src` ainda permite estilos inline existentes, necessários ao layout; isso não autoriza scripts inline.
- A sessão e os endereços consultados permanecem no estado em memória. O logout e a navegação aplicam a limpeza existente; o encerramento por inatividade continua configurado em 15 minutos.
- As verificações do front-end não substituem o RLS, os privilégios de coluna, RPCs e auditoria no PostgreSQL. A migração 4.3 precisa estar instalada e validada antes da utilização.
- A aplicação mantém restrições de homologação com prefixo `[TESTE GO]`. Use somente dados fictícios. As proteções de front-end não constituem, sozinhas, uma barreira para impedir gravações reais feitas diretamente na API.
- Antes de utilizar dados reais, revogue quaisquer chaves secretas anteriormente expostas, desabilite cadastro público quando não necessário, teste RLS e funções com usuários distintos, habilite backup/recuperação e valide o tratamento de dados conforme as regras aplicáveis.
- O acesso à ficha por usuário autorizado deve continuar automático; não é necessário botão para revelar o endereço.

## Homologação mínima

Teste as duas contas, inclusive a tentativa de leitura de um chamado atribuído a outro supervisor e operações não autorizadas diretamente pela API. Confirme o arquivamento e a preservação do histórico. Teste a sessão, renovação e logout, e verifique o console do navegador para bloqueios CSP. Teste a carga com usuários concorrentes em ambiente exclusivo, sem dados reais.

## Limitações desta entrega

Os testes automatizados verificam o front-end usando uma API simulada. Não comprovam a segurança do banco remoto, as regras RLS, a concorrência, o desempenho real ou a renderização responsiva completa. A refatoração não implementa criptografia em nível de coluna, não altera o Supabase e não elimina todos os riscos de XSS. Revise os pontos que usam `innerHTML` e o escape de valores dinâmicos antes da produção.
