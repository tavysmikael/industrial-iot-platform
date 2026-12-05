# Security model

This is a single-host portfolio lab with synthetic readings, not a hardened OT
deployment. Separate edge and data Docker networks segment simulator/broker
from storage/visualization; Node-RED joins both. They are ordinary bridge
networks, not egress firewalls. Published ports bind only to `127.0.0.1`.

Run `node scripts/bootstrap.mjs`. It creates a mode-0600 ignored `.env` with
cryptographic random credentials and a public topic namespace. It preserves an
existing file. One-shot MQTT bootstrap hashes passwords with Mosquitto's tool;
no anonymous access is allowed. Users have explicit topic ACLs: simulator,
firmware, Node-RED, test, bridge and a health-only account. The simulator shares
one component identity across its three synthetic machines; production should
use a separate certificate/identity per physical device.

Influx bootstrap creates separate write and read authorizations in separate
volumes. Node-RED cannot mount the Grafana token, and Grafana cannot mount the
write token. Admin token is limited to Influx initialization and operator tests.
Consumers never receive it. Tokens on dedicated volumes are readable to their
container's users, so host/Docker administrators remain trusted. `.env` values
may be visible to Docker administrators through container inspection. Use a
secret manager/file secrets for a multi-user deployment.

Node-RED editor is authenticated, read-only and source-controlled. Grafana
requires login; signup, anonymous access and analytics are disabled. The
internal demo notification webhook is unauthenticated and accepts only local
demo traffic; it must not be exposed publicly. No external email/Slack is
configured or sent.

## TLS enablement

1. Obtain a server certificate whose SAN matches the broker hostname and keep
   its private key outside Git in a read-only secret mount.
2. Add a Mosquitto listener on 8883 with `cafile`, `certfile`, `keyfile` and
   `tls_version tlsv1.2`. Preserve `allow_anonymous false` and the ACL file.
   For mTLS use `require_certificate true` and design identity-to-ACL mapping.
3. Publish 8883 on a deliberate interface only after firewall review. Remove
   the cleartext listener for nonlocal deployments.
4. Use `mqtts://` and CA verification in Node-RED/MQTT.js, `tls_set` in Paho, and
   `WiFiClientSecure` with a trusted CA in ESP32. Never use insecure TLS bypass.
   Secure NTP/time bootstrap and certificate rotation must be considered.
5. Protect Grafana/Node-RED/Influx HTTP with a TLS reverse proxy, authentication,
   firewall rules and separate operator access. Test certificate expiry and
   rejected untrusted clients before calling this configuration validated.

TLS configuration is documented but not enabled or certified by the default
local lab. Public-broker bridge uses unencrypted public data. Do not send real
plant identifiers, local credentials or production measurements through it.

## Rotation and incident response

Back up volumes first. Changing `.env` alone does not rotate persisted MQTT,
Influx or Grafana users. Update hashed MQTT auth through an operator-managed
replacement file and broker reload; create new Influx scoped tokens, replace
the appropriate token volume file, restart consumers, verify and revoke old
authorizations. Use Grafana's admin password reset CLI for persisted accounts.
Never delete volumes as a routine rotation mechanism. Report issues using
[SECURITY.md](../SECURITY.md); do not post secrets in an issue.

Reference: [Mosquitto TLS and ACL configuration](https://mosquitto.org/man/mosquitto-conf-5.html).
