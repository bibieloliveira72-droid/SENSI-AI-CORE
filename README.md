# SENSI.AI V3.7 — Build 579

Gerador inteligente de sensibilidade para Free Fire com Gemini 4 Hydrogen Cloud.

O SENSI.AI combina a interface e o motor-base da versão 3.1.5 com uma camada de inteligência artificial online. O Gemini analisa as informações do aparelho, o perfil escolhido e os valores-base para sugerir uma configuração personalizada.

## Funcionalidades

- Geração assistida por Gemini para General, Red Dot, 2x, 4x, AWM e Olhadinha.
- Perfis Capa, Precisão, Equilibrado e Agressivo.
- Detecção automática no APK Android de fabricante, modelo, RAM total, taxa máxima de atualização, DPI do sistema e chipset quando o Android disponibiliza essa informação.\n- Personalização manual dos dados do smartphone quando necessário.
- Consideração de RAM, processador, DPI, taxa de atualização e tamanho do botão de tiro.
- Calibração interativa e ajustes individuais.
- Salvamento local de perfis, histórico e comparação.
- Interface móvel Android com WebView.
- Backend protegido: a chave Gemini fica somente no servidor.

## Tecnologias

- HTML, CSS e JavaScript.
- Motor-base determinístico em JavaScript.
- Node.js 22+, Express e pacote oficial `@google/genai`.
- Gemini Cloud.
- Android WebView e LocalStorage.

## Privacidade e conexão

A geração por IA exige conexão com a internet. Para gerar uma configuração, o app envia ao servidor as informações inseridas sobre o aparelho e as preferências de jogo. O servidor encaminha esses dados ao Gemini para produzir a recomendação.

Perfis e histórico continuam salvos localmente no aparelho. A chave `GEMINI_API_KEY` deve existir somente como segredo no serviço de backend; nunca a coloque no APK, no JavaScript do frontend ou em mensagens.

## Configurar o backend

1. Crie um serviço web usando o blueprint `render.yaml` deste repositório.
2. No painel do serviço, configure a variável secreta `GEMINI_API_KEY`.
3. O padrão é `GEMINI_MODEL=gemini-4-hydrogen` com `GEMINI_THINKING_LEVEL=HIGH`. O nível pode ser `LOW`, `MEDIUM`, `HIGH` ou `XHIGH`.
4. Aguarde o serviço responder em `/health` com `ok: true` e `aiConfigured: true`.
5. Copie o endereço HTTPS público do serviço.
6. No app Android, informe esse endereço em **Endereço da API**, toque em **Salvar endereço** e depois em **Testar conexão**.

O backend disponibiliza:
- `GET /health`: verifica a disponibilidade e se a chave foi configurada.
- `POST /api/sensi`: recebe os dados validados e solicita uma geração ao Gemini.

A API valida os dados, limita o tamanho das solicitações e aplica limite de uso por IP. Se o servidor ou a internet estiverem indisponíveis, a geração por IA não será concluída.

## Desenvolvimento e testes

Backend local:

```bash
cd backend
npm install
cp .env.example .env
# Configure GEMINI_API_KEY no arquivo .env local, sem versioná-lo.
npm test
npm start
```

Testes do motor e da integração:

```bash
node --test tests/engine.test.js backend/validation.test.js
```

## Identidade Android

- Nome: SENSI.AI
- Release de referência: v3.1.5
- Application ID preservado: `com.aistudio.mockcraft.kvwqnz`
- Namespace Kotlin: `com.example`

Não altere o Application ID sem uma decisão explícita, pois isso muda a identidade do aplicativo no Android. A instalação como atualização também depende da mesma chave de assinatura do APK já instalado e de um `versionCode` maior.

## Aviso

O SENSI.AI não modifica arquivos do Free Fire, não oferece mira automática e não garante headshots. As configurações são recomendações para testar e ajustar no próprio jogo. A IA não mede diretamente o toque nem acessa dados internos do Free Fire.

Canal oficial no Telegram: https://t.me/+ICpY9A07EmxhNWI5


## AI Hub e módulos BOOST

A interface inclui áreas independentes para Boost Geral, Boost Avançado e AI Hub. O AI Hub oferece geração de sensibilidade e assistente geral via `POST /api/ai`. Provedores suportados no backend: Gemini, Groq, OpenRouter, Mistral, Cerebras e Hugging Face. Configure as chaves como variáveis de ambiente no servidor; nunca coloque chaves no APK. Os módulos BOOST ainda precisam das implementações Android/Shizuku correspondentes para executar ações reais; a interface identifica os recursos pendentes.


## V3.7 — Build 579

- Interface principal reorganizada e identidade visual atualizada.
- Removidas as áreas Boost Geral e Boost Avançado.
- Configuração do endereço da API posicionada no Gerador de Sensibilidade.
- Assistente IA mantido em uma área própria, com suporte aos provedores configurados no backend.
- Histórico, perfis salvos, comparação, calibração e detecção automática do dispositivo preservados.
- Android: `versionName 3.7`, `versionCode 579`.
