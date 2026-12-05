# Cinco exercícios progressivos

Sem solução imediata: execute, registre hipóteses e resultados, depois proponha
um diff e testes. Não altere limites em equipamento real.

## 1. Contrato e entradas ruins

Crie cinco mensagens inválidas por motivos diferentes. Antecipe qual validação
deve rejeitar cada uma e confirme o resultado sem derrubar o fluxo. Critério:
telemetria válida seguinte ainda chega ao banco e quarentena não vaza conteúdo.

## 2. Histerese e confirmação

Construa uma tabela de 12 amostras próximas de 70 °C e 67 °C. Preveja estado,
candidato e contador em cada passo. Implemente um teste que prove que uma
oscilação não cria uma sucessão de aberturas/fechamentos indevidos.

## 3. Entrega e reinício

Publique sequência normal, duplicata, lacuna, fora de ordem e um reboot com NTP.
Compare os eventos com sua previsão. Depois encontre um reboot que o contrato
v1 não consegue distinguir e proponha a evolução de schema/tópico compatível.

## 4. Falha parcial de infraestrutura

Interrompa apenas o InfluxDB durante um intervalo curto. Observe fila, health,
regras e recuperação; preserve os volumes. Descreva a janela de perda entre ACK
e persistência e proponha uma estratégia verificável para reduzi-la. Defina
como testar o limite de capacidade sem consumir o disco da máquina pessoal.

## 5. Operação e mudança controlada

Projete mTLS por dispositivo e um teste de restauração de backup em ambiente
separado. Escreva ADR, plano de migração, rollback e critérios de aceite.
Explique como comprovar rejeição de certificado inválido, preservação de dados
e revogação de credenciais sem expor tokens no CI ou em capturas.
