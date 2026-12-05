# 15 perguntas de entrevista com respostas

1. **Qual problema você resolveu?** Um laboratório reproduzível para observar
   máquinas fictícias, detectar condições demonstrativas e explicar a cadeia
   sensor → broker → processamento → histórico → visualização. Não afirmo que
   fiz comissionamento em uma planta real.

2. **Por que MQTT?** Publicação/assinatura desacopla produtores e consumidores,
   tem baixo overhead e oferece LWT e níveis de QoS. Ainda preciso definir
   contrato, autenticação, ACLs, retenção e tratamento de duplicatas.

3. **QoS 1 impede perda e duplicação?** Na conexão MQTT ele oferece entrega pelo
   menos uma vez, admitindo duplicatas. ACK do broker/cliente não prova commit
   no banco. Reconheço a janela entre ACK e persistência do adaptador atual.

4. **Por que não usar PubSubClient?** Sua publicação é QoS 0. Escolhi
   256dpi/MQTT com publicação QoS 1 e isolei operações síncronas de rede numa
   tarefa para preservar o progresso da aquisição.

5. **Como calculou RMS sem gravidade?** Converto cada eixo de m/s² para g e
   calculo a raiz da soma das variâncias de uma janela de 2 s. Subtrair a média
   por eixo remove DC para orientação aproximadamente estável. Rotação e
   amostragem limitam essa aproximação.

6. **Esse valor comprova uma norma de vibração?** Não. É aceleração RMS em g,
   sem calibração e análise de banda para uma norma. Não o converto em velocidade
   RMS mm/s sem integração, filtragem e validação metrológica adequadas.

7. **O que fazem histerese e confirmação por amostras?** Histerese separa o
   limiar de entrada do limiar de saída. Confirmação exige três amostras
   aceitas no estado candidato, reduzindo alarmes transitórios. Cada mecanismo
   combate um tipo diferente de oscilação/ruído.

8. **Como detecta falha de comunicação?** LWT informa fechamento inesperado da
   sessão; watchdog verifica ausência de telemetria válida por 10 s mesmo com
   TCP aberto. Só uma amostra nova recupera a comunicação. O prazo depende de
   host, broker e gateway funcionando.

9. **Como trata reboot e sequência?** Registra lacunas e ignora duplicatas.
   Um timestamp mais novo, uptime menor e sequência não crescente indicam reboot.
   Sem boot UUID, reinício muito rápido pode ser ambíguo; proponho v2 com boot ID.

10. **Por que Node-RED decide e Grafana não?** Uma única autoridade evita
    divergência de estado e facilita testar a regra. Grafana consulta severidade
    e notifica; ausência de dados permanece distinta de estado saudável.

11. **Como evitou alta cardinalidade?** Uso site/linha/dispositivo cadastrados
    como tags. Sequência, horário e valores são fields. Cadastro limitado também
    impede que entradas inventadas criem séries ilimitadas.

12. **Por que InfluxDB 2 se existe 3 Core?** A necessidade inclui Flux, buckets
    e tarefas de agregação reproduzíveis. V3 tem engine e linguagens diferentes;
    sua compatibilidade de escrita não garante compatibilidade das tarefas.
    Registrei a decisão e os custos em ADR.

13. **Como demonstra segurança?** Senhas geradas localmente e ignoradas,
    broker sem anônimo, ACLs por componente, tokens de leitura/escrita em volumes
    distintos e portas em localhost. TLS/mTLS está documentado, mas a stack
    padrão local não usa criptografia. Docker admin continua confiável.

14. **Como sabe que funciona?** Distingo testes unitários, E2E real por MQTT,
    consultas do banco, build do firmware, verificação de UI e CI remoto. Mostro
    comandos e resultados em evidências e declaro explicitamente o não validado.

15. **O que mudaria antes de produção?** Validaria sensores e requisitos de
    processo, durabilidade transacional/ACK, identidade por dispositivo, mTLS,
    backup/restore, monitoramento independente, dimensionamento e disponibilidade.
    Uma aprovação de CI não substitui análise de segurança de máquinas.
