🔴 SENSI.AI

Gerador Inteligente de Sensibilidade para Free Fire com Gemini Cloud

O SENSI.AI é um aplicativo desenvolvido para gerar configurações personalizadas de sensibilidade, considerando as características do smartphone e as preferências do jogador.

Seu objetivo é ajudar cada jogador a encontrar configurações adequadas ao seu estilo de jogo por meio de um algoritmo próprio de geração e calibração.

📢 CANAL OFICIAL NO TELEGRAM

Entre no nosso canal para acompanhar novidades, atualizações e avisos do SENSI.AI:

👉 https://t.me/+ICpY9A07EmxhNWI5

🎯 Funcionalidades

- Geração personalizada de sensibilidade.
- Configurações para General, Red Dot, 2x, 4x, AWM e Olhadinha.
- Perfis Capa, Precisão, Equilibrado e Agressivo.
- Personalização por modelo de smartphone.
- Consideração de RAM, DPI e taxa de atualização.
- Sistema de calibração.
- Ajustes individuais de sensibilidade.
- Salvamento de configurações.
- Histórico de perfis.
- Comparação de resultados.
- Interface adaptada para dispositivos móveis.
- Geração inteligente online com Gemini Cloud.\n- Calibração e perfis salvos localmente no aparelho.

⚙️ Tecnologias

- HTML5
- CSS3
- JavaScript
- Node.js 22+ e API Gemini (@google/genai)
- Android WebView
- LocalStorage

📱 Compatibilidade

O projeto foi planejado para funcionar em dispositivos Android e permitir empacotamento nos formatos APK.

A interface utiliza tecnologias web, facilitando sua adaptação para diferentes tamanhos de tela.

🧠 Sistema de geração

O SENSI.AI combina um motor-base determinístico em JavaScript com a IA Gemini na nuvem. O motor-base fornece uma referência e a IA analisa o aparelho, o perfil e as preferências para recomendar os valores finais.

O algoritmo considera informações como:

- Fabricante e modelo do smartphone.
- Memória RAM.
- Taxa de atualização.
- DPI informado pelo usuário.
- Estilo de jogo.
- Preferência de mira.
- Resultados da calibração.

Os valores gerados são sugestões iniciais e podem ser ajustados individualmente.

🔧 Como utilizar

1. Abra o SENSI.AI.
2. Informe seu smartphone.
3. Configure as características do dispositivo.
4. Escolha seu estilo de jogo.
5. Selecione sua preferência de mira.
6. Toque em GERAR SENSIBILIDADE.
7. Teste os valores no jogo.
8. Utilize a calibração para ajustar os resultados.
9. Salve seu perfil personalizado.

🔒 Privacidade

A proposta da versão offline é realizar os cálculos diretamente no dispositivo, sem depender de pesquisas externas ou serviços de IA na nuvem.

Os perfis podem ser armazenados localmente no aparelho.

⚠️ Aviso

O SENSI.AI não modifica arquivos do Free Fire, não oferece mira automática e não garante headshots.

As configurações são recomendações personalizadas. Os resultados variam de acordo com o dispositivo, as configurações do jogo e a preferência individual.

🔴 Identidade

SENSI.AI

Sua configuração. Seu estilo. Sua precisão.

Versão: 3.2.0 (em desenvolvimento)
Categoria: Ferramentas de configuração para jogos
Plataforma: Android

## Identificação da versão oficial

- Nome do aplicativo: SENSI.AI
- Versão de referência: 3.1.5; próxima versão em desenvolvimento: 3.2.0
- Application ID Android: `com.aistudio.mockcraft.kvwqnz`
- Motor: Gemini Cloud + motor-base determinístico em JavaScript
- Conexão: necessária para gerar com IA; calibração, histórico e perfis salvos permanecem locais

## Observação sobre os resultados

A IA recebe os dados informados e a configuração-base do motor local. Ela não mede diretamente o toque, não acessa os dados internos do Free Fire e não aprende automaticamente com partidas. A calibração continua dependendo do retorno selecionado pelo jogador.


## Configuração da IA Gemini

1. Crie um serviço web usando o blueprint `render.yaml` deste repositório.
2. No painel do serviço, configure a variável secreta `GEMINI_API_KEY`. Não coloque essa chave no código, no APK ou nesta conversa.
3. Aguarde o serviço ficar saudável em `/health`.
4. Copie o endereço HTTPS público do serviço.
5. No SENSI.AI APK, informe esse endereço em **Endereço da API**, salve e toque em **Testar conexão**.

O backend usa Node.js 22+, o pacote oficial `@google/genai` e o modelo configurável por `GEMINI_MODEL`. A API aplica validação de entrada e limite de solicitações. A geração online não funciona sem internet e sem a chave configurada no servidor.
