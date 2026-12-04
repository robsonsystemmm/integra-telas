# INTEGRA – Integração de Projetos, Pessoas e Recursos

Sistema web de uma ONG: porta de entrada (login e controle de acesso) para os módulos **Projetos** e **Financeiro**, com **RH** só como quadro de cargos previsto. Totalmente responsivo (mobile first, WCAG 2.2 AA). Idioma de tudo (telas, textos, commits, conversa): **português do Brasil**.

## Situação atual
- Existe um **protótipo estático em HTML** (pasta `telas/`), usado para validar telas e regras. Ele **não é o sistema final**: serve de especificação.
- O sistema real será feito em **Next.js (Vercel) + Supabase (Postgres, Auth, Storage)**. Reaproveitar `tokens.css`/`components.css` (cores, fonte, componentes) na interface final.
- Os cenários de teste e os projetos de demonstração do protótipo viram os **casos de teste do backend**.

## Decisões de arquitetura
- **Todas as regras de negócio acontecem no backend** (banco, gatilhos, funções, RLS e funções de servidor). A tela só coleta e mostra; qualquer validação no navegador é só aviso ao usuário.
- Permissão **negada por padrão**, sempre validada no servidor, por regras de acesso por linha (RLS).
- Migrações SQL versionadas no repositório; dois projetos no Supabase (teste e produção). Em produção, migração só com conferência de uma pessoa.
- Segredos (chave de serviço do Supabase, senha de e-mail) só em variáveis de ambiente, nunca no código. Repositório do sistema real é **privado** e **sem dados reais**.
- Vite/Tailwind compilado, sem CDN. Fonte Inter. Alvos de toque de 44 px; breakpoints 640 e 1024.
- CAPTCHA: Cloudflare Turnstile. E-mail por Gmail (senha de app) por enquanto; depois servidor próprio da ONG.
- 2FA fica para a 2ª etapa (antes de dado financeiro real).

## Fluxo de acesso
Cadastro público (nome, e-mail, setor informado, telefone opcional, senha) com CAPTCHA, restrito ao domínio institucional configurável (gmail.com só para testes) + exceções por e-mail.
Estados da conta: pendente de autorização → aguardando perfil → ativo; também bloqueado, inativo, rejeitado.
Etapas: cadastro → confirmação de e-mail por link → autorização do administrador → atribuição de perfil.
Recuperação de senha pelo próprio e-mail, sem aprovação do administrador. "Lembrar-me" incluído.
Login: mensagens de erro genéricas; CAPTCHA a partir da 3ª tentativa errada; bloqueio por tentativas só é desfeito por um administrador. Mínimo de 2 administradores ativos.
Quem sai da ONG tem a conta inativada pelo Administrador do Sistema, com motivo e justificativa.

## Permissões
- Permissão efetiva = perfil + ajuste individual. Ações: Visualizar, Criar, Editar, Excluir, **Exportar** (ação própria da matriz). Novas ações (ex.: Aprovar) entram sob pedido.
- Alcance por linha: **Meus projetos** ou **Todos os projetos**. Só quem tem "Todos" cria projetos e atribui equipe (Responsável/Equipe). Estar no projeto não dá acesso ao financeiro dele.
- Cada projeto tem Responsável(is) e equipe; pode haver mais de um Responsável.
- Módulos da matriz: Acesso (Usuários, Perfis e permissões, Configurações de acesso, Auditoria), Projetos (Cadastro, Estruturação, Execução, Prestação de contas, Equipe do projeto), Financeiro (Orçamento, Lançamentos, Relatórios).
- 6 perfis: Administrador do Sistema (vê tudo, só consulta em projetos e financeiro), Gestor de Acessos, Coordenação de Projetos, Equipe de Projetos, Financeiro, Visualização Geral (definida ao atribuir; sem Exportar). Mais o perfil Personalizado. Protegidos: Administrador e Gestor de Acessos. **Ninguém altera o próprio perfil.**

## Auditoria e LGPD
Registro de quem, quando, valor antigo e novo; retenção de 5 anos; tabela que ninguém edita. Termos de uso e privacidade. Beneficiários incluem menores de idade: região Brasil nos serviços e cuidado extra com dados pessoais.

## Importação de projetos (núcleo do sistema)
Não há cadastro manual como caminho principal: o projeto nasce da importação, o operador revisa e só então grava. Há também um botão "Cadastrar projeto" na tela Importar projeto para os casos em que for preciso cadastrar na mão.
- Entradas: **2 PDFs da mesma proposta** (Projeto Técnico Pedagógico + Planilha de Custos, sempre juntos e no mesmo formato) **ou** o **Excel modelo** de 14 abas (`modelos/`). Leitura dos PDFs por regras (sem IA); modelo de aceitação em `modelos/aceitacao-pdf.json` + `verificar_pdf.py`.
- O conteúdo é separado em Projeto, Financeiro e RH. Textos longos (objetivos, metodologia, justificativas) são extraídos e editáveis.
- Conferências automáticas: **erros bloqueiam a confirmação; alertas o operador decide/corrige**. Principais: soma dos itens = repasse; repasse = GND3 + GND4; quantidade × unitário = total; vagas (modalidades = turmas = público direto); núcleos; carga horária; vigência = estruturação + execução; público indireto = 2 × direto; proposta e CNPJ do proponente válidos.
- Duplicidade: mesmo número de proposta ou mesmo arquivo (hash) é bloqueado. Reimportação de versão corrigida não sobrescreve em silêncio (etapa futura).
- Detalhes: `IMPORTACAO.md`, `CAMPOS.md` (PDF → tabela e coluna), `PADRAO-IMPORTACAO.md`.

## Distribuição de itens
Materiais, uniformes, **serviços** e divulgação são distribuíveis por cidade → núcleo → turma. A turma **não** confirma o recebimento. Saldo = total − soma distribuída, **nunca negativo**; o total de um item **nunca pode ficar abaixo do já distribuído** (regra no banco, dentro da transação). Remover saída devolve o saldo. Sempre dentro de um projeto escolhido. Ver `IMPORTACAO.md` §12.

## Relatórios
Escolhe-se primeiro o projeto, depois o relatório. 57 relatórios (Projetos, Distribuição, Financeiro, RH), cada um com exportação em **PDF e Excel**, permissão por grupo e filtros. Ver `RELATORIOS.md`. No sistema real são consultas no servidor já filtradas pelo alcance da pessoa, com a exportação registrada na auditoria. Horas na execução e custo por hora de aula são **estimativas** e avisam disso.

## Dados de demonstração
Projeto real de exemplo 028029/2026 (ECOAR) e 3 fictícios (990001, 990002, 990003/2026) em `relatorios-integra-dados.js`; saídas de demonstração em `distribuicao-demo.js`. No sistema real não existem. **Não colocar dados reais de proponentes no repositório.**

## Estrutura do protótipo
`telas/` (HTML), `tokens.css`, `components.css`, `admin.css`, `importacao.css`, scripts `*.js`, `modelos/` (Excel e PDF modelo, gerador e verificador), `mapa-de-telas.html`. Documentos: `STACK.md`, `SEGURANCA.md`, `RESPONSIVIDADE.md`, `REGRAS-CONTA.md`.

## Decisões ainda em aberto
1. A revisão da importação pode adicionar/remover itens do orçamento? (recomendado: não na 1ª versão)
2. Quem pode baixar os modelos de importação? (recomendado: só quem importa)
3. Exigir a versão do modelo no Excel importado? (recomendado: sim)
4. Aceitar Excel para projeto sem PDF do Transferegov? (recomendado: sim, marcado "sem PDF de origem")
5. Visualização Geral pode exportar? (recomendado: não)
6. RH: módulo próprio e ações na matriz de permissões?

## Próximos passos
Criar os projetos no Supabase (teste e produção) e no Vercel; gerar as migrações SQL por fatias (acesso → projetos → financeiro e RH → distribuição → importação → auditoria) com as regras já no banco; depois o Next.js lendo o banco, na ordem login e acesso, importação e revisão, distribuição, relatórios.

## Como trabalhar neste projeto
- Responder e escrever tudo em português do Brasil, de forma direta.
- Mudanças pequenas e testadas; antes de dar algo como pronto, rodar o teste (cenários do protótipo viram testes automatizados).
- Não alterar o que já funciona ao acrescentar algo novo (ex.: relatórios novos ficam em arquivo separado).
- Nunca versionar chaves, senhas ou dados reais.
