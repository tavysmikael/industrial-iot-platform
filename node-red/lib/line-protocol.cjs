function tag(v) {
  return String(v).replace(/([ ,=])/g, "\\$1");
}
function fields(values) {
  return Object.entries(values)
    .map(
      ([k, v]) =>
        `${tag(k)}=${typeof v === "string" ? JSON.stringify(v) : typeof v === "boolean" ? v : Number(v)}`,
    )
    .join(",");
}
function point(measurement, key, values, ns) {
  const [site, line, device_id] = key.split("/");
  return `${measurement},site=${tag(site)},line=${tag(line)},device_id=${tag(device_id)} ${fields(values)} ${ns}`;
}
module.exports = { point };
