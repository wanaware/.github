// Preloaded with NODE_OPTIONS=--require when SMOKE_RESOLVE is set ("host=ip,host=ip").
// Sends a public hostname to a fixed IP (e.g. the ingress IP behind Cloudflare) while the URL,
// Host header and TLS SNI stay the public hostname, like curl --resolve.
const dns = require('dns');

const map = new Map(
  (process.env.SMOKE_RESOLVE || '')
    .split(',')
    .map((pair) => pair.trim().split('='))
    .filter((kv) => kv.length === 2 && kv[0] && kv[1])
    .map(([host, ip]) => [host.toLowerCase(), ip])
);

const lookup = dns.lookup;
dns.lookup = function (hostname, options, callback) {
  const ip = map.get(String(hostname).toLowerCase());
  if (!ip) {
    return lookup.apply(this, arguments);
  }
  if (typeof options === 'function') {
    callback = options;
    options = {};
  }
  const family = ip.includes(':') ? 6 : 4;
  if (options && options.all) {
    return process.nextTick(callback, null, [{ address: ip, family }]);
  }
  return process.nextTick(callback, null, ip, family);
};
