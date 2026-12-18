# Prompt base para novos icones de eventos

Use este prompt quando precisar gerar novos icones esportivos em PNG para depois converter/separar em SVG.

## Referencia visual

Usar como referencia principal a prancha `icon_black.jpg` e a prancha PNG aprovada de `attack/defense` gerada em 2026-08-28.

Estilo aprovado:

- pictograma esportivo preto solido;
- silhuetas pesadas, com massas cheias;
- cortes internos simples em branco apenas quando ajudarem a leitura;
- detalhes suficientes para reconhecer o objeto, mas sem excesso;
- linguagem de sinalizacao esportiva, nao icone linear;
- fundo branco limpo;
- sem gradiente, sombra, textura, volume, 3D ou cinza;
- sem contorno circular dentro do icone final;
- se houver circulo no preview, ele serve apenas para simular o container do app;
- cada icone deve funcionar bem quando recortado e usado entre 20px e 40px.

## Prompt reutilizavel

```text
Use case: logo-brand
Asset type: FUTSTATS match event icon concept sheet
Input image: use the provided reference image as the strict visual style reference.
Primary request: Create standalone sports pictogram icons for the following FUTSTATS match event concepts: <LISTAR_CONCEITOS>.
Style/medium: bold black vector-like sports pictograms, thick filled silhouettes, simple internal white cutouts, clean white background, matching the provided reference sheet style.
Composition/framing: arrange the icons in a clean grid. Each icon must be centered inside its own large empty white square area with generous margin for cropping. Do not draw circular outer borders around the final icons. Do not include app container rings. Do not put text inside the icons.
Visual language: use solid black shapes, heavy silhouette forms, recognizable futsal/soccer objects and actions, with a small number of white negative-space cuts when needed. The icons should look like they belong to the same family as the reference icons for shot, goal, foul, save, dribble, possession and cards.
Constraints: no thin line icon style, no outline-only drawings, no gray, no color, no gradients, no shadows, no texture, no 3D, no photorealism, no watermark, no decorative background. Keep every icon simple and legible at small sizes.
Avoid: generic app icons, corporate dashboard icons, abstract arrows without football context, excessive detail, multiple colors, circular borders baked into the icon.
```

## Como preencher `<LISTAR_CONCEITOS>`

Exemplo:

```text
Attack: futsal boot driving the ball forward; player advancing with ball; ball trajectory toward goal.
Defense: goalkeeper glove blocking the ball; defender blocking lane; shield with ball stopped.
```

## Regras para aplicar no app

1. Gerar primeiro em PNG como prancha de opcoes.
2. Escolher visualmente com o usuario.
3. Separar o icone aprovado.
4. Converter para SVG/path.
5. Remover qualquer contorno externo do SVG.
6. Adicionar o nome no tipo `MatchEventIconName`.
7. Adicionar os paths em `matchEventIconPaths.ts`.
8. Garantir que a cor venha por prop do componente, usando a cor principal do time ou fallback do app.
9. Testar em 20px, 30px e 40px antes de usar em tela.

