# SENSI.AI 1.0.0 — checklist de lançamento

## Identidade da versão
- Nome: SENSI.AI
- Versão: 1.0.0
- Application ID Android: `com.sensiai.freefire`
- Motor: JavaScript local, determinístico e offline

## Verificações concluídas no pacote-fonte
- [x] Testes automatizados do motor: 5/5 aprovados (`node --test tests/engine.test.js`).
- [x] Arquivos HTML, CSS e JavaScript sincronizados entre `frontend/` e os assets do Android WebView.
- [x] Aplicativo WebView bloqueia carregamentos de rede e usa os assets locais.
- [x] README e identificação da versão 1.0.0 presentes.

## Compatibilidade de instalação

- O Application ID oficial do módulo Android é `com.sensiai.freefire`.
- O namespace Kotlin permanece `com.example` intencionalmente: ele define o pacote das classes-fonte e não precisa ser igual ao Application ID.
- O `FileProvider` usa `${applicationId}.fileprovider`, portanto sua autoridade acompanha automaticamente o ID oficial.
- **Migração de instalações antigas:** APKs instalados anteriormente com `com.aistudio.mockcraft.kvwqnz` serão tratados pelo Android como outro aplicativo. Esta mudança não atualiza esse pacote antigo nem transfere seus dados locais automaticamente. Faça backup/exportação dos perfis antes de instalar a versão com o ID oficial e valide instalação limpa/atualização em aparelho de teste.
- Para atualizar instalações já distribuídas com `com.sensiai.freefire`, mantenha também a mesma chave de assinatura e incremente o `versionCode` em cada nova versão distribuída.

## Antes de publicar o APK
- [ ] Executar o workflow **Build SENSI.AI APK** no GitHub Actions.
- [ ] Instalar o APK gerado em um Android real.
- [ ] Testar geração, cópia, calibração, salvar perfil, histórico e comparação.
- [ ] Confirmar que os dados permanecem após fechar e abrir o app.
- [ ] Testar em mais de um tamanho de tela e versão Android suportada.
- [ ] Gerar APK de release assinado com uma chave própria e guardada em segurança.
- [ ] Não publicar APK debug como versão final de distribuição.

## Build de validação
O workflow em `.github/workflows/build-apk.yml` executa os testes JavaScript e gera um APK **debug** como artefato do GitHub Actions. Esse APK serve para validação, não como release final assinado.

## Limites conhecidos
O algoritmo produz sugestões iniciais com base nos dados informados. Não mede diretamente o toque, não lê dados internos do Free Fire e não garante headshots ou desempenho competitivo. Os resultados precisam ser ajustados pelo jogador.
