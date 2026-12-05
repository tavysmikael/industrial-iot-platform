# Industrial IoT Platform

[English](README.md) · [Runbook](docs/runbook.md) · [Evidências da publicação](docs/publication.md) · [Material de estudo](docs/estudo/README.md)

Laboratório reproduzível de monitoramento industrial para o portfólio de um
estudante de Engenharia da Computação com formatura em 2027. Três máquinas
sintéticas publicam temperatura e RMS da aceleração dinâmica em uma stack local
com MQTT autenticado. Os cenários demonstram alarmes, histerese, perda de
comunicação e recuperação sem hardware nem assinatura de nuvem.

Os limites são demonstrativos. O projeto não controla máquinas, não é um sistema
de segurança e não alega conformidade ISO de vibração. Leia as
[limitações conhecidas](docs/limitations.md) antes de extrapolar os resultados.

## Arquitetura

```mermaid
flowchart LR
  S[Simulador Python · 3 máquinas] -->|QoS 1 · 2 s| M[Mosquitto · autenticação + ACL]
  E[ESP32 · Wokwi opcional] --> M
  M --> N[Node-RED · schema / regras / watchdog]
  N -->|token de escrita| I[InfluxDB OSS 2.10.1]
  I --> R[Brutos · 30 dias]
  I --> A[Agregados de 1 min · 365 dias]
  I -->|token de leitura| G[Grafana · painéis e notificações]
```

Somente o Node-RED decide o estado dos alarmes. O Grafana consulta esse estado
para visualizar e notificar. Firmware e simulador seguem o mesmo
[contrato MQTT](docs/mqtt-contract.md).

## Início rápido

Requisitos: Git, Node **24.20.0**, Docker com Compose **2.24+** e daemon iniciado.
Reserve aproximadamente 4 GB de RAM e 8 GB de disco. Python e PlatformIO não são
necessários para o caminho padrão em containers.

```sh
git clone https://github.com/tavysmikael/industrial-iot-platform.git
cd industrial-iot-platform
node scripts/bootstrap.mjs
docker compose up -d --build
docker compose ps
curl -f http://127.0.0.1:1880/healthz
```

Depois do primeiro build, `docker compose up -d` reutiliza as imagens. Acesse
**<http://127.0.0.1:3000>**, usuário `admin`, senha `GRAFANA_ADMIN_PASSWORD` do
seu `.env` privado. Abra **Dashboards → Industrial IoT → Plant Overview**.
A telemetria chega a cada 2 s após a inicialização. Todas as portas publicadas
ficam em `127.0.0.1`: MQTT 1883, Node-RED 1880, InfluxDB 8086 e Grafana 3000.

O gerador cria segredos aleatórios, não os imprime e preserva um `.env` existente.
Leia as credenciais privadamente no editor; nunca as inclua em commits, issues,
capturas ou mensagens. Os volumes mantêm o histórico após reiniciar containers.
Não use `down -v` se quiser preservar os dados.

## Cenários de demonstração

```sh
docker compose exec simulator python -m simulator.control overheat machine-01
docker compose exec simulator python -m simulator.control high-vibration machine-02
docker compose exec simulator python -m simulator.control disconnect machine-03
docker compose exec simulator python -m simulator.control normal all
docker compose exec simulator python -m simulator.control invalid machine-01
docker compose exec simulator python -m simulator.control normal machine-01
```

Mantenha cada condição por 6–8 segundos para obter três amostras consecutivas.
Observe aberturas, mudanças e encerramentos em **Alarms and Events**; LWT,
watchdog e recuperação em **Communication**. `silent machine-03` interrompe
apenas a telemetria para testar o watchdog de 10 s. O Grafana pode levar mais
um intervalo de avaliação de 10 s para notificar o estado já decidido pelo
Node-RED. Ao terminar, retorne os dispositivos para `normal`.

## Capturas reais

Capturas da stack local em execução, com dados fictícios. Não representam uma
instalação industrial real. Metadados de captura ficam junto às imagens.

![Visão geral da planta com dados sintéticos](docs/screenshots/plant.png)
![Estado e ciclo de vida dos alarmes](docs/screenshots/alarms.png)

[Comunicação](docs/screenshots/communication.png) · [Detalhe da máquina](docs/screenshots/machine.png)

## Firmware, Wokwi e validação

O firmware usa DS18B20, MPU6050 e LED, com aquisição agendada, conversão de
temperatura assíncrona, tarefa MQTT separada, backoff, NTP e watchdog.
O RMS remove a componente média por eixo e é expresso em g, sem alegação ISO.
O gateway público Wokwi não acessa o localhost. O
[runbook](docs/runbook.md#wokwi) explica a bridge pública opcional gratuita,
somente de entrada e com prefixo aleatório, e o Private Gateway pago. Nenhuma
conta ou contratação é automatizada.

```sh
npm ci
npm test
node tests/e2e.mjs
node tests/integration.mjs --restart
```

Veja no [runbook](docs/runbook.md#tests) os testes Python, linters, pre-commit e
compilação PlatformIO. Resultados executados, critérios de aceite e pendências
ficam em [evidências](docs/evidence.md). Workflow escrito não equivale a CI verde;
build de firmware não equivale a teste físico ou simulação Wokwi executada.

## Troubleshooting e próximos passos

- Docker indisponível: inicie o Docker Desktop e confira `docker info`.
- Sem dados: confira saúde, relógios UTC, cenário ativo e intervalo do painel.
- Senha alterada sem efeito: volumes guardam usuários; editar `.env` não os rotaciona.
- ESP32 nunca visto não gera alarme: o watchdog começa após a primeira observação.
- Veja [runbook](docs/runbook.md), [segurança/TLS](docs/security.md),
  [modelo de dados](docs/data-model.md) e [ADRs](docs/adr/0001-influxdb-2.md).

Roadmap: validar sensores físicos e gateways Wokwi; adicionar identificador de
boot no contrato v2; melhorar a durabilidade entre ACK e persistência; testar
restauração de backups e mTLS. Notificações externas exigem configuração e teste
específicos. Licença MIT. Estude as camadas e pratique a explicação técnica em
[docs/estudo](docs/estudo/README.md).
