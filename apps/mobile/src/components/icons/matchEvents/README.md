# Match Event Icons

Icones de eventos usados em graficos e controles da operacao de partida.

## Linha visual

- Desenho simples, legivel entre 20px e 40px.
- Preferir pictogramas esportivos de uma cor, sem textura, gradiente, sombra ou volume.
- A familia visual aprovada usa silhuetas pesadas e massas cheias, nao icones lineares finos.
- Usar cortes internos simples em branco apenas quando eles ajudarem a leitura do objeto.
- Usar `viewBox="0 0 48 48"` para todos os icones.
- Preferir shapes/paths preenchidos. Strokes so devem entrar quando forem intencionais e testados nos tamanhos pequenos.
- O icone normal recebe a cor por prop, geralmente a cor principal do time.
- Se o time nao tiver cor principal configurada, usar a cor principal resolvida pelo tema do app.
- Evitar muitos detalhes internos, porque o uso principal acontece dentro de marcadores pequenos do grafico.
- Nao embutir o contorno circular no SVG final; o container do app controla esse contorno.

## Prompt base de criacao

- Prompt reutilizavel: `ICON_GENERATION_PROMPT.md`.
- Ao criar novos icones por imagem, gerar primeiro uma prancha PNG de opcoes usando esse prompt.
- Depois de aprovado, separar o icone e converter para SVG/path.

## Excecoes

- Cartao amarelo: o contorno segue a cor do time/app, mas o cartao usa amarelo fixo `#FFD23C`.
- Cartao vermelho: o contorno segue a cor do time/app, mas o cartao usa vermelho fixo `#DF3D32`.

## Icones atuais

- `attack`: acao raiz de ataque.
- `defense`: acao raiz de defesa.
- `substitution`: acao raiz de substituicao.
- `pass`: passe simples.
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
2. Adicionar paths em `matchEventIconPaths.ts`.
3. Manter `viewBox="0 0 48 48"` e desenho baseado em massas preenchidas.
4. Testar nos tamanhos 20px, 30px e 40px antes de usar em tela.
