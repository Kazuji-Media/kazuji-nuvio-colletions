# Capas infantis

Família independente para Infantil: Todos e sete subgêneros. Não altera gêneros gerais, manifesto global, README ou integração do aplicativo.

As 16 imagens estão em `assets/covers/infantil/`. O `manifest.json` dessa pasta usa caminhos relativos à própria pasta, labels em pt-BR e campos `normal` (sem nome) e `focus` (com nome). Todas são PNG RGB de 1672 × 941 pixels, aproximadamente 16:9. O conjunto ocupa aproximadamente 31,9 MiB; não foi recomprimido nem redimensionado.

## Direção e procedência

Artes geradas exclusivamente com a ferramenta embutida `image_gen`. Robô original simpático coral, amarelo e roxo, textura de papel, divisão diagonal turquesa/amarelo, ondas coloridas na base e tipografia branca arredondada à esquerda. Personagem inteiro à direita, com acessórios diferentes por gênero.

`animacao-focus.png` é uma cópia byte a byte da referência aprovada `infantil-animacao-robo-original-preview-v1.png`, recebida de `/home/joao-pimenta/.local/state/t3-idea-flow/collections-348bd18a/`. O manifesto registra seu SHA-256. Cada variante normal foi gerada usando sua imagem em foco como alvo, pedindo apenas remoção do título e preservação de personagem, pose, enquadramento, paleta e cenário. Não houve edição raster por CLI/Python nem uso de personagens de terceiros.

## Conjunto de prompts utilizado

Base das sete novas capas em foco: criar capa infantil irmã da referência aprovada, preservando identidade do robô original e estilo de papel recortado; corpo inteiro à direita com margens; turquesa à esquerda e amarelo-claro à direita separados diagonalmente; ondas coloridas na base; somente o título indicado em branco, negrito arredondado, legível em miniatura; PNG horizontal 1672 × 941; sem texto extra ou logos.

| ID | Label / título na imagem | Contexto adicionado ao prompt |
| --- | --- | --- |
| todos | Todos / TODOS | Robô apresentando símbolos de cinema, bússola, música e magia. |
| animacao | Animação / ANIMAÇÃO | Referência aprovada preservada, robô com claquete e estrelas. |
| aventura | Aventura / AVENTURA | Chapéu de explorador, mochila, mapa, bússola e montanhas. |
| comedia | Comédia / COMÉDIA | Robô rindo com gravata-borboleta roxa, três bolas de malabarismo e confetes. |
| fantasia | Fantasia / FANTASIA | Chapéu e capa de mago, varinha de estrela, castelo e brilhos. |
| ficcao-cientifica | Ficção científica / FICÇÃO CIENTÍFICA | Capacete de astronauta transparente, propulsor roxo, foguete, planeta e estrelas; título em duas linhas. |
| documentarios | Documentários / DOCUMENTÁRIOS | Naturalista com lupa, folha, borboleta, globo e samambaia; título em uma linha. |
| musicais | Musicais / MUSICAIS | Robô dançando, microfone, fones de ouvido, notas musicais e pandeiro. |

Prompt das variantes normais, aplicado separadamente a cada capa: “Remove ONLY the white [TITLE] lettering from left, seamlessly restoring turquoise paper texture. Preserve everything else exactly: robot, pose, accessories, colors, framing, background and waves. Same 1672x941 landscape PNG. No text.”

## Validação e limites

- Oito categorias, dois arquivos por categoria, 16 PNGs com assinatura e CRC de todos os chunks válidos; dimensões iguais em todos os pares.
- Caminhos relativos existentes e labels corretos; referência aprovada preservada byte a byte.
- Inspeção visual individual das gerações e revisão de todos os pares em galeria a 320 px: sem cortes do robô, sem sobreposição com os títulos e com acentos corretos. Documentários tem a menor tipografia por ser o título mais longo, ainda legível nessa revisão.
- Edição generativa preserva a composição visual, mas não garante igualdade pixel a pixel fora do texto: podem existir variações finas de textura e contorno entre normal e foco.
- Nenhum script permanente foi adicionado. A rotina pontual de cópia e validação foi executada com sucesso; ela leu os PNGs e escreveu somente metadados, sem processar imagens.
- Não houve integração ou teste no app/dispositivo. Assets prontos para revisão independente; sem commit, push ou PR nesta etapa.

## Prévia das capas em foco

![Todos](../assets/covers/infantil/todos-focus.png)
![Animação](../assets/covers/infantil/animacao-focus.png)
![Aventura](../assets/covers/infantil/aventura-focus.png)
![Comédia](../assets/covers/infantil/comedia-focus.png)
![Fantasia](../assets/covers/infantil/fantasia-focus.png)
![Ficção científica](../assets/covers/infantil/ficcao-cientifica-focus.png)
![Documentários](../assets/covers/infantil/documentarios-focus.png)
![Musicais](../assets/covers/infantil/musicais-focus.png)
