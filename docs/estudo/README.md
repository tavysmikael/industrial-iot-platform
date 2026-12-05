# Guia de estudo — da medida à decisão

Este material ajuda a explicar o projeto em uma entrevista. Reproduza os testes
e reconheça os limites; não apresente o laboratório como experiência de operação
industrial real. Comece pelo [README em português](../../README.pt-BR.md).

## Cada camada e sua responsabilidade

**Sensores e ESP32.** O DS18B20 converte temperatura; a conversão leva tempo e
é solicitada sem esperar no loop. O MPU6050 fornece aceleração em três eixos.
O firmware agenda amostras nominais a 100 Hz e publica uma janela a cada 2 s.
Antes de emitir UTC, espera sincronização NTP. A tarefa de rede é separada para
que um ACK MQTT lento não bloqueie a aquisição. O watchdog reinicia um loop que
deixa de progredir, mas não comprova a qualidade das medições.

**Simulador.** Três clientes têm IDs e Last Wills próprios. O modelo é
determinístico para ser testável; os cenários alteram temperatura, vibração ou
comunicação. Isso demonstra engenharia de software sem fingir que leituras foram
coletadas de motores reais. Testar o simulador não calibra um sensor físico.

**MQTT/Mosquitto.** O broker desacopla publicadores de consumidores. Tópicos
organizam o endereço lógico, ACLs autorizam esse endereço e QoS descreve a
entrega na conexão MQTT. Retain guarda o último status; não é um histórico.
LWT trata desconexão inesperada. Autenticação não substitui criptografia TLS.

**Node-RED.** Valida schema, correspondência entre tópico e ID, relógio e
registro do dispositivo. O redutor puro transforma estado anterior + entrada
em novo estado + eventos. Três amostras confirmam transições e a histerese evita
oscilações perto do limite. LWT e watchdog são sinais distintos. Uma fila em
disco desacopla a decisão da disponibilidade temporária do banco.

**InfluxDB.** Measurements agrupam classes de dados, tags identificam séries e
fields guardam valores. IDs limitados evitam cardinalidade ilimitada. Retenção
equilibra espaço e horizonte; agregação min/média/máx preserva tendências e
extremos de um minuto. Média sozinha pode esconder picos. Agregação não recupera
informação que nunca chegou ao banco.

**Grafana.** Painéis mostram séries e eventos. As regras consultam severidade
calculada pelo Node-RED; não decidem novamente os limites de temperatura.
Sem heartbeat, NoData é diferente de zero. O receptor local demonstra entrega
de notificação; enviar e-mail ou Slack exigiria configuração adicional.

**DevOps.** Compose declara serviços, dependências, volumes e healthchecks.
Versões fixas e lockfiles reduzem variação. CI automatiza verificações, mas só
um run executado comprova seu resultado. Commits/PRs documentam evolução real;
ADRs registram o motivo de decisões relevantes, não apenas o que foi escolhido.

## Relação com a pirâmide de automação

```mermaid
flowchart BT
  L0[Nível 0 · processo físico / sensores] --> L1[Nível 1 · aquisição / ESP32]
  L1 --> L2[Nível 2 · supervisão / broker / Node-RED / Grafana]
  L2 --> L3[Nível 3 · MES / gestão da produção · fora do escopo]
  L3 --> L4[Nível 4 · ERP / planejamento · fora do escopo]
```

Essa associação é didática. MQTT não é um nível da pirâmide e um dashboard não
vira MES por mostrar máquinas. O projeto cobre aquisição e supervisão; não
implementa malhas de controle determinísticas, intertravamentos, gestão de ordens
ou integração ERP. Uma rede OT real precisa segmentação e análise de risco
adequadas ao processo.

## Erros comuns a evitar

- Confundir QoS 1 com escrita exatamente uma vez no banco.
- Usar PubSubClient e afirmar publicação QoS 1 sem verificar a API.
- Publicar telemetria retida e tratar uma leitura antiga como fresca.
- Fechar alarme de comunicação só porque chegou status `online`.
- Usar sequência como tag e criar uma série para cada leitura.
- Medir módulo da aceleração com gravidade e chamá-lo vibração RMS dinâmica.
- Confundir g com mm/s e alegar conformidade ISO sem metodologia.
- Repetir regras no Grafana e no Node-RED, gerando estados divergentes.
- Presumir que localhost do Wokwi público é o computador do desenvolvedor.
- Trocar `.env` e acreditar que usuários persistidos foram rotacionados.
- Apagar volumes para resolver uma falha sem compreender a perda de histórico.
- Mostrar um workflow ou screenshot gerado como se fosse prova de teste real.

## Roteiro prático

1. Suba a stack e identifique um pacote JSON no contrato.
2. Execute superaquecimento, observe três amostras e a abertura.
3. Retorne ao normal e explique o limiar de histerese.
4. Compare `disconnect` com `silent` e identifique LWT/watchdog nos eventos.
5. Leia os testes do redutor e explique por que ele não muta o estado recebido.
6. Consulte [perguntas de entrevista](entrevista.md) e faça os
   [exercícios](exercicios.md) antes de procurar uma implementação pronta.
