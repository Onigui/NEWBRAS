# Sprites das miniaturas (partida em 2.5D)

Os sprites dos jogadores saem de um boneco genérico, sem rosto (o Y Bot do Mixamo), e das animações de futebol do Mixamo (o pacote "Soccer Game Pack"), renderizados no Blender.

- **Licença:** personagens e animações do Mixamo podem ser usados de graça em jogo vendido. Só não pode distribuir os arquivos originais (FBX). Por isso eles **nunca entram no repositório**: ficam no computador do dono, em `Downloads\newbras-privado\mixamo\`. No jogo vão só as imagens já renderizadas (`apps/web/public/sprites`).
- **O que sai:** por câmera (TV e do alto), duas folhas: "linha" (jogadores) e "goleiro". Cada folha tem a base (sombreada, uniforme branco) e a máscara (vermelho = camisa, verde = calção, azul = meias). O jogo pinta a folha com as cores de cada time uma vez por partida.
- **Direções:** só de 0 (de frente para a câmera) a 4 (de costas), passando pela direita; as outras são o espelho.

## Como gerar de novo

```bash
pip install bpy --break-system-packages   # o Blender como biblioteca do Python
unzip "Soccer Game Pack.zip" -d /tmp/mixamo/pack
ANIMS="parado=offensive idle:4,correr=jog forward:8,passe=kick soccerball:6,chute=soccer penalty kick:8,dominio=receive soccerball:5,cabeceio=header soccerball:7,carrinho=soccer tackle:7,queda=soccer trip:7,caido=fallen idle:1,levantar=standing up:5,lateral=throw in:6,gParado=goalkeeper idle:4,gMergulhoA=goalkeeper diving save:9,gMergulhoB=goalkeeper diving save (2):9,gAgarra=goalkeeper catch:6,gAgarraAlto=goalkeeper catch (2):7,gSaida=goalkeeper body block:7,gChutao=goalkeeper drop kick:7,gArremesso=goalkeeper overhand throw:7,gPerde=goalkeeper miss:8"
MIXAMO=/tmp/mixamo/pack python3 ferramentas/sprites/render.py /tmp/sprites/full tv,alto "$ANIMS"
python3 ferramentas/sprites/montar.py /tmp/sprites/full apps/web/public/sprites
```

Leva uns 35 minutos em 2 núcleos (64 amostras por quadro, com redutor de ruído). `ENCURTAR` (padrão 0,84) é o comprimento dos braços. O "nome=arquivo:quadros" escolhe a animação do pacote e quantos quadros dela vão para a folha. As elevações das câmeras (21° na TV e 55° do alto) ficam em `render.py` e precisam bater com `apps/web/src/partida/camera25d.ts`.

## Sprites do Gemini

As folhas geradas no Gemini (5 linhas de direção, uniforme em cores chave: camisa magenta, calção ciano, meias amarelas) viram uma folha do jogo com:

```bash
python3 ferramentas/sprites/gemini.py "<pasta com 01-parado.png ... 07-goleiro.png>" apps/web/public/sprites
```

Ela gera `gemini-base.webp`, `gemini-mascara.webp` e `gemini.json`. Para uma folha nova, acrescente o arquivo, o número de quadros e a duração em `FOLHAS`, no começo do script.
