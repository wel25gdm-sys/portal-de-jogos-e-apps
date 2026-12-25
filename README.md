# MUNDO APP

Loja web de jogos e aplicativos estilo Play Store, criada por Daniel.
Descubra. Jogue. Explore. Um universo de jogos e aplicativos para você se divertir!
Mora no endereço próprio: https://portal-de-jogos-e-apps.onrender.com

- Vitrine com busca, filtro Tudo/Jogos/Apps, categorias, carrossel de
  destaques, Em alta, Patrocinados e Radar de Vagas de Destaque.
- Conta gratuita de desenvolvedor (nome, e-mail e senha) com área
  individual: enviar jogo/app (Base, Destaque 7 ou 30 dias via Pix, entra
  como Pendente), acompanhar status e editar/excluir só os próprios
  projetos. Edição de projeto aprovado volta para Pendente. Recuperação de
  senha por código mostrado uma vez no cadastro (o ADM também gera código).
  Visitantes usam a vitrine sem cadastro.
- Painel ADM só pelo endereço separado `/?adm=1` (ou `/adm`), acesso
  exclusivo do Daniel (e-mail fixo + senha dele; desenvolvedor/visitante
  não entra). Controle total: painel inicial com números reais, busca,
  editar qualquer projeto, aprovar/rejeitar/pausar/destaque/Pix/testado,
  avaliações, reportes, desenvolvedores (bloquear, código de recuperação,
  excluir conta mantendo ou excluindo os projetos), preços/Pix/vagas,
  backup/restaurar, trocar senha e botão Instalar painel ADM.
- Olhinho mostrar/ocultar em todos os campos de senha (ADM e contas).
- Catálogo inicial (Raposa Aventureira e Coroa de Ouro) permanente no código.
- Contas/envios/avaliações/reportes/ajustes/senhas (só hash) em `data.json` no servidor, com
  backup exportável/importável no ADM. No plano grátis da Render, um
  reinício pode apagar o arquivo — por isso o backup existe.
- Capa de compartilhamento 1200x630 e ícones derivados da imagem de
  referência oficial do Daniel por `gerar-capa.py`, embutidos
  em base64 em `cover.js`; ícones em `icons.js`.

## Rodar

```bash
npm start   # sem dependências, só Node >= 18
```

## Render (plano Free)

- Web Service, repositório `wel25gdm-sys/portal-de-jogos-e-apps`, branch `main`
- Build Command: `npm install`
- Start Command: `npm start`
- Sem variáveis de ambiente; a porta vem de `process.env.PORT`.
