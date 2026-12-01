# INTEGRA: stack e plano de etapas

Decisão de 13/11/2026: sair de Laravel + Filament e usar uma stack que rode na **Vercel**.
Mudança de concepção de 01/12/2026: projetos e financeiro **entram por importação de PDF**, sem cadastro manual (ver `IMPORTACAO.md`).

## Stack

| Camada | Escolha |
|---|---|
| Aplicação e telas | Next.js (TypeScript, App Router), hospedado na Vercel (região São Paulo) |
| Estilo | Tailwind com os tokens de `tokens.css`; componentes acessíveis (shadcn/ui); fonte Inter empacotada no projeto, sem CDN |
| Banco | PostgreSQL do Supabase (região São Paulo), com migrations em SQL versionadas |
| Login | Supabase Auth (e-mail e senha, confirmação de e-mail, recuperação, MFA TOTP na 2ª etapa) |
| Arquivos | Supabase Storage, bucket privado, envio direto por URL assinada (inclui os PDFs da importação) |
| Leitura de PDF | Biblioteca de PDF em Node, no servidor, com extração de texto por posição; regras fixas porque o layout é sempre o mesmo |
| CAPTCHA | Cloudflare Turnstile, validado no servidor |
| E-mail | SMTP configurado no Supabase: Gmail com senha de app no teste, depois servidor da ONG |
| Permissões e auditoria | Tabelas próprias; checagem no servidor; RLS ligado e fechado como segunda barreira |
| Testes | Playwright (telas, larguras, rolagem horizontal), testes das regras de permissão e testes da leitura dos PDFs com os 2 arquivos de exemplo |

O que **não** vem pronto e é código nosso: estados da conta, bloqueio por tentativas, restrição ao domínio institucional, matriz de permissões com alcance por linha, auditoria, **leitura e conferência dos PDFs** e exportações. As regras estão em `REGRAS-CONTA.md`, `SEGURANCA.md` e `IMPORTACAO.md`.

## Entrega do código

O sistema vive em um repositório GitHub novo (por exemplo `integra`), ligado à Vercel: cada alteração enviada gera uma versão de teste, e a `main` publica. Não é preciso rodar nada localmente nem receber zip. O repositório `integra-telas` continua como referência visual.

## Etapas

0. **Contas e ambientes:** Vercel, dois projetos Supabase (teste e produção), Turnstile, SMTP, repositório.
1. **Projeto base:** Next.js + Tailwind com os tokens, primeira publicação na Vercel.
2. **Banco:** tabelas de usuários e estados, perfis, permissões, auditoria e aceite dos termos; **tabelas de importação, projetos, núcleos, turmas, cargos de RH, orçamento, cotações e fornecedores** (ver `IMPORTACAO.md`, seção 5); RLS fechado; administrador inicial.
3. **Cadastro e login:** cadastro com CAPTCHA e domínio, confirmação de e-mail, login com contagem de tentativas, recuperação de senha, telas de espera, rejeitada, bloqueada e inativa.
4. **Painel do administrador:** cadastros pendentes, usuários, perfis e permissões (com a nova linha "Importação de projetos"), configurações de acesso, auditoria, minha conta.
5. **Importação de projetos:** envio dos 2 PDFs, leitura, conferências automáticas, tela de revisão, confirmação e histórico de importações. Nesta etapa só com **dados de exemplo, no ambiente de teste**.
6. **Módulo Projetos:** consulta e edição dos dados importados (conforme a matriz), equipe do projeto, dashboard, relatórios com exportação.
7. **Testes e revisão de segurança:** checklist do `SEGURANCA.md`, incluindo a tentativa direta ao endpoint de login e testes com PDFs adulterados.
8. **2ª etapa:** 2FA e módulo Financeiro (consulta e edição dos itens do orçamento, aditivos, remanejamentos, repasses). **Importar dado financeiro real só depois do 2FA.**

## Módulo Financeiro (protótipo recebido em 13/11/2026)

O arquivo `financeiro/index.html` (aplicativo único, sem dependências) cobre dashboard geral, rubricas com semáforo, gastos mensais, aditivos e remanejamentos, fornecedores, repasses e histórico de alterações. Está embutido na tela `telas/financeiro.html`, dentro da moldura do INTEGRA, com acesso por perfil. É a base funcional para o módulo na 2ª etapa. Limitações conhecidas:

- Dados só no navegador (`localStorage`); no sistema real passam para o Postgres do Supabase.
- Tem o próprio cadastro de projetos, separado do cadastro do INTEGRA. **Com a nova concepção, esse cadastro sai**: o orçamento e as rubricas vêm da importação da planilha de cotações e se ligam ao projeto importado (uma única tabela de projetos). As telas de cadastro manual do protótipo devem virar edição.
- Sem login, perfis, auditoria do INTEGRA nem 2FA; o histórico mostra "Usuário". Perfis só de consulta ainda veem os botões de edição.
- Visual próprio (cores e fonte do protótipo), ainda fora da paleta aprovada e sem a revisão de acessibilidade (WCAG 2.2 AA) das demais telas.
- Sem integração com o Conta Azul.
- Revisar escape de texto e regras de cálculo antes de entrar dado real.

## Pendências de decisão

- Plano pago do Supabase e da Vercel (confirmar preços e se há condição para ONG).
- Domínio institucional e e-mail definitivos da ONG.
- Hook de verificação de senha do Supabase disponível no plano escolhido (ver `SEGURANCA.md`, parte 2).
- Padrão de permissões da linha "Importação de projetos" e regra de reimportação (ver `IMPORTACAO.md`, seções 6 e 8).
- Limites de tempo e tamanho de processamento do PDF no plano da Vercel.
