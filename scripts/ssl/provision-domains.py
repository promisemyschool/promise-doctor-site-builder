#!/usr/bin/env python3
"""
Doctor Pages SSL provisioner (runs as root on the Contabo host, from cron).

For every verified hostname the API reports without an active certificate:
  1. write an HTTP-only nginx server block so Let's Encrypt can reach
     /.well-known/acme-challenge/ (served by the Nginx Proxy Manager container),
  2. issue a certificate with certbot (webroot),
  3. write the HTTPS server block, test nginx, reload, and report back.
Hostnames the API marks REMOVED get their config and certificate deleted.

  provision-domains.py           # issue pending + clean removed (cron: every 2 min)
  provision-domains.py renew     # renew certificates (cron: daily)

Settings come from /etc/doctorpages-ssl.env (KEY=VALUE lines).
"""
import json
import os
import re
import subprocess
import sys
import urllib.request

ENV_FILE = os.environ.get("DP_SSL_ENV", "/etc/doctorpages-ssl.env")


def load_env():
    cfg = {
        "API_URL": "http://127.0.0.1:4000/v1",
        "NPM_CONTAINER": "nginxproxymanager",
        # host path -> path inside the NPM container
        "NPM_DATA": "/opt/nginxproxymanager/data",  # -> /data
        "NPM_LETSENCRYPT": "/opt/nginxproxymanager/letsencrypt",  # -> /etc/letsencrypt
        "ACME_EMAIL": "",
        "SSL_PROVISIONER_TOKEN": "",
    }
    if os.path.exists(ENV_FILE):
        for line in open(ENV_FILE):
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                cfg[k.strip()] = v.strip().strip('"').strip("'")
    missing = [k for k in ("ACME_EMAIL", "SSL_PROVISIONER_TOKEN") if not cfg[k]]
    if missing:
        sys.exit(f"Missing in {ENV_FILE}: {', '.join(missing)}")
    return cfg


CFG = load_env()
SITES_DIR = os.path.join(CFG["NPM_DATA"], "nginx/custom/doctorpages-sites")
ACME_ROOT = os.path.join(CFG["NPM_DATA"], "letsencrypt-acme-challenge")
CB_DIR = os.path.join(CFG["NPM_LETSENCRYPT"], "doctorpages-sites")
CB_IN_CONTAINER = "/etc/letsencrypt/doctorpages-sites"
MANUAL_CONF = os.path.join(CFG["NPM_DATA"], "nginx/custom/http.conf")
HOST_RE = re.compile(r"^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$")

PROXY = """
    client_max_body_size 6m;
    location /v1/ {
        proxy_pass http://doctorpages_api/v1/;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    location / {
        proxy_pass http://doctorpages_web;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
    }
"""

ACME = """
    location ^~ /.well-known/acme-challenge/ {
        default_type text/plain;
        root /data/letsencrypt-acme-challenge;
    }
"""


def log(msg):
    print(msg, flush=True)


def api(method, path, body=None):
    req = urllib.request.Request(
        CFG["API_URL"].rstrip("/") + path,
        method=method,
        data=json.dumps(body).encode() if body is not None else None,
        headers={
            "Authorization": f"Bearer {CFG['SSL_PROVISIONER_TOKEN']}",
            "Content-Type": "application/json",
        },
    )
    with urllib.request.urlopen(req, timeout=20) as res:
        return json.loads(res.read() or b"{}")


def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def nginx_reload():
    t = run(["docker", "exec", CFG["NPM_CONTAINER"], "nginx", "-t"])
    if t.returncode != 0:
        return False, t.stderr[-1500:]
    r = run(["docker", "exec", CFG["NPM_CONTAINER"], "nginx", "-s", "reload"])
    return r.returncode == 0, r.stderr[-1500:]


def conf_path(host):
    return os.path.join(SITES_DIR, f"{host}.conf")


def write_http_only(host):
    with open(conf_path(host), "w") as f:
        f.write(
            f"# managed by provision-domains.py\nserver {{\n    listen 80;\n    listen [::]:80;\n"
            f"    server_name {host};\n{ACME}{PROXY}}}\n"
        )


def write_https(host):
    live = f"{CB_IN_CONTAINER}/live/{host}"
    with open(conf_path(host), "w") as f:
        f.write(
            f"# managed by provision-domains.py\n"
            f"server {{\n    listen 80;\n    listen [::]:80;\n    server_name {host};\n{ACME}"
            f"    location / {{ return 301 https://$host$request_uri; }}\n}}\n"
            f"server {{\n    listen 443 ssl;\n    listen [::]:443 ssl;\n    http2 on;\n"
            f"    server_name {host};\n"
            f"    ssl_certificate {live}/fullchain.pem;\n"
            f"    ssl_certificate_key {live}/privkey.pem;\n{PROXY}}}\n"
        )


def certbot(*args):
    return run([
        "certbot", *args,
        "--config-dir", CB_DIR,
        "--work-dir", os.path.join(CB_DIR, "work"),
        "--logs-dir", os.path.join(CB_DIR, "logs"),
        "--non-interactive",
    ])


def managed_by_hand(host):
    """Hosts already configured in the hand-written http.conf keep their setup."""
    try:
        text = open(MANUAL_CONF).read()
    except OSError:
        return False
    return re.search(rf"(?<![\w.-]){re.escape(host)}(?![\w.-])", text) is not None


def provision(host):
    if managed_by_hand(host):
        return True, None
    have_cert = os.path.exists(f"{CB_DIR}/live/{host}/fullchain.pem")
    if not have_cert:
        write_http_only(host)
        ok, err = nginx_reload()
        if not ok:
            os.remove(conf_path(host))
            nginx_reload()
            return False, f"nginx rejected HTTP config: {err}"
        r = certbot(
            "certonly", "--webroot", "-w", ACME_ROOT, "-d", host,
            "--cert-name", host, "--agree-tos", "-m", CFG["ACME_EMAIL"],
            "--keep-until-expiring",
        )
        if r.returncode != 0:
            return False, f"certbot failed: {(r.stderr or r.stdout)[-1500:]}"
    write_https(host)
    ok, err = nginx_reload()
    if not ok:
        write_http_only(host)
        nginx_reload()
        return False, f"nginx rejected HTTPS config: {err}"
    return True, None


def remove(host):
    path = conf_path(host)
    if not os.path.exists(path):
        return
    os.remove(path)
    nginx_reload()
    certbot("delete", "--cert-name", host)
    log(f"removed {host}")


def main():
    os.makedirs(SITES_DIR, exist_ok=True)
    os.makedirs(CB_DIR, exist_ok=True)

    if len(sys.argv) > 1 and sys.argv[1] == "renew":
        r = certbot("renew", "--webroot", "-w", ACME_ROOT)
        log(r.stdout[-3000:])
        nginx_reload()
        return

    work = api("GET", "/internal/ssl/work")
    for host in work.get("removed", []):
        if HOST_RE.match(host or ""):
            remove(host)
    for item in work.get("pending", []):
        host = (item.get("hostname") or "").lower()
        if not HOST_RE.match(host):
            log(f"skip invalid hostname {host!r}")
            continue
        ok, err = provision(host)
        log(f"{host}: {'ok' if ok else err}")
        try:
            api("POST", "/internal/ssl/report", {"hostname": host, "ok": ok, "error": err})
        except Exception as e:  # noqa: BLE001
            log(f"report failed for {host}: {e}")


if __name__ == "__main__":
    main()
