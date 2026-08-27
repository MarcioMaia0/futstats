# Match Event Icons

Icones de eventos usados em graficos e controles da operacao de partida.

## Linha visual

- Desenho simples, geometricamente legivel entre 20px e 40px.
- Preferir pictogramas de uma cor, sem textura, gradiente, sombra ou volume.
- Usar `viewBox="0 0 48 48"` para todos os icones.
- Usar `strokeLinecap="round"` e `strokeLinejoin="round"`.
- O traco deve escalar com o tamanho do icone.
- O icone normal recebe a cor por prop, geralmente a cor principal do time.
- Se o time nao tiver cor principal configurada, usar a cor principal resolvida pelo tema do app.
- Evitar muitos detalhes internos, porque o uso principal acontece dentro de marcadores pequenos do grafico.

## Excecoes

- Cartao amarelo: o contorno segue a cor do time/app, mas o cartao usa amarelo fixo `#FFD23C`.
- Cartao vermelho: o contorno segue a cor do time/app, mas o cartao usa vermelho fixo `#DF3D32`.

## Icones atuais

- `shot`: pe chutando bola, com linhas curtas de movimento.
- `goal`: bola estufando a rede, mais importante que mostrar apenas uma trave.
- `foul`: apito/impacto, sem gesto agressivo.
- `save`: luva bloqueando ou alcancando a bola.
- `dribble`: jogador simples conduzindo a bola.
- `possession`: bola com setas circulares, para botao de troca de posse.
- `card-yellow`: cartao amarelo.
- `card-red`: cartao vermelho.
- `all`: conjunto neutro para filtro "Todos".

## Como adicionar um novo icone

1. Adicionar o nome no tipo `MatchEventIconName`.
2. Criar o desenho em `renderMatchEventIconPath`.
3. Manter o mesmo `viewBox`, regras de cor e espessura.
4. Testar nos tamanhos 20px, 30px e 40px antes de usar em tela.
