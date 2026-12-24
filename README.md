# Portal de Jogos & Apps — endereço próprio

Porta de entrada com identidade do **Portal de Jogos & Apps**, criado por **Daniel**:
jogos e aplicativos para jogar no celular.

Este serviço serve a capa de compartilhamento (1200x630), o título e a descrição
verdadeiros para a prévia do link, e leva o visitante ao Portal.
Parâmetros são preservados: `/?adm=1` vai para o Portal com `?adm=1`.
Robôs de prévia (WhatsApp, Facebook, Telegram etc.) recebem a página com os
metadados; pessoas são redirecionadas direto. `/?previa=1` mostra a página de entrada.

## Rodar

```bash
npm start
```

Sem dependências. A capa é gerada por `gerar-capa.py` e embutida em base64 em
`cover.js` (o repositório só tem arquivos de texto).

## Render (plano gratuito)

- Tipo: Web Service
- Nome: `portal-de-jogos-e-apps`
- Build Command: `npm install`
- Start Command: `npm start`
