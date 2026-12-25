# Portal de Jogos & Apps

Loja web de jogos e aplicativos estilo Play Store, criada por Daniel.
Mora no endereço próprio: https://portal-de-jogos-e-apps.onrender.com

- Vitrine com busca, filtro Tudo/Jogos/Apps, categorias, carrossel de
  destaques, Em alta, Patrocinados e Radar de Vagas de Destaque.
- Criadores enviam jogo/app (Base, Destaque 7 ou 30 dias via Pix) e o item
  entra como Pendente.
- Painel ADM só pelo endereço separado `/?adm=1` (ou `/adm`), com login por
  e-mail + senha criada no primeiro acesso dentro do painel.
- Catálogo inicial (Raposa Aventureira e Coroa de Ouro) permanente no código.
- Envios/avaliações/reportes/ajustes/senha em `data.json` no servidor, com
  backup exportável/importável no ADM. No plano grátis da Render, um
  reinício pode apagar o arquivo — por isso o backup existe.
- Capa de compartilhamento 1200x630 gerada por `gerar-capa.py` e embutida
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
