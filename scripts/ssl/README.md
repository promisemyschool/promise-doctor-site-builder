# Automatic HTTPS for doctor domains

Production runs Nginx Proxy Manager (NPM) in Docker on ports 80/443. Doctor
Pages has a hand-written config at `/opt/nginxproxymanager/data/nginx/custom/http.conf`.
`provision-domains.py` runs on the host (as root, from cron). It issues a
Let's Encrypt certificate for every verified domain the API reports, and
writes one nginx file per host into `.../nginx/custom/doctorpages-sites/`.

Covered: doctors' custom domains, and new `*.doctorpages.site` subdomains
(hosts already listed in `http.conf` are left alone).

## One-time setup on the Contabo host

1. Generate a token and add it to the API env (`/var/www/doctor-website-platform/apps/api/.env`):

   ```bash
   openssl rand -hex 32
   ```

   ```
   SSL_PROVISIONER_TOKEN=<that value>
   PUBLIC_SERVER_IPS=193.187.129.235
   ```

   Run the migration and restart: `pnpm db:migrate && pm2 restart doctorsite-api`.

2. Create `/etc/doctorpages-ssl.env` (mode 600):

   ```
   SSL_PROVISIONER_TOKEN=<same value>
   ACME_EMAIL=<ops email for Let's Encrypt notices>
   ```

3. Load the generated host files from `http.conf`. Add this line at the end
   of `/opt/nginxproxymanager/data/nginx/custom/http.conf` (after the
   `upstream` blocks, which the generated files use):

   ```nginx
   include /data/nginx/custom/doctorpages-sites/*.conf;
   ```

   ```bash
   mkdir -p /opt/nginxproxymanager/data/nginx/custom/doctorpages-sites
   docker exec nginxproxymanager nginx -t && docker exec nginxproxymanager nginx -s reload
   ```

4. Install the script and cron jobs:

   ```bash
   install -m 755 scripts/ssl/provision-domains.py /usr/local/bin/doctorpages-ssl
   cat > /etc/cron.d/doctorpages-ssl <<'CRON'
   */2 * * * * root /usr/local/bin/doctorpages-ssl >> /var/log/doctorpages-ssl.log 2>&1
   17 3 * * * root /usr/local/bin/doctorpages-ssl renew >> /var/log/doctorpages-ssl.log 2>&1
   CRON
   ```

5. Test once by hand: `/usr/local/bin/doctorpages-ssl` (it prints each host it handled).

## How it fits together

- A doctor adds a domain, then creates a TXT record `_doctorpages.<host>` and
  an A record pointing to the server (or a CNAME to `doctorpages.site`).
- **Verify** checks both records in DNS. The domain becomes `VERIFIED` with
  `sslStatus = PENDING`.
- Within 2 minutes the script issues the certificate and switches the host to
  HTTPS. It then reports `ACTIVE`, or the error, which the dashboard shows. Failures
  are retried on each run.
- The `/v1/internal/ssl/*` endpoints accept only direct loopback calls that carry the
  token. Requests through the public proxy are refused.

## Limits

Let's Encrypt allows 50 new certificates per registered domain per week. This
matters only for `*.doctorpages.site` subdomains. If sign-ups get close to that, switch
subdomains to one wildcard certificate using a DNS-01 challenge.
